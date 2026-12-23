import { formatDayName, formatShortMoment, formatTime } from "../lib/format";
import { deletedAccountName, describeLastMessage, describePlacement, type Conversation, type Message, type MessagePage } from "../lib/messages";
import { apiBaseUrl } from "./api-client";
import { callApi, setBusy, showError } from "./api-forms";
import { askConfirmation, showFailure } from "./dialogs";

const reconnectDelayMs = 10 * 1000;
const notFoundStatus = 404;
const mouseQuery = "(pointer: fine)";
const composerLabels = {
  writing: { field: "Votre message", button: "Envoyer" },
  editing: { field: "Modifier votre message", button: "Enregistrer la modification" },
};
const deleteQuestion = { title: "Supprimer ce message ?", action: "Supprimer", isDestructive: true };

type LiveEvent = { conversationKey: string; message?: Message; deletedMessageId?: string };
type MessageResponse = { message: Message };
type ComposerActions = { send: (content: string) => void; save: (id: string, content: string) => void };
type MenuActions = { edit: (item: HTMLElement) => void; remove: (item: HTMLElement) => void };

export function initChat(): void {
  const root = document.querySelector<HTMLElement>("[data-chat]");
  if (root) {
    new Chat(root).start();
  }
}

function find<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Élément manquant : ${selector}`);
  }
  return element;
}

function cloneTemplate(selector: string): HTMLElement {
  const copy = find<HTMLTemplateElement>(document, selector).content.firstElementChild?.cloneNode(true);
  if (!(copy instanceof HTMLElement)) {
    throw new Error(`Modèle vide : ${selector}`);
  }
  return copy;
}

function fillPhoto(photo: HTMLElement, name: string | null, path: string | null): void {
  const image = find<HTMLImageElement>(photo, "img");
  find(photo, "[data-initial]").textContent = name?.charAt(0) ?? "?";
  image.hidden = path === null;
  if (path !== null) {
    image.src = `${apiBaseUrl}${path}`;
  }
}

function fillCount(badge: HTMLElement, count: number): void {
  badge.hidden = count === 0;
  find(badge, "[data-count]").textContent = String(count);
}

function isLiveEvent(value: unknown): value is LiveEvent {
  return typeof value === "object" && value !== null && "conversationKey" in value && ("message" in value || "deletedMessageId" in value);
}

class ConversationList {
  private readonly list: HTMLElement;

  constructor(
    private readonly root: HTMLElement,
    private readonly tripUrl: string,
    private readonly userId: string,
  ) {
    this.list = find(root, "[data-conversations]");
  }

  show(conversations: Conversation[]): void {
    const rows = conversations.map((conversation) => {
      const row = this.findRow(conversation.key) ?? cloneTemplate("[data-conversation-template]");
      this.fill(row, conversation);
      return row;
    });
    this.arrange(rows);
    find(this.root, "[data-alone]").hidden = conversations.length > 1;
    fillCount(
      find(document, "[data-unread-messages]"),
      conversations.reduce((total, { unreadCount }) => total + unreadCount, 0),
    );
  }

  private findRow(key: string): HTMLElement | null {
    return this.list.querySelector<HTMLElement>(`[data-conversation="${CSS.escape(key)}"]`);
  }

  private fill(row: HTMLElement, conversation: Conversation): void {
    const { key, name, photoPath, lastMessage, unreadCount } = conversation;
    const link = find<HTMLAnchorElement>(row, "a");
    const time = find<HTMLTimeElement>(row, "[data-time]");
    const photo = row.querySelector<HTMLElement>("[data-person-photo]");
    row.dataset.conversation = key;
    link.href = `${this.tripUrl}/messages/${key}#discussion`;
    link.classList.toggle("conversation-unread", unreadCount > 0);
    find(row, "[data-name]").textContent = name ?? deletedAccountName;
    find(row, "[data-last-message]").textContent = describeLastMessage(conversation, this.userId);
    time.dateTime = lastMessage?.createdAt ?? "";
    time.textContent = lastMessage ? formatShortMoment(lastMessage.createdAt) : "";
    fillCount(find(row, "[data-unread]"), unreadCount);
    if (photo) {
      fillPhoto(photo, name, photoPath);
    }
  }

  private arrange(rows: HTMLElement[]): void {
    const current = [...this.list.children];
    if (rows.length === current.length && rows.every((row, index) => row === current[index])) {
      return;
    }
    const focused = document.activeElement;
    this.list.replaceChildren(...rows);
    if (focused instanceof HTMLElement && this.list.contains(focused)) {
      focused.focus();
    }
  }
}

