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
