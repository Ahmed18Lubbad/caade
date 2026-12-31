import argon2 from 'argon2';

export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export type AdminRecord = { id: string; email: string };

export interface AdminTransaction {
  adminUser: {
    create(data: { data: { email: string; passwordHash: string; singleton: number } }): Promise<AdminRecord>;
  };
  auditLog: {
    create(data: { data: { adminId: string; action: string; entity: string; entityId: string } }): Promise<unknown>;
  };
}

export interface CreateFirstAdminDependencies {
  adminCount: () => Promise<number>;
  hashPassword: (password: string) => Promise<string>;
  email: string;
  runTransaction: <T>(fn: (transaction: AdminTransaction) => Promise<T>) => Promise<T>;
}

export class AdminCreationError extends Error {
  constructor(
    message: string,
    readonly code: 'ADMIN_EXISTS' | 'ADMIN_CONFLICT',
  ) {
    super(message);
    this.name = 'AdminCreationError';
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002';
}

export async function createFirstAdmin(
  password: string,
  dependencies: CreateFirstAdminDependencies,
): Promise<AdminRecord> {
  if ((await dependencies.adminCount()) > 0) {
    throw new AdminCreationError('An administrator account already exists. No changes were made.', 'ADMIN_EXISTS');
  }

  const passwordHash = await dependencies.hashPassword(password);

  try {
    return await dependencies.runTransaction(async (transaction) => {
      const admin = await transaction.adminUser.create({
        data: { email: dependencies.email, passwordHash, singleton: 1 },
      });
      await transaction.auditLog.create({
        data: {
          adminId: admin.id,
          action: 'admin_create',
          entity: 'admin',
          entityId: admin.id,
        },
      });
      return admin;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AdminCreationError(
        'An administrator account already exists or was created concurrently. No changes were committed.',
        'ADMIN_CONFLICT',
      );
    }
    throw error;
  }
}