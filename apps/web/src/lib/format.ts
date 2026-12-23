const timeZone = "Europe/Paris";
const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone });
const momentFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short", timeZone });
const shortDayFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone });
const euroFormat = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const dayMs = 24 * 60 * 60 * 1000;

export function formatDay(value: string): string {
  return dayFormat.format(new Date(value));
}

export function formatMoment(value: string): string {
  return momentFormat.format(new Date(value));
}

export function formatTime(value: string): string {
  return timeFormat.format(new Date(value));
}

export function formatDayName(value: string): string {
  if (isDaysAgo(value, 0)) {
    return "Aujourd’hui";
  }
  return isDaysAgo(value, 1) ? "Hier" : formatDay(value);
}

export function formatShortMoment(value: string): string {
  if (isDaysAgo(value, 0)) {
    return formatTime(value);
  }
  return isDaysAgo(value, 1) ? "Hier" : shortDayFormat.format(new Date(value));
}

function isDaysAgo(value: string, days: number): boolean {
  return formatDay(value) === dayFormat.format(Date.now() - days * dayMs);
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

export function formatEuros(amount: number): string {
  return euroFormat.format(amount);
}

export function describeGap(planned: number, actual: number): string | null {
  const gap = Math.round((actual - planned) * 100) / 100;
  if (gap === 0) {
    return null;
  }
  return `${formatEuros(Math.abs(gap))} de ${gap > 0 ? "plus" : "moins"} que prévu`;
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

export const statusLabels = {
  TO_BUY: "À acheter",
  BOUGHT: "Acheté",
  ALREADY_OWNED: "Je l’ai déjà",
  TO_RENT: "À louer",
  RENTED: "Loué",
  TO_PREPARE: "À préparer",
  READY: "Prêt",
} as const;

export const roleLabels = { OWNER: "Propriétaire", ADMIN: "Administrateur", MEMBER: "Membre" } as const;

export const proposalLabels = { PROPOSED: "En attente", VALIDATED: "Acceptée", REJECTED: "Refusée" } as const;
