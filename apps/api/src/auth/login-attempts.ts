const maxFailures = 10;
const minuteMs = 60 * 1000;

export const attemptWindowMs = 15 * minuteMs;

type Attempts = { count: number; expiresAt: number };

export class LoginAttempts {
  private readonly attempts = new Map<string, Attempts>();

  register(key: string): number {
    const now = Date.now();
    this.forgetExpired(now);
    const current = this.attempts.get(key) ?? { count: 0, expiresAt: now + attemptWindowMs };
    if (current.count >= maxFailures) {
      return current.expiresAt - now;
    }
    this.attempts.set(key, { ...current, count: current.count + 1 });
    return 0;
  }

  clear(key: string): void {
    this.attempts.delete(key);
  }

  private forgetExpired(now: number): void {
    for (const [key, { expiresAt }] of this.attempts) {
      if (expiresAt <= now) {
        this.attempts.delete(key);
      }
    }
  }
}

export function tooManyAttemptsMessage(remainingMs: number): string {
  const minutes = Math.max(1, Math.ceil(remainingMs / minuteMs));
  return `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`;
}
