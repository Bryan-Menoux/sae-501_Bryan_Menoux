export function toNullableDate(value: string | null | undefined): Date | null {
  return value === null || value === undefined ? null : new Date(value);
}

export function toNullableIsoString(value: Date | null): string | null {
  return value === null ? null : value.toISOString();
}
