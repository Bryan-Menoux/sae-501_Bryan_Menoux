import { callApi } from "./api-forms";
import { forgetReturnPath, rememberReturnPath } from "./return-path";

const unauthorizedStatus = 401;
const copiedMessage = "Lien copié.";
const copyFailedMessage = "Copie impossible : sélectionnez le lien et copiez-le.";
const shareTitle = "Invitation à un voyage Etavia";

export function initInvitationLink(): void {
  const create = document.querySelector<HTMLButtonElement>("[data-create-invitation]");
  const panel = document.querySelector<HTMLElement>("[data-invitation]");
  const input = panel?.querySelector("input");
  if (!create || !panel || !input) {
    return;
  }

  create.addEventListener("click", async () => {
    create.disabled = true;
    const result = await callApi(create.dataset.createInvitation ?? "", "POST");
    create.disabled = false;
    if (!result.ok) {
      showStatus(result.message);
      return;
    }
    const { invitation } = result.data as { invitation: { token: string } };
    input.value = `${window.location.origin}/invitations/${invitation.token}`;
    panel.hidden = false;
  });

  panel.querySelector("[data-copy]")?.addEventListener("click", () => void copyLink(input));
  const share = panel.querySelector<HTMLButtonElement>("[data-share]");
  if (share && typeof navigator.share === "function") {
    share.hidden = false;
    share.addEventListener("click", () => void navigator.share({ title: shareTitle, url: input.value }).catch(() => undefined));
  }
}

async function copyLink(input: HTMLInputElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(input.value);
    showStatus(copiedMessage);
  } catch {
    input.select();
    showStatus(copyFailedMessage);
  }
}

function showStatus(message: string): void {
  const status = document.querySelector<HTMLElement>("[data-invitation-status]");
  if (status) {
    status.textContent = message;
    status.hidden = false;
  }
}

export function initInvitationForm(): void {
  const form = document.querySelector<HTMLFormElement>("[data-invitation-form]");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const link = form.querySelector("input")?.value.trim() ?? "";
    const token = /\/invitations\/([\w-]+)\/?$/.exec(link)?.[1];
    const error = form.querySelector<HTMLElement>('[role="alert"]');
    if (token) {
      window.location.assign(`/invitations/${token}`);
    } else if (error) {
      error.hidden = false;
    }
  });
}

export function initInvitationPreview(): void {
  const panel = document.querySelector<HTMLElement>("[data-token]");
  if (panel) {
    void showInvitation(panel);
  }
}

async function showInvitation(panel: HTMLElement): Promise<void> {
  rememberReturnPath(window.location.pathname);
  const result = await callApi("/trips/invitations/preview", "POST", { token: panel.dataset.token });
  if (!result.ok && result.status === unauthorizedStatus) {
    return;
  }
  forgetReturnPath();
  const message = panel.querySelector<HTMLElement>("[data-message]");
  const title = document.querySelector<HTMLElement>("[data-trip-title]");
  const button = panel.querySelector("button");
  if (!message || !title || !button) {
    return;
  }
  if (!result.ok) {
    message.textContent = result.message;
    return;
  }
  const { invitation } = result.data as { invitation: { tripId: string; title: string; alreadyMember: boolean } };
  title.textContent = invitation.title;
  message.textContent = invitation.alreadyMember ? `Vous faites déjà partie de «\u00a0${invitation.title}\u00a0».` : `On vous propose de rejoindre «\u00a0${invitation.title}\u00a0».`;
  button.textContent = invitation.alreadyMember ? "Ouvrir le voyage" : "Rejoindre ce voyage";
  button.dataset.redirect = `/trips/${invitation.tripId}`;
  button.hidden = false;
}
