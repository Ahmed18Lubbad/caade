import { describe, expect, it, vi } from 'vitest';
import {
  AdminCreationError,
  createFirstAdmin,
  type AdminTransaction,
  type CreateFirstAdminDependencies,
} from '../src/create-admin.js';
import {
  runCreateAdminCli,
  type CreateAdminCliOptions,
} from '../src/create-admin-cli.js';
import { isValidPassword } from '../src/password-policy.js';

interface Mocks {
  adminCount: ReturnType<typeof vi.fn>;
  hashPassword: ReturnType<typeof vi.fn>;
  runTransaction: ReturnType<typeof vi.fn>;
  createAdmin: ReturnType<typeof vi.fn>;
  createAudit: ReturnType<typeof vi.fn>;
}

function createDependencies(): { dependencies: CreateFirstAdminDependencies; mocks: Mocks } {
  const adminCount = vi.fn().mockResolvedValue(0);
  const hashPassword = vi.fn().mockResolvedValue('hashed-password');
  const createAdmin = vi.fn().mockResolvedValue({ id: 'admin-1', email: 'admin@example.com' });
  const createAudit = vi.fn().mockResolvedValue({});
  const transaction: AdminTransaction = {
    adminUser: { create: createAdmin },
    auditLog: { create: createAudit },
  };
  const runTransactionMock = vi.fn((fn: (tx: AdminTransaction) => Promise<unknown>) => fn(transaction));
  const runTransaction = runTransactionMock as unknown as CreateFirstAdminDependencies['runTransaction'];

  return {
    dependencies: {
      adminCount,
      hashPassword,
      email: 'admin@example.com',
      runTransaction,
    },
    mocks: { adminCount, hashPassword, runTransaction: runTransactionMock, createAdmin, createAudit },
  };
}

function createFlowOptions(overrides: Partial<CreateAdminCliOptions> = {}): CreateAdminCliOptions {
  return {
    canCreate: vi.fn().mockResolvedValue(true),
    promptFirst: vi.fn().mockResolvedValue('valid-password-123'),
    promptConfirmation: vi.fn().mockResolvedValue('valid-password-123'),
    create: vi.fn().mockResolvedValue({ id: 'admin-1', email: 'admin@example.com' }),
    disconnect: vi.fn().mockResolvedValue(undefined),
    log: vi.fn(),
    error: vi.fn(),
    ...overrides,
  };
}

function errorCalls(options: CreateAdminCliOptions): unknown[] {
  return (options.error as ReturnType<typeof vi.fn> | undefined)?.mock.calls ?? [];
}

describe('createFirstAdmin', () => {
  it('creates one admin with singleton 1 and an audit event', async () => {
    const { dependencies, mocks } = createDependencies();
    const password = 'a-very-long-password';

    const admin = await createFirstAdmin(password, dependencies);

    expect(admin).toEqual({ id: 'admin-1', email: 'admin@example.com' });
    expect(mocks.adminCount).toHaveBeenCalledTimes(1);
    expect(mocks.hashPassword).toHaveBeenCalledWith(password);
    expect(mocks.runTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.createAdmin).toHaveBeenCalledWith({
      data: { email: 'admin@example.com', passwordHash: 'hashed-password', singleton: 1 },
    });
    expect(mocks.createAudit).toHaveBeenCalledWith({
      data: { adminId: 'admin-1', action: 'admin_create', entity: 'admin', entityId: 'admin-1' },
    });
  });

  it('does not put the password or hash in the audit event', async () => {
    const { dependencies, mocks } = createDependencies();
    const password = 'super-secret-password-123';

    await createFirstAdmin(password, dependencies);

    const audit = mocks.createAudit.mock.calls[0][0].data;
    expect(audit).toEqual({
      adminId: 'admin-1',
      action: 'admin_create',
      entity: 'admin',
      entityId: 'admin-1',
    });
    expect(JSON.stringify(audit)).not.toContain(password);
    expect(JSON.stringify(audit)).not.toContain('hashed-password');
  });

  it('rejects when an admin already exists without hashing or creating', async () => {
    const { dependencies, mocks } = createDependencies();
    mocks.adminCount.mockResolvedValueOnce(1);

    await expect(createFirstAdmin('password123456', dependencies)).rejects.toMatchObject({
      name: 'AdminCreationError',
      code: 'ADMIN_EXISTS',
    });
    expect(mocks.hashPassword).not.toHaveBeenCalled();
    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });

  it('converts a P2002 race into a clear conflict error without secrets', async () => {
    const { dependencies, mocks } = createDependencies();
    mocks.runTransaction.mockRejectedValueOnce(
      Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
    );

    const password = 'race-password-123';
    const error = await createFirstAdmin(password, dependencies).catch((value: unknown) => value);

    expect(error).toMatchObject({
      name: 'AdminCreationError',
      code: 'ADMIN_CONFLICT',
      message: expect.stringContaining('concurrently'),
    });
    expect(String(error)).not.toContain(password);
    expect(String(error)).not.toContain('hashed-password');
  });

  it('propagates unexpected transaction errors', async () => {
    const { dependencies, mocks } = createDependencies();
    mocks.runTransaction.mockRejectedValueOnce(new Error('database unavailable'));

    await expect(createFirstAdmin('password123456', dependencies)).rejects.toThrow('database unavailable');
  });

  it('keeps the admin and audit operations inside one transaction', async () => {
    const { dependencies, mocks } = createDependencies();
    mocks.createAudit.mockRejectedValueOnce(new Error('audit unavailable'));

    await expect(createFirstAdmin('password123456', dependencies)).rejects.toThrow('audit unavailable');
    expect(mocks.createAdmin).toHaveBeenCalledTimes(1);
    expect(mocks.createAudit).toHaveBeenCalledTimes(1);
  });
});

