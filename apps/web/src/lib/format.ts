const timeZone = "Europe/Paris";
const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone });
const momentFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone });

export function formatDay(value: string): string {
  return dayFormat.format(new Date(value));
}

export function formatMoment(value: string): string {
  return momentFormat.format(new Date(value));
}

export function formatPeriod(start: string | null, end: string | null): string | null {
  if (start && end) {
    return dayFormat.formatRange(new Date(start), new Date(end));
  }
  if (start) {
    return `Arrivée le ${formatDay(start)}`;
  }
  return end ? `Départ le ${formatDay(end)}` : null;
}

export function formatCount(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count > 1 ? plural : singular}`;
}

export function formatRoute(stopNames: string[]): string | null {
  const first = stopNames[0];
  const last = stopNames.at(-1);
  return first === undefined || stopNames.length === 1 ? (first ?? null) : `${first} – ${last}`;
}

export const memberColorNames = ["Bleu", "Orange", "Vert", "Prune", "Rose", "Turquoise", "Violet", "Olive", "Indigo"];

export function isCustomColor(color: string): boolean {
  return color.startsWith("#");
}

export function toMemberColorStyle(color: string): string {
  return `--member-color: ${isCustomColor(color) ? color : `var(--member-${color})`}`;
}

export const transportLabels = {
  PLANE: "Avion",
  TRAIN: "Train",
  BUS: "Bus",
  FERRY: "Ferry",
  TAXI: "Taxi",
  VEHICLE: "Voiture",
  WALK: "À pied",
} as const;

export const roleLabels = { OWNER: "Propriétaire", ADMIN: "Administrateur", MEMBER: "Membre" } as const;