class MessageThread {
  readonly olderButton: HTMLButtonElement;
  private readonly scroller: HTMLElement;
  private readonly list: HTMLElement;
  private readonly emptyText: HTMLElement;

  constructor(
    root: HTMLElement,
    private readonly userId: string,
  ) {
    this.scroller = find(root, "[data-thread]");
    this.list = find(root, "[data-messages]");
    this.emptyText = find(root, "[data-empty]");
    this.olderButton = find<HTMLButtonElement>(root, "[data-older]");
  }

  get start(): string {
    return this.items[0]?.dataset.sentAt ?? "";
  }

  show(messages: Message[]): Message[] {
    const added = messages.filter(({ id }) => this.findItem(id) === null);
    this.change(() => messages.forEach((message) => this.place(message)));
    return added;
  }

  showLatest({ messages, hasMore }: MessagePage): Message[] {
    const isShown = messages.map(({ id }) => this.findItem(id) !== null);
    const isContinuous = !hasMore || isShown.includes(true);
    const start = hasMore && isContinuous ? (messages[0]?.createdAt ?? "") : "";
    const received = new Set(messages.map(({ id }) => id));
    const outdated = this.items.filter(({ dataset }) => dataset.message !== undefined && !received.has(dataset.message) && (dataset.sentAt ?? "") >= start);
    if (!hasMore || !isContinuous) {
      this.olderButton.hidden = !hasMore;
    }
    this.change(() => outdated.forEach((item) => item.remove()));
    return this.show(messages);
  }

  showOlder({ messages, hasMore }: MessagePage): void {
    this.show(messages);
    this.olderButton.hidden = !hasMore;
    if (!hasMore) {
      this.scroller.focus({ preventScroll: true });
    }
  }

  showPending(content: string): HTMLElement {
    const item = cloneTemplate("[data-message-template]");
    const createdAt = new Date().toISOString();
    this.fill(item, { id: "", content, authorId: this.userId, authorName: null, authorPhotoPath: null, createdAt, updatedAt: null });
    item.removeAttribute("data-message");
    item.classList.add("message-pending");
    this.change(() => this.list.append(item));
    this.scroller.scrollTop = 0;
    return item;
  }

  remove(item: HTMLElement | null): void {
    this.change(() => item?.remove());
  }

  findItem(id: string): HTMLElement | null {
    return this.list.querySelector<HTMLElement>(`[data-message="${CSS.escape(id)}"]`);
  }

  private get items(): HTMLElement[] {
    return [...this.list.querySelectorAll<HTMLElement>(".message")];
  }

  private place(message: Message): void {
    const shown = this.findItem(message.id);
    const item = shown ?? cloneTemplate("[data-message-template]");
    this.fill(item, message);
    if (!shown) {
      const next = this.items.find(({ classList, dataset }) => classList.contains("message-pending") || (dataset.sentAt ?? "") > message.createdAt);
      this.list.insertBefore(item, next ?? null);
    }
  }

  private fill(item: HTMLElement, message: Message): void {
    const isMine = message.authorId === this.userId;
    const time = find<HTMLTimeElement>(item, "[data-time]");
    item.dataset.message = message.id;
    item.dataset.author = message.authorId ?? "";
    item.dataset.sentAt = message.createdAt;
    item.classList.toggle("message-mine", isMine);
    item.classList.toggle("message-edited", message.updatedAt !== null);
    find(item, "[data-day]").textContent = formatDayName(message.createdAt);
    find(item, "[data-author-name]").textContent = isMine ? "Vous" : (message.authorName ?? deletedAccountName);
    find(item, "[data-content]").textContent = message.content;
    time.dateTime = message.createdAt;
    time.textContent = formatTime(message.createdAt);
    fillPhoto(find(item, "[data-person-photo]"), message.authorName, message.authorPhotoPath);
  }

  private change(apply: () => void): void {
    const anchor = this.scroller.scrollTop < 0 ? this.findFirstVisible() : undefined;
    const top = anchor?.getBoundingClientRect().top ?? 0;
    apply();
    this.refreshPlacement();
    if (anchor?.isConnected) {
      this.scroller.scrollTop += anchor.getBoundingClientRect().top - top;
    }
  }

  private findFirstVisible(): HTMLElement | undefined {
    const { top } = this.scroller.getBoundingClientRect();
    return [...this.list.querySelectorAll<HTMLElement>("[data-content]")].find((content) => content.getBoundingClientRect().bottom > top);
  }

