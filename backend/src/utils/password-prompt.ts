export interface PasswordPromptInput extends NodeJS.ReadableStream {
  isTTY?: boolean;
  isRaw?: boolean;
  setRawMode?(enabled: boolean): void;
  pause(): this;
  resume(): this;
}

export interface PasswordPromptOutput extends NodeJS.WritableStream {
  write(chunk: string): boolean;
}

export interface PasswordPromptIo {
  input?: PasswordPromptInput;
  output?: PasswordPromptOutput;
}

const CTRL_C = 0x03;
const CTRL_D = 0x04;
const BACKSPACE = 0x7f;
const BACKSPACE_ALT = 0x08;
const CARRIAGE_RETURN = 0x0d;
const LINE_FEED = 0x0a;

function removeLastCodePoint(value: string): string {
  if (value.length === 0) return value;

  const last = value.charCodeAt(value.length - 1);
  if (last >= 0xdc00 && last <= 0xdfff && value.length > 1) {
    const previous = value.charCodeAt(value.length - 2);
    if (previous >= 0xd800 && previous <= 0xdbff) return value.slice(0, -2);
  }

  return value.slice(0, -1);
}

export async function promptHiddenPassword(
  promptText: string,
  io: PasswordPromptIo = {},
): Promise<string | null> {
  const input = io.input ?? process.stdin;
  const output = io.output ?? process.stdout;

  if (!input.isTTY) {
    output.write('Interactive terminal required.\n');
    return null;
  }

  if (typeof input.setRawMode !== 'function') {
    output.write('Unable to enable hidden input.\n');
    return null;
  }

  return new Promise<string | null>((resolve) => {
    let settled = false;
    let password = '';
    const wasRaw = input.isRaw === true;

    const restoreRawMode = () => {
      if (typeof input.setRawMode === 'function') {
        try {
          input.setRawMode(wasRaw);
        } catch {
          return;
        }
      }
    };

    const cleanup = () => {
      input.removeListener('data', onData);
      input.removeListener('end', onEnd);
      input.removeListener('error', onError);
      restoreRawMode();
      input.pause();
      process.removeListener('SIGINT', onSigint);
    };

    const finish = (value: string | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      output.write('\r\n');
      resolve(value);
    };

    const onData = (chunk: Buffer | string) => {
      const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8');

      for (const character of text) {
        const code = character.codePointAt(0) ?? 0;

        if (code === CARRIAGE_RETURN || code === LINE_FEED) {
          finish(password);
          return;
        }

        if (code === CTRL_C || code === CTRL_D) {
          finish(null);
          return;
        }

        if (code === BACKSPACE || code === BACKSPACE_ALT) {
          password = removeLastCodePoint(password);
          continue;
        }

        if (code >= 0x20 && code !== 0x7f) {
          password += character;
        }
      }
    };

    const onEnd = () => finish(null);
    const onError = () => finish(null);
    const onSigint = () => finish(null);

    process.once('SIGINT', onSigint);

    try {
      if (typeof input.setRawMode === 'function') input.setRawMode(true);
    } catch {
      cleanup();
      output.write('Unable to enable hidden input.\n');
      resolve(null);
      return;
    }

    input.on('data', onData);
    input.on('end', onEnd);
    input.on('error', onError);
    input.resume();
    output.write(promptText);
  });
}