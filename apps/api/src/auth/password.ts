import bcrypt from 'bcrypt';

const bcryptSaltRounds = 10;
const bcryptMaxBytes = 72;

export function isWithinBcryptByteLimit(password: string): boolean {
  return Buffer.byteLength(password, 'utf8') <= bcryptMaxBytes;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, bcryptSaltRounds);
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
