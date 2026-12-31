import 'dotenv/config';
import argon2 from 'argon2';
import { prisma } from '../src/database/prisma.js';
import { env } from '../src/config/env.js';
import {
  ARGON2_OPTIONS,
  createFirstAdmin,
  type CreateFirstAdminDependencies,
} from '../src/create-admin.js';
import { promptHiddenPassword } from '../src/utils/password-prompt.js';
import { runCreateAdminCli } from '../src/create-admin-cli.js';

async function main(): Promise<void> {
  const dependencies: CreateFirstAdminDependencies = {
    adminCount: () => prisma.adminUser.count(),
    hashPassword: (password) => argon2.hash(password, ARGON2_OPTIONS),
    email: env.ADMIN_EMAIL,
    runTransaction: (fn) => prisma.$transaction(fn),
  };

  const result = await runCreateAdminCli({
    canCreate: async () => (await dependencies.adminCount()) === 0,
    promptFirst: (prompt) => promptHiddenPassword(prompt),
    promptConfirmation: (prompt) => promptHiddenPassword(prompt),
    create: (password) => createFirstAdmin(password, dependencies),
    disconnect: () => prisma.$disconnect(),
    log: (message) => console.log(message),
    error: (message) => console.error(message),
  });

  process.exitCode = result === 'created' ? 0 : 1;
}

main().catch(() => {
  console.error('Failed to create the administrator account. No changes were committed.');
  process.exitCode = 1;
});