describe('password policy', () => {
  it('requires at least 12 characters', () => {
    expect(isValidPassword('12345678901')).toBe(false);
    expect(isValidPassword('123456789012')).toBe(true);
  });
});

describe('runCreateAdminCli', () => {
  it('creates the admin and disconnects on success', async () => {
    const options = createFlowOptions();

    const result = await runCreateAdminCli(options);

    expect(result).toBe('created');
    expect(options.promptFirst).toHaveBeenCalledTimes(1);
    expect(options.promptConfirmation).toHaveBeenCalledTimes(1);
    expect(options.create).toHaveBeenCalledWith('valid-password-123');
    expect(options.log).toHaveBeenCalledWith('Admin created for admin@example.com');
    expect(options.disconnect).toHaveBeenCalledTimes(1);
    expect(options.error).not.toHaveBeenCalled();
  });

  it('rejects a password shorter than 12 characters before asking for confirmation', async () => {
    const options = createFlowOptions({ promptFirst: vi.fn().mockResolvedValue('short12345') });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('invalid');
    expect(options.promptConfirmation).not.toHaveBeenCalled();
    expect(options.create).not.toHaveBeenCalled();
    expect(options.error).toHaveBeenCalledWith(expect.stringContaining('12'));
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('rejects mismatched passwords without creating an admin', async () => {
    const options = createFlowOptions({
      promptConfirmation: vi.fn().mockResolvedValue('different-password'),
    });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('invalid');
    expect(options.create).not.toHaveBeenCalled();
    expect(options.error).toHaveBeenCalledWith('Passwords do not match. No changes were made.');
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('cancels when the first password is cancelled', async () => {
    const options = createFlowOptions({ promptFirst: vi.fn().mockResolvedValue(null) });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('cancelled');
    expect(options.promptConfirmation).not.toHaveBeenCalled();
    expect(options.create).not.toHaveBeenCalled();
    expect(options.error).toHaveBeenCalledWith('Cancelled. No changes were made.');
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('cancels when the confirmation is cancelled', async () => {
    const options = createFlowOptions({ promptConfirmation: vi.fn().mockResolvedValue(null) });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('cancelled');
    expect(options.create).not.toHaveBeenCalled();
    expect(options.error).toHaveBeenCalledWith('Cancelled. No changes were made.');
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('rejects before prompting when an admin already exists', async () => {
    const options = createFlowOptions({ canCreate: vi.fn().mockResolvedValue(false) });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('exists');
    expect(options.promptFirst).not.toHaveBeenCalled();
    expect(options.promptConfirmation).not.toHaveBeenCalled();
    expect(options.create).not.toHaveBeenCalled();
    expect(options.error).toHaveBeenCalledWith('An administrator account already exists. No changes were made.');
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('reports a uniqueness conflict without leaking the password', async () => {
    const password = 'unique-conflict-password-123';
    const options = createFlowOptions({
      create: vi.fn().mockRejectedValue(
        new AdminCreationError(
          'An administrator account already exists or was created concurrently. No changes were committed.',
          'ADMIN_CONFLICT',
        ),
      ),
    });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('conflict');
    expect(options.error).toHaveBeenCalledWith(expect.stringContaining('concurrently'));
    expect(JSON.stringify(errorCalls(options))).not.toContain(password);
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('reports unexpected failures without leaking error details', async () => {
    const secret = 'unique-secret-value-123';
    const options = createFlowOptions({
      create: vi.fn().mockRejectedValue(new Error(secret)),
    });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('error');
    expect(options.error).toHaveBeenCalledWith(
      'Failed to create the administrator account. No changes were committed.',
    );
    expect(JSON.stringify(errorCalls(options))).not.toContain(secret);
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('disconnects and reports an error when the admin check fails', async () => {
    const options = createFlowOptions({ canCreate: vi.fn().mockRejectedValue(new Error('check failed')) });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('error');
    expect(options.error).toHaveBeenCalledWith(
      'Failed to verify administrator status. No changes were made.',
    );
    expect(options.promptFirst).not.toHaveBeenCalled();
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('disconnects when the prompt fails unexpectedly', async () => {
    const options = createFlowOptions({
      promptFirst: vi.fn().mockRejectedValue(new Error('prompt failed')),
    });

    await expect(runCreateAdminCli(options)).rejects.toThrow('prompt failed');
    expect(options.disconnect).toHaveBeenCalledTimes(1);
  });

  it('warns when disconnect fails but keeps the successful result', async () => {
    const options = createFlowOptions({
      disconnect: vi.fn().mockRejectedValue(new Error('disconnect failed')),
    });

    const result = await runCreateAdminCli(options);

    expect(result).toBe('created');
    expect(options.error).toHaveBeenCalledWith('Warning: failed to disconnect from the database.');
  });
});