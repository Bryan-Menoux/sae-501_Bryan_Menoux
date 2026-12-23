type Question = { title: string; detail?: string | undefined; action: string; isDestructive?: boolean; canRefuse?: boolean };

const acceptedValue = "accepted";
let lastAnswer = Promise.resolve(false);

export function askConfirmation(question: Question): Promise<boolean> {
  const answer = lastAnswer.then(() => showQuestion(question));
  lastAnswer = answer;
  return answer;
}

export function showFailure(message: string): void {
  void askConfirmation({ title: "Action impossible", detail: message, action: "Fermer", canRefuse: false });
}

function showQuestion({ title, detail = "", action, isDestructive = false, canRefuse = true }: Question): Promise<boolean> {
  const dialog = document.querySelector<HTMLDialogElement>("#question");
  const heading = dialog?.querySelector<HTMLElement>("#question-heading");
  const text = dialog?.querySelector<HTMLElement>("[data-question-detail]");
  const accept = dialog?.querySelector<HTMLElement>("[data-question-accept]");
  const refuse = dialog?.querySelector<HTMLElement>("[data-question-refuse]");
  if (!dialog || !heading || !text || !accept || !refuse) {
    return Promise.resolve(false);
  }
  heading.textContent = title.replace(" ?", "\u00a0?");
  text.textContent = detail;
  text.hidden = detail === "";
  accept.textContent = action;
  accept.classList.toggle("btn-destructive", isDestructive);
  accept.classList.toggle("btn-primary", !isDestructive);
  refuse.hidden = !canRefuse;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === acceptedValue), { once: true });
  });
}

export function initDialogs(): void {
  let isPressOnBackdrop = false;
  document.addEventListener("pointerdown", (event) => {
    isPressOnBackdrop = isOnBackdrop(event);
  });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const opener = event.target.closest<HTMLElement>("[data-open-dialog]");
    if (opener) {
      openDialog(opener.dataset.openDialog ?? "");
      return;
    }
    const clickedBackdrop = isPressOnBackdrop && isOnBackdrop(event);
    if (clickedBackdrop || event.target.closest("[data-close-dialog]")) {
      event.target.closest("dialog")?.close();
    }
  });
}

function isOnBackdrop({ target, clientX, clientY }: MouseEvent): boolean {
  if (!(target instanceof HTMLDialogElement)) {
    return false;
  }
  const { left, right, top, bottom } = target.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
}

function openDialog(id: string): void {
  const dialog = document.getElementById(id);
  if (dialog instanceof HTMLDialogElement) {
    dialog.showModal();
  }
}
