import {
  AdminCreationError,
  type AdminRecord,
} from './create-admin.js';
import { isValidPassword, MIN_PASSWORD_LENGTH } from './password-policy.js';

export type PasswordPrompter = (prompt: string) => Promise<string | null>;
export type CreateAdmin = (password: string) => Promise<AdminRecord>;

export type CreateAdminResult =
  | 'created'
  | 'cancelled'
  | 'invalid'
  | 'exists'
  | 'conflict'
  | 'error';

export interface CreateAdminFlowOptions {
  canCreate?: () => Promise<boolean>;
  promptFirst: PasswordPrompter;
  promptConfirmation: PasswordPrompter;
  create: CreateAdmin;
  log?: (message: string) => void;
  error?: (message: string) => void;
}

export async function runCreateAdminFlow(options: CreateAdminFlowOptions): Promise<CreateAdminResult> {
  if (options.canCreate) {
    let canCreate = false;
    try {
      canCreate = await options.canCreate();
    } catch {
      options.error?.('Failed to verify administrator status. No changes were made.');
      return 'error';
    }

    if (!canCreate) {
      options.error?.('An administrator account already exists. No changes were made.');
      return 'exists';
    }
  }

  const firstPassword = await options.promptFirst('Enter admin password (minimum 12 characters): ');
  if (firstPassword === null) {
    options.error?.('Cancelled. No changes were made.');
    return 'cancelled';
  }

  if (!isValidPassword(firstPassword)) {
    options.error?.(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long. No changes were made.`);
    return 'invalid';
  }

  const confirmation = await options.promptConfirmation('Confirm admin password: ');
  if (confirmation === null) {
    options.error?.('Cancelled. No changes were made.');
    return 'cancelled';
  }

  if (confirmation !== firstPassword) {
    options.error?.('Passwords do not match. No changes were made.');
    return 'invalid';
  }

  try {
    const admin = await options.create(firstPassword);
    options.log?.(`Admin created for ${admin.email}`);
    return 'created';
  } catch (error) {
    if (error instanceof AdminCreationError) {
      options.error?.(error.message);
      return error.code === 'ADMIN_EXISTS' ? 'exists' : 'conflict';
    }
    options.error?.('Failed to create the administrator account. No changes were committed.');
    return 'error';
  }
}

export interface CreateAdminCliOptions extends CreateAdminFlowOptions {
  disconnect: () => Promise<void>;
}

export async function runCreateAdminCli(options: CreateAdminCliOptions): Promise<CreateAdminResult> {
  try {
    return await runCreateAdminFlow(options);
  } finally {
    try {
      await options.disconnect();
    } catch {
      options.error?.('Warning: failed to disconnect from the database.');
    }
  }
}