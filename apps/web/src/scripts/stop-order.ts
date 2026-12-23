import { callApi, finish, setBusy, showError } from "./api-forms";
import { askConfirmation } from "./dialogs";

const conflictStatus = 409;
const scrollZone = 48;
const scrollStep = 10;

type Drag = { item: HTMLElement; pointerId: number; pointerY: number; offset: number };

export function initStopOrder(): void {
  const form = document.querySelector<HTMLFormElement>("[data-stop-order]");
  const list = form?.querySelector<HTMLElement>("[data-stops]");
  if (form && list) {
    new StopOrder(form, list);
  }
}

class StopOrder {
  private readonly savedItems: HTMLElement[];
  private drag: Drag | undefined;

  constructor(
    private readonly form: HTMLFormElement,
    private readonly list: HTMLElement,
  ) {
    this.savedItems = this.items;
    form.closest("dialog")?.addEventListener("close", () => this.reset());
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.save();
    });
    list.addEventListener("click", (event) => this.moveOneStep(event));
    list.addEventListener("change", (event) => this.moveToTypedRank(event));
    list.addEventListener("keydown", (event) => this.confirmTypedRank(event));
    list.addEventListener("pointerdown", (event) => this.startDrag(event));
    list.addEventListener("pointermove", (event) => this.followPointer(event));
    list.addEventListener("lostpointercapture", () => this.endDrag());
  }

  private get items(): HTMLElement[] {
    return [...this.list.querySelectorAll<HTMLElement>("[data-stop-id]")];
  }

  private moveOneStep({ target }: Event): void {
    const button = target instanceof Element ? target.closest<HTMLButtonElement>("[data-move]") : null;
    const item = button?.closest<HTMLElement>("[data-stop-id]");
    if (button && item) {
      this.move(item, this.items.indexOf(item) + (button.dataset.move === "up" ? -1 : 1));
      button.focus();
    }
  }

  private moveToTypedRank({ target }: Event): void {
    const item = target instanceof HTMLInputElement ? target.closest<HTMLElement>("[data-stop-id]") : null;
    if (item && target instanceof HTMLInputElement) {
      const rank = Number.parseInt(target.value, 10);
      this.move(item, Number.isNaN(rank) ? this.items.indexOf(item) : rank - 1);
    }
  }

  private confirmTypedRank(event: KeyboardEvent): void {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      event.target.blur();
      event.target.focus({ preventScroll: true });
      event.target.closest("li")?.scrollIntoView({ block: "nearest" });
    }
  }

  private move(item: HTMLElement, index: number): void {
    const others = this.items.filter((other) => other !== item);
    this.list.insertBefore(item, others[Math.max(0, index)] ?? null);
    this.refreshRanks();
    this.announce(item);
  }

  private refreshRanks(): void {
    this.items.forEach((item, index) => {
      const field = item.querySelector("input");
      if (field) {
        field.value = String(index + 1);
      }
    });
  }

  private announce(item: HTMLElement): void {
    const announcer = this.form.querySelector("[data-announcer]");
    if (announcer) {
      announcer.textContent = `${item.dataset.stopName} : étape ${this.items.indexOf(item) + 1}`;
    }
  }

  private startDrag(event: PointerEvent): void {
    const grip = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-grip]") : null;
    const item = grip?.closest<HTMLElement>("[data-stop-id]");
    if (!grip || !item || event.button !== 0 || this.drag) {
      return;
    }
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    item.dataset.dragging = "";
    this.drag = { item, pointerId: event.pointerId, pointerY: event.clientY, offset: event.clientY - item.getBoundingClientRect().top };
    requestAnimationFrame(() => this.continueDrag());
  }

  private followPointer({ pointerId, clientY }: PointerEvent): void {
    if (this.drag?.pointerId === pointerId) {
      this.drag.pointerY = clientY;
    }
  }

  private continueDrag(): void {
    if (this.drag) {
      this.scrollNearEdges(this.drag);
      this.swapWithNeighbours(this.drag);
      this.placeUnderPointer(this.drag);
      requestAnimationFrame(() => this.continueDrag());
    }
  }

  private scrollNearEdges({ pointerY }: Drag): void {
    const { top, bottom } = this.list.getBoundingClientRect();
    if (pointerY < top + scrollZone) {
      this.list.scrollTop -= scrollStep;
    } else if (pointerY > bottom - scrollZone) {
      this.list.scrollTop += scrollStep;
    }
  }

  private swapWithNeighbours({ item, pointerY }: Drag): void {
    for (let previous = item.previousElementSibling; previous && pointerY < findMiddle(previous); previous = item.previousElementSibling) {
      item.after(previous);
    }
    for (let next = item.nextElementSibling; next && pointerY > findMiddle(next); next = item.nextElementSibling) {
      item.before(next);
    }
    this.refreshRanks();
  }

  private placeUnderPointer({ item, pointerY, offset }: Drag): void {
    item.style.translate = "";
    const { top, height } = item.getBoundingClientRect();
    const list = this.list.getBoundingClientRect();
    const wanted = Math.min(Math.max(pointerY - offset, list.top), list.bottom - height);
    item.style.translate = `0 ${wanted - top}px`;
  }

  private endDrag(): void {
    if (this.drag) {
      const { item } = this.drag;
      this.drag = undefined;
      item.style.translate = "";
      delete item.dataset.dragging;
      this.announce(item);
    }
  }

  private reset(): void {
    this.endDrag();
    this.list.replaceChildren(...this.savedItems);
    this.refreshRanks();
    showError(this.form, undefined);
  }

  private async save(): Promise<void> {
    const url = this.form.dataset.stopOrder ?? "";
    const button = this.form.querySelector<HTMLButtonElement>('[type="submit"]');
    const stopIds = this.items.map((item) => item.dataset.stopId);
    setBusy(button, true);
    showError(this.form, undefined);
    let result = await callApi(url, "PUT", { stopIds });
    if (!result.ok && result.status === conflictStatus) {
      if (!(await askConfirmation({ title: "Changer l’ordre ?", detail: result.message, action: "Changer l’ordre" }))) {
        setBusy(button, false);
        return;
      }
      result = await callApi(url, "PUT", { stopIds, removeSegments: true });
    }
    if (result.ok) {
      finish();
      return;
    }
    setBusy(button, false);
    showError(this.form, result.message);
  }
}

function findMiddle(element: Element): number {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
}
