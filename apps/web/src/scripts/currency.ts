const ratesUrl = "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=";
const unavailableMessage = "Taux indisponible : les montants restent affichés en euros.";

export async function initCurrencies(): Promise<void> {
  const amounts = [...document.querySelectorAll<HTMLElement>("[data-currency]")];
  const currencies = [...new Set(amounts.map((element) => element.dataset.currency ?? ""))].filter(Boolean);
  if (currencies.length === 0) {
    return;
  }
  try {
    const response = await fetch(ratesUrl + currencies.map(encodeURIComponent).join(","));
    const { rates }: { rates: Record<string, number> } = await response.json();
    amounts.forEach((element) => showConverted(element, rates));
  } catch {
    showWarning();
  }
}

function showConverted(element: HTMLElement, rates: Record<string, number>): void {
  const currency = element.dataset.currency ?? "";
  const rate = rates[currency];
  if (rate === undefined) {
    showWarning();
    return;
  }
  const converted = Number(element.dataset.eur) * rate;
  element.textContent = `(${new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(converted)})`;
}

function showWarning(): void {
  const warning = document.querySelector<HTMLElement>("[data-currency-warning]");
  if (warning) {
    warning.textContent = unavailableMessage;
    warning.hidden = false;
  }
}