  private refreshPlacement(): void {
    const items = this.items;
    const sent = items.map(({ dataset }) => ({ authorId: dataset.author ?? "", createdAt: dataset.sentAt ?? "" }));
    sent.forEach((message, index) => {
      const placement = describePlacement(message, sent[index - 1], sent[index + 1]);
      Object.entries(placement).forEach(([name, isActive]) => items[index]?.classList.toggle(name, isActive));
    });
    this.emptyText.hidden = items.length > 0;
  }
}

class MessageMenu {
  private readonly menu: HTMLElement;
  private readonly scroller: HTMLElement;
  private chosen: HTMLElement | undefined;

  constructor(
    private readonly root: HTMLElement,
    private readonly actions: MenuActions,
  ) {
    this.menu = find(document, "[data-message-menu]");
    this.scroller = find(root, "[data-thread]");
  }

  start(): void {
    this.root.addEventListener("click", (event) => this.choose(event.target));
    this.menu.addEventListener("toggle", () => this.chosen?.classList.toggle("message-chosen", this.menu.matches(":popover-open")));
    this.menu.querySelector("[data-edit-message]")?.addEventListener("click", () => this.run(this.actions.edit));
    find(this.menu, "[data-delete-message]").addEventListener("click", () => this.run(this.actions.remove));
    this.scroller.addEventListener("scroll", () => this.menu.hidePopover());
    window.visualViewport?.addEventListener("resize", () => this.menu.hidePopover());
    [this.scroller, this.menu].forEach((area) => area.addEventListener("mousedown", keepFocus));
  }

  private choose(target: EventTarget | null): void {
    const button = target instanceof Element ? target.closest("[popovertarget]") : null;
    const item = button?.closest<HTMLElement>("[data-message]");
    if (button && item) {
      this.chosen?.classList.remove("message-chosen");
      this.chosen = item;
      this.placeNextTo(button);
    }
  }

  private placeNextTo(button: Element): void {
    const { top, bottom, right } = button.getBoundingClientRect();
    const area = this.scroller.getBoundingClientRect();
    const isAbove = top > area.top + area.height / 2;
    this.menu.classList.toggle("message-menu-above", isAbove);
    this.menu.style.setProperty("--menu-top", `${isAbove ? top : bottom}px`);
    this.menu.style.setProperty("--menu-end", `${right}px`);
  }

  private run(action: (item: HTMLElement) => void): void {
    this.menu.hidePopover();
    if (this.chosen) {
      action(this.chosen);
    }
  }
}

class Composer {
  private readonly field: HTMLTextAreaElement;
  private readonly button: HTMLButtonElement;
  private edited: HTMLElement | undefined;
  private draft = "";

  constructor(
    private readonly form: HTMLFormElement,
    private readonly actions: ComposerActions,
  ) {
    this.field = find<HTMLTextAreaElement>(form, "textarea");
    this.button = find<HTMLButtonElement>(form, '[type="submit"]');
  }

  start(): void {
    this.button.addEventListener("mousedown", (event) => event.preventDefault());
    this.field.addEventListener("input", () => fitHeight(this.field));
    this.field.addEventListener("keydown", (event) => this.handleKey(event));
    find(this.form, "[data-cancel-edit]").addEventListener("click", () => this.cancelEditing());
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.submit();
    });
  }

  edit(item: HTMLElement): void {
    const content = readContent(item);
    if (!this.edited) {
      this.draft = this.field.value;
    }
    this.markEdited(item);
    find(this.form, "[data-edited-text]").textContent = content;
    this.showError(undefined);
    this.write(content);
    this.field.focus({ preventScroll: true });
    this.field.setSelectionRange(content.length, content.length);
    this.field.scrollTop = this.field.scrollHeight;
    item.scrollIntoView({ block: "nearest" });
  }

  stopEditing(id: string): void {
    if (this.edited?.dataset.message !== id) {
      return;
    }
    this.markEdited(undefined);
    this.showError(undefined);
    this.write(this.draft);
    this.draft = "";
  }

  returnDrafts(contents: string[]): void {
    const current = this.edited ? this.draft : this.field.value;
    const draft = [...contents, current].filter((text) => text !== "").join("\n");
    if (this.edited) {
      this.draft = draft;
    } else {
      this.write(draft);
    }
  }

  setBusy(busy: boolean): void {
    setBusy(this.button, busy);
  }

  showError(message: string | undefined): void {
    showError(this.form, message);
  }

  private handleKey(event: KeyboardEvent): void {
    if (event.isComposing) {
      return;
    }
    if (event.key === "Escape") {
      this.cancelEditing();
    } else if (event.key === "Enter" && !event.shiftKey && window.matchMedia(mouseQuery).matches) {
      event.preventDefault();
      this.form.requestSubmit();
    }
  }

  private cancelEditing(): void {
    if (this.edited) {
      this.stopEditing(this.edited.dataset.message ?? "");
      this.field.focus({ preventScroll: true });
    }
  }

  private submit(): void {
    const content = this.field.value.trim();
    if (content === "" || this.button.disabled) {
      return;
    }
    this.showError(undefined);
    if (!this.edited) {
      this.write("");
      this.actions.send(content);
    } else if (content === readContent(this.edited)) {
      this.cancelEditing();
    } else {
      this.actions.save(this.edited.dataset.message ?? "", content);
    }
  }

  private markEdited(item: HTMLElement | undefined): void {
    const labels = item ? composerLabels.editing : composerLabels.writing;
    this.edited?.classList.remove("message-editing");
    item?.classList.add("message-editing");
    this.edited = item;
    this.form.toggleAttribute("data-editing", item !== undefined);
    this.field.setAttribute("aria-label", labels.field);
    this.button.setAttribute("aria-label", labels.button);
  }

  private write(text: string): void {
    this.field.value = text;
    fitHeight(this.field);
  }
}

