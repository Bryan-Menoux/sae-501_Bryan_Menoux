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

function readWebOrigin(isProduction: boolean): string {
  const webOrigin = process.env.WEB_ORIGIN ?? defaultWebOrigin;
  if (isProduction && !webOrigin.startsWith('https://')) {
    throw new Error('WEB_ORIGIN must use https:// in production.');
  }
  return webOrigin;
}

export function readConfig(): AppConfig {
  loadDotEnvFile();
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    databaseUrl: readRequiredVariable('DATABASE_URL'),
    sessionSecret: readSessionSecret(),
    webOrigin: readWebOrigin(isProduction),
    isProduction,
    port: Number(process.env.PORT ?? defaultPort),
  };
}
