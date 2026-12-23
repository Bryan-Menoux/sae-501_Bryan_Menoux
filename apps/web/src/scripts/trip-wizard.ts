const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

export function initLivePoster(): void {
  mirrorField("title", (value) => value.trim());
  mirrorField("departureAt", (value) => (value === "" ? "" : dayFormat.format(new Date(value))));
}

function mirrorField(name: string, format: (value: string) => string): void {
  const field = document.querySelector<HTMLInputElement>(`form [name="${name}"]`);
  const target = document.querySelector<HTMLElement>(`[data-poster="${name}"]`);
  const placeholder = target?.dataset.placeholder ?? "";
  if (!field || !target) {
    return;
  }
  field.addEventListener("input", () => {
    target.textContent = format(field.value) || placeholder;
  });
}