class Chat {
  private readonly key: string;
  private readonly tripUrl: string;
  private readonly conversationUrl: string;
  private readonly userId: string;
  private readonly thread: MessageThread;
  private readonly conversations: ConversationList;
  private readonly menu: MessageMenu;
  private readonly composer: Composer | undefined;
  private readonly outbox: { content: string; item: HTMLElement }[] = [];
  private socket: WebSocket | undefined;
  private changes: Promise<void> = Promise.resolve();
  private refreshCount = 0;
  private isEndVisible = false;

  constructor(private readonly root: HTMLElement) {
    const { conversationKey = "", tripUrl = "", user = "" } = root.dataset;
    this.key = conversationKey;
    this.tripUrl = tripUrl;
    this.conversationUrl = `${tripUrl}/conversations/${conversationKey}`;
    this.userId = user;
    this.thread = new MessageThread(root, user);
    this.conversations = new ConversationList(root, tripUrl, user);
    this.menu = new MessageMenu(root, {
      edit: (item) => this.composer?.edit(item),
      remove: (item) => void this.deleteMessage(item.dataset.message ?? ""),
    });
    const form = root.querySelector<HTMLFormElement>("[data-composer]");
    this.composer = form
      ? new Composer(form, {
          send: (content) => this.send(content),
          save: (id, content) => void this.saveMessage(id, content),
        })
      : undefined;
  }

