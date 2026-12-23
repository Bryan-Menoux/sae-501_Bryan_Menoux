const storageKey = "returnPath";
const allowedPath = /^\/invitations\/[\w-]+$/;

export function rememberReturnPath(path: string): void {
  sessionStorage.setItem(storageKey, path);
}

export function forgetReturnPath(): void {
  sessionStorage.removeItem(storageKey);
}

export function takeReturnPath(fallback: string): string {
  const path = sessionStorage.getItem(storageKey) ?? "";
  forgetReturnPath();
  return allowedPath.test(path) ? path : fallback;
}
