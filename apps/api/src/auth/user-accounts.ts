import { Prisma } from '../../generated/prisma/client.js';
import type { Database } from '../db.js';

const uniqueConstraintErrorCode = 'P2002';

export type PublicUser = {
  id: string;
  displayName: string;
  email: string;
};

export type StoredAccount = PublicUser & {
  passwordHash: string;
};

export type NewAccount = {
  displayName: string;
  email: string;
  passwordHash: string;
};

export class EmailAlreadyUsedError extends Error {
  constructor() {
    super('Email already used');
  }
}

export async function createAccount(database: Database, account: NewAccount): Promise<PublicUser> {
  try {
    return await database.user.create({
      data: {
        displayName: account.displayName,
        email: normalizeEmail(account.email),
        passwordHash: account.passwordHash,
      },
      select: { id: true, displayName: true, email: true },
    });
  } catch (error) {
    if (isUniqueEmailViolation(error)) {
      throw new EmailAlreadyUsedError();
    }
    throw error;
  }
}

export function findAccountByEmail(database: Database, email: string): Promise<StoredAccount | null> {
  return database.user.findUnique({
    where: { email: normalizeEmail(email) },
    select: { id: true, displayName: true, email: true, passwordHash: true },
  });
}

export function findAccountById(database: Database, id: string): Promise<PublicUser | null> {
  return database.user.findUnique({
    where: { id },
    select: { id: true, displayName: true, email: true },
  });
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isUniqueEmailViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === uniqueConstraintErrorCode;
}
