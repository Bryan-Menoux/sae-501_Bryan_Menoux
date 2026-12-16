import type { PreferenceOption } from "./profile";

const categoryTitles: Record<string, string> = { activity: "Activités", transport: "Transports" };

export type PreferenceGroup = { title: string; options: PreferenceOption[] };

export function groupPreferences(options: PreferenceOption[]): PreferenceGroup[] {
  const categories = [...new Set(options.map((option) => option.category))];
  return categories.map((category) => ({
    title: categoryTitles[category] ?? category,
    options: options.filter((option) => option.category === category),
  }));
}
