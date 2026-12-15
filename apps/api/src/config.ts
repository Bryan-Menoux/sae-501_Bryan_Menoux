import { existsSync } from 'node:fs';

export type AppConfig = {
  databaseUrl: string;
  sessionSecret: string;
  webOrigin: string;
  isProduction: boolean;
  port: number;
};

const minSessionSecretLength = 32;
const defaultWebOrigin = 'http://localhost:4321';
const defaultPort = 3000;

function loadDotEnvFile(): void {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
}

function readRequiredVariable(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

function readSessionSecret(): string {
  const secret = readRequiredVariable('SESSION_SECRET');
  if (secret.length < minSessionSecretLength) {
    throw new Error(`SESSION_SECRET must contain at least ${minSessionSecretLength} characters.`);
  }
  return secret;
}

export function readConfig(): AppConfig {
  loadDotEnvFile();
  return {
    databaseUrl: readRequiredVariable('DATABASE_URL'),
    sessionSecret: readSessionSecret(),
    webOrigin: process.env.WEB_ORIGIN ?? defaultWebOrigin,
    isProduction: process.env.NODE_ENV === 'production',
    port: Number(process.env.PORT ?? defaultPort),
  };
}
