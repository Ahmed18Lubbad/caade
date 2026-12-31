import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import {
  promptHiddenPassword,
  type PasswordPromptInput,
  type PasswordPromptOutput,
} from '../src/utils/password-prompt.js';

class FakeInput extends EventEmitter {
  isTTY = true;
  isRaw = false;
  setRawMode = vi.fn((enabled: boolean) => {
    this.isRaw = enabled;
    return this;
  });
  pause = vi.fn();
  resume = vi.fn();
}

function createIo() {
  const input = new FakeInput() as unknown as PasswordPromptInput;
  const writes: string[] = [];
  const output = {
    write: vi.fn((chunk: string) => {
      writes.push(chunk);
      return true;
    }),
  } as unknown as PasswordPromptOutput;

  return { input, output, writes };
}

function startPrompt() {
  const { input, output, writes } = createIo();
  const promise = promptHiddenPassword('Password: ', { input, output });
  return { input, output, writes, promise };
}

describe('promptHiddenPassword', () => {
  it('does not echo the password and restores the terminal on success', async () => {
    const { input, writes, promise } = startPrompt();

    input.emit('data', Buffer.from('correct horse battery staple\r'));

    await expect(promise).resolves.toBe('correct horse battery staple');

    const output = writes.join('');
    expect(output).toContain('Password: ');
    expect(output).not.toContain('correct horse battery staple');
    expect(input.setRawMode).toHaveBeenCalledWith(true);
    expect(input.setRawMode).toHaveBeenCalledWith(false);
    expect(input.pause).toHaveBeenCalledTimes(1);
  });

  it('handles Backspace and Ctrl+H without echo', async () => {
    const { input, promise } = startPrompt();

    input.emit('data', Buffer.from('abc\x7fdef\x08ghi\r'));

    await expect(promise).resolves.toBe('abdeghi');
  });

  it('handles a surrogate pair with Backspace', async () => {
    const { input, promise } = startPrompt();

    input.emit('data', Buffer.from('a😀\x7f\r'));

    await expect(promise).resolves.toBe('a');
  });

  it('cancels on Ctrl+C without echoing the password', async () => {
    const { input, writes, promise } = startPrompt();

    input.emit('data', Buffer.from('secret-password\x03'));

    await expect(promise).resolves.toBeNull();
    expect(writes.join('')).not.toContain('secret-password');
    expect(input.setRawMode).toHaveBeenCalledWith(false);
  });

  it('cancels on Ctrl+D', async () => {
    const { input, promise } = startPrompt();

    input.emit('data', Buffer.from('\x04'));

    await expect(promise).resolves.toBeNull();
  });

  it('cancels on end-of-file', async () => {
    const { input, promise } = startPrompt();

    input.emit('end');

    await expect(promise).resolves.toBeNull();
    expect(input.setRawMode).toHaveBeenCalledWith(false);
  });

  it('refuses to read when stdin is not a TTY', async () => {
    const { input, output, writes } = createIo();
    input.isTTY = false;

    await expect(promptHiddenPassword('Password: ', { input, output })).resolves.toBeNull();

    expect(writes.join('')).toContain('Interactive terminal required.');
    expect(input.setRawMode).not.toHaveBeenCalled();
  });

  it('refuses when the terminal cannot switch to raw mode', async () => {
    const input = {
      isTTY: true,
      isRaw: false,
      pause: vi.fn(),
      resume: vi.fn(),
      on: vi.fn(),
      removeListener: vi.fn(),
    } as unknown as PasswordPromptInput;
    const writes: string[] = [];
    const output = {
      write: (chunk: string) => {
        writes.push(chunk);
        return true;
      },
    } as unknown as PasswordPromptOutput;

    await expect(promptHiddenPassword('Password: ', { input, output })).resolves.toBeNull();

    expect(writes.join('')).toContain('Unable to enable hidden input.');
  });

  it('restores the previous raw mode on cancellation', async () => {
    const { input, output, writes } = createIo();
    input.isRaw = true;
    const promise = promptHiddenPassword('Password: ', { input, output });

    input.emit('data', Buffer.from('\x03'));

    await expect(promise).resolves.toBeNull();
    expect(writes.join('')).not.toContain('secret');
    expect(input.setRawMode).toHaveBeenLastCalledWith(true);
  });
});