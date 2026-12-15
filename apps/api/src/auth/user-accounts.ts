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

export class UserAccounts {
  constructor(private readonly database: Database) {}

  async create(account: NewAccount): Promise<PublicUser> {
    try {
      return await this.database.user.create({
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

  findByEmail(email: string): Promise<StoredAccount | null> {
    return this.database.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: { id: true, displayName: true, email: true, passwordHash: true },
    });
  }

  findById(id: string): Promise<PublicUser | null> {
    return this.database.user.findUnique({
      where: { id },
      select: { id: true, displayName: true, email: true },
    });
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isUniqueEmailViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === uniqueConstraintErrorCode;
}