  start(): void {
    this.menu.start();
    this.composer?.start();
    followKeyboard(find(this.root, "[data-conversation-view]"));
    this.thread.olderButton.addEventListener("click", () => void this.queue(() => this.loadOlder()));
    new IntersectionObserver((entries) => this.handleEndVisibility(entries.at(-1)?.isIntersecting ?? false)).observe(find(this.root, "[data-thread-end]"));
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        void this.catchUp();
        this.reconnect();
      }
    });
    window.setInterval(() => this.reconnect(), reconnectDelayMs);
    this.connect();
  }

  private connect(): void {
    const url = new URL(`${apiBaseUrl}${this.tripUrl}/live`, window.location.href);
    url.protocol = url.protocol.replace("http", "ws");
    this.socket = new WebSocket(url);
    this.socket.addEventListener("open", () => void this.catchUp());
    this.socket.addEventListener("close", () => void this.catchUp());
    this.socket.addEventListener("message", ({ data }) => this.receive(JSON.parse(String(data))));
  }

  private get isLive(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private reconnect(): void {
    if (!document.hidden && !this.isLive) {
      this.socket?.close();
      this.connect();
    }
  }

  private queue(change: () => void | Promise<void>): Promise<void> {
    this.changes = this.changes.then(change, change);
    return this.changes;
  }

  private receive(event: unknown): void {
    if (!isLiveEvent(event)) {
      return;
    }
    if (event.conversationKey === this.key) {
      void this.queue(() => this.apply(event));
    }
    void this.refreshConversations();
  }

  private apply({ message, deletedMessageId = "" }: LiveEvent): void {
    if (message === undefined) {
      this.thread.remove(this.thread.findItem(deletedMessageId));
    } else if (message.updatedAt === null || this.thread.findItem(message.id)) {
      this.announce(this.thread.show([message]));
    }
  }

  private async catchUp(): Promise<void> {
    await this.queue(async () => {
      const result = await callApi<MessagePage>(`${this.conversationUrl}/messages`, "GET");
      if (result.ok) {
        this.announce(this.thread.showLatest(result.data));
      } else if (result.status === notFoundStatus) {
        window.location.reload();
      }
    });
    await this.refreshConversations();
  }

  private async refreshConversations(): Promise<void> {
    this.refreshCount += 1;
    const count = this.refreshCount;
    if (this.isEndVisible && !document.hidden) {
      await callApi(`${this.conversationUrl}/read`, "PUT");
    }
    const result = await callApi<{ conversations: Conversation[] }>(`${this.tripUrl}/conversations`, "GET");
    if (result.ok && count === this.refreshCount) {
      this.conversations.show(result.data.conversations);
    }
  }

  private handleEndVisibility(isVisible: boolean): void {
    this.isEndVisible = isVisible;
    if (isVisible) {
      void this.refreshConversations();
    }
  }

  private announce(added: Message[]): void {
    const last = added.filter(({ authorId }) => authorId !== this.userId).at(-1);
    if (last) {
      find(this.root, "[data-announcer]").replaceChildren(`${last.authorName ?? deletedAccountName} : ${last.content}`);
    }
  }

  private async loadOlder(): Promise<void> {
    const { olderButton, start } = this.thread;
    setBusy(olderButton, true);
    const result = await callApi<MessagePage>(`${this.conversationUrl}/messages?before=${encodeURIComponent(start)}`, "GET");
    setBusy(olderButton, false);
    if (result.ok) {
      this.thread.showOlder(result.data);
    } else {
      showFailure(result.message);
    }
  }

  private send(content: string): void {
    this.outbox.push({ content, item: this.thread.showPending(content) });
    if (this.outbox.length === 1) {
      void this.emptyOutbox();
    }
  }

  private async emptyOutbox(): Promise<void> {
    for (let next = this.outbox[0]; next !== undefined; next = this.outbox[0]) {
      const { content, item } = next;
      const result = await callApi<MessageResponse>(`${this.conversationUrl}/messages`, "POST", { content });
      if (!result.ok) {
        this.returnUnsent();
        this.composer?.showError(result.message);
        return;
      }
      await this.queue(() => {
        this.thread.remove(item);
        this.thread.show([result.data.message]);
      });
      this.outbox.shift();
    }
    this.refreshWithoutSocket();
  }

  private returnUnsent(): void {
    const unsent = this.outbox.splice(0);
    unsent.forEach(({ item }) => this.thread.remove(item));
    this.composer?.returnDrafts(unsent.map(({ content }) => content));
  }

  private refreshWithoutSocket(): void {
    if (!this.isLive) {
      void this.refreshConversations();
    }
  }

  private async saveMessage(id: string, content: string): Promise<void> {
    this.composer?.setBusy(true);
    const result = await callApi<MessageResponse>(`${this.tripUrl}/messages/${id}`, "PUT", { content });
    this.composer?.setBusy(false);
    if (!result.ok) {
      this.composer?.showError(result.message);
      return;
    }
    this.finishChange(id, () => this.thread.show([result.data.message]));
  }

  private async deleteMessage(id: string): Promise<void> {
    if (!(await askConfirmation(deleteQuestion))) {
      return;
    }
    const result = await callApi(`${this.tripUrl}/messages/${id}`, "DELETE");
    if (!result.ok) {
      showFailure(result.message);
      return;
    }
    this.finishChange(id, () => this.thread.remove(this.thread.findItem(id)));
  }

  private finishChange(id: string, change: () => void): void {
    this.composer?.stopEditing(id);
    void this.queue(change);
    this.refreshWithoutSocket();
  }
}

function readContent(item: HTMLElement): string {
  return find(item, "[data-content]").textContent ?? "";
}

function keepFocus(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest("button")) {
    event.preventDefault();
  }
}

function followKeyboard(view: HTMLElement): void {
  const { visualViewport } = window;
  const fit = () => {
    if (visualViewport && visualViewport.scale === 1) {
      view.style.setProperty("--screen-height", `${visualViewport.height}px`);
      view.style.setProperty("--screen-top", `${visualViewport.offsetTop}px`);
    }
  };
  visualViewport?.addEventListener("resize", fit);
  visualViewport?.addEventListener("scroll", fit);
}

function fitHeight(field: HTMLTextAreaElement): void {
  field.style.height = "auto";
  field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
}
