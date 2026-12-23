export function initOpenGroups(): void {
  document.querySelectorAll<HTMLDetailsElement>("details[data-group]").forEach((group) => {
    const key = `openGroup:${location.pathname}${location.search}:${group.dataset.group}`;
    const fullKey = `${key}:full`;
    const showAll = group.querySelector<HTMLButtonElement>("[data-show-all]");
    const saved = sessionStorage.getItem(key);
    if (saved !== null) {
      group.open = saved === "true";
    }
    if (showAll && sessionStorage.getItem(fullKey) !== null) {
      showAllLines(group, showAll);
    }
    group.querySelector("summary")?.addEventListener("click", () => sessionStorage.setItem(key, String(!group.open)));
    showAll?.addEventListener("click", () => {
      sessionStorage.setItem(fullKey, "");
      const firstHidden = group.querySelector<HTMLElement>("li[hidden]");
      showAllLines(group, showAll);
      firstHidden?.querySelector<HTMLElement>("button, a, summary")?.focus();
    });
  });
}

function showAllLines(group: HTMLElement, button: HTMLButtonElement): void {
  group.querySelectorAll<HTMLElement>("li[hidden]").forEach((line) => (line.hidden = false));
  button.hidden = true;
}
