import { formatDayName, formatShortMoment, formatTime } from "../lib/format";
import { deletedAccountName, describeLastMessage, describePlacement, type Conversation, type Message, type MessagePage } from "../lib/messages";
import { apiBaseUrl } from "./api-client";
import { callApi, setBusy, showError } from "./api-forms";

const reconnectDelayMs = 10 * 1000;
const notFoundStatus = 404;
const mouseQuery = "(pointer: fine)";
const deleteQuestion = "Supprimer ce message ?";

type LiveEvent = { conversationKey: string; message?: Message; deletedMessageId?: string };
type MessageResponse = { message: Message };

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

class Chat {
  private readonly key: string;
  private readonly tripUrl: string;
  private readonly conversationUrl: string;
  private readonly userId: string;
  private readonly thread: MessageThread;
  private readonly conversations: ConversationList;
  private readonly editor: HTMLFormElement;
  private readonly outbox: { content: string; item: HTMLElement }[] = [];
  private socket: WebSocket | undefined;
  private changes: Promise<void> = Promise.resolve();
  private refreshCount = 0;
  private isEndVisible = false;
  private editedId = "";

  constructor(private readonly root: HTMLElement) {
    const { conversationKey = "", tripUrl = "", user = "" } = root.dataset;
    this.key = conversationKey;
    this.tripUrl = tripUrl;
    this.conversationUrl = `${tripUrl}/conversations/${conversationKey}`;
    this.userId = user;
    this.thread = new MessageThread(root, user);
    this.conversations = new ConversationList(root, tripUrl, user);
    this.editor = find<HTMLFormElement>(document, "[data-edit-message]");
  }

  start(): void {
    this.bindComposer();
    this.bindEditor();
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
      window.alert(result.message);
    }
  }

  private bindComposer(): void {
    const composer = this.root.querySelector<HTMLFormElement>("[data-composer]");
    if (!composer) {
      return;
    }
    const field = find<HTMLTextAreaElement>(composer, "textarea");
    find(composer, '[type="submit"]').addEventListener("mousedown", (event) => event.preventDefault());
    field.addEventListener("input", () => fitHeight(field));
    field.addEventListener("keydown", (event) => {
      const isSending = event.key === "Enter" && !event.shiftKey && !event.isComposing;
      if (isSending && window.matchMedia(mouseQuery).matches) {
        event.preventDefault();
        composer.requestSubmit();
      }
    });
    composer.addEventListener("submit", (event) => {
      event.preventDefault();
      this.send(composer, field);
    });
  }

  private send(composer: HTMLFormElement, field: HTMLTextAreaElement): void {
    const content = field.value.trim();
    if (content === "") {
      return;
    }
    showError(composer, undefined);
    writeDraft(field, "");
    this.outbox.push({ content, item: this.thread.showPending(content) });
    if (this.outbox.length === 1) {
      void this.emptyOutbox(composer, field);
    }
  }

  private async emptyOutbox(composer: HTMLFormElement, field: HTMLTextAreaElement): Promise<void> {
    for (let next = this.outbox[0]; next !== undefined; next = this.outbox[0]) {
      const { content, item } = next;
      const result = await callApi<MessageResponse>(`${this.conversationUrl}/messages`, "POST", { content });
      if (!result.ok) {
        this.returnDrafts(field);
        showError(composer, result.message);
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

  private returnDrafts(field: HTMLTextAreaElement): void {
    const unsent = this.outbox.splice(0);
    unsent.forEach(({ item }) => this.thread.remove(item));
    writeDraft(field, [...unsent.map(({ content }) => content), field.value].filter((text) => text !== "").join("\n"));
  }

  private refreshWithoutSocket(): void {
    if (!this.isLive) {
      void this.refreshConversations();
    }
  }

  private bindEditor(): void {
    this.root.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-open-dialog]") : null;
      const item = button?.closest<HTMLElement>("[data-message]");
      if (item) {
        this.edit(item);
      }
    });
    this.editor.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.saveEdited();
    });
    find(this.editor, "[data-delete-message]").addEventListener("click", () => void this.deleteEdited());
  }

  private edit(item: HTMLElement): void {
    this.editedId = item.dataset.message ?? "";
    find<HTMLTextAreaElement>(this.editor, "textarea").value = find(item, "[data-content]").textContent ?? "";
    showError(this.editor, undefined);
  }

  private async saveEdited(): Promise<void> {
    const button = find<HTMLButtonElement>(this.editor, '[type="submit"]');
    const { value: content } = find<HTMLTextAreaElement>(this.editor, "textarea");
    setBusy(button, true);
    const result = await callApi<MessageResponse>(`${this.tripUrl}/messages/${this.editedId}`, "PUT", { content });
    setBusy(button, false);
    if (!result.ok) {
      showError(this.editor, result.message);
      return;
    }
    this.closeEditor(() => this.thread.show([result.data.message]));
  }

  private async deleteEdited(): Promise<void> {
    if (!window.confirm(deleteQuestion)) {
      return;
    }
    const id = this.editedId;
    const result = await callApi(`${this.tripUrl}/messages/${id}`, "DELETE");
    if (!result.ok) {
      showError(this.editor, result.message);
      return;
    }
    this.closeEditor(() => this.thread.remove(this.thread.findItem(id)));
  }

  private closeEditor(change: () => void): void {
    this.editor.closest("dialog")?.close();
    void this.queue(change);
    this.refreshWithoutSocket();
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

function writeDraft(field: HTMLTextAreaElement, text: string): void {
  field.value = text;
  fitHeight(field);
}

function fitHeight(field: HTMLTextAreaElement): void {
  field.style.height = "auto";
  field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
}
