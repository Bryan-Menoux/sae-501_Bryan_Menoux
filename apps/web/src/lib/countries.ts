const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const nonCountryCodes = new Set(["AC", "CP", "DG", "EA", "EU", "EZ", "IC", "TA", "UK", "UN"]);
const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });
const nameCollator = new Intl.Collator("fr");

export type Country = { code: string; name: string };

const countries = buildCountries();

export function listCountries(): Country[] {
  return countries;
}

export function countryName(code: string): string | null {
  const normalized = code.toUpperCase();
  const name = regionNames.of(normalized);
  return name && name !== normalized ? name : null;
}

function buildCountries(): Country[] {
  return [...letters]
    .flatMap((first) => [...letters].map((second) => `${first}${second}`))
    .map((code) => ({ code, name: regionNames.of(code) ?? code }))
    .filter((country) => country.name !== country.code && !nonCountryCodes.has(country.code))
    .sort((first, second) => nameCollator.compare(first.name, second.name));
}
