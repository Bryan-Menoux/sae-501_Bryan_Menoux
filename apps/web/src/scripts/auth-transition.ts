import { gsap } from "gsap";
import { mirrorOutline, notchedOutline, roundedPath, type NotchSizes } from "./auth-clip";

export type AuthMode = "login" | "register";

export const authTitles: Record<AuthMode, string> = {
  login: "Connexion · Etavia",
  register: "Créer un compte · Etavia",
};

const desktopQuery = "(min-width: 1024px)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

type FrameState = { start: number; end: number; notch: number; brand: number };

type NotchName = keyof NotchSizes;

const edgeNotchPositions = { edgeEnd: 0.2, edgeStart: 0.58 };
const travel = { duration: 0.65, ease: "power3.inOut" };

function isDesktop(): boolean {
  return window.matchMedia(desktopQuery).matches;
}

function frameShare(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--frame-share")) / 100;
}

function restingState(mode: AuthMode): FrameState {
  if (!isDesktop()) {
    return { start: 0, end: 1, notch: 1, brand: mode === "login" ? 1 : 0 };
  }
  const share = frameShare();
  return mode === "login" ? { start: 0, end: share, notch: 1, brand: 1 } : { start: 1 - share, end: 1, notch: 1, brand: 1 };
}

function readLength(element: HTMLElement, token: string): number {
  return parseFloat(getComputedStyle(element).getPropertyValue(token));
}

function modeFromPath(path: string): AuthMode {
  return path.startsWith("/register") ? "register" : "login";
}

class AuthFrame {
  private readonly root: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly surface: HTMLElement;
  private readonly photo: HTMLElement;
  private readonly media: HTMLElement;
  private readonly labels: Record<NotchName, HTMLElement>;
  private mode: AuthMode;
  readonly state: FrameState;

  constructor(root: HTMLElement, stage: HTMLElement, mode: AuthMode) {
    this.root = root;
    this.stage = stage;
    this.surface = this.find("[data-auth-surface]");
    this.photo = this.find("[data-auth-photo]");
    this.media = this.find("[data-auth-media]");
    this.labels = {
      topStart: this.find('[data-auth-notch="topStart"]'),
      edgeEnd: this.find('[data-auth-notch="edgeEnd"]'),
      edgeStart: this.find('[data-auth-notch="edgeStart"]'),
      bottomEnd: this.find('[data-auth-notch="bottomEnd"]'),
    };
    this.mode = mode;
    this.state = restingState(mode);
  }

  setMode(mode: AuthMode): void {
    this.mode = mode;
  }

  private get mirrored(): boolean {
    return this.mode === "register" && isDesktop();
  }

  render = (): void => {
    const { clientWidth: width, clientHeight: height } = this.stage;
    const left = this.state.start * width;
    const right = this.state.end * width;
    const inset = readLength(this.stage, "--frame-thickness");
    const box = { left: left + inset, top: inset, right: right - inset, bottom: height - inset };
    const outline = notchedOutline(box, this.measureNotches(height, inset));
    const points = this.mirrored ? mirrorOutline(outline, box) : outline;

    this.surface.style.clipPath = `inset(0 ${width - right}px 0 ${left}px)`;
    this.photo.style.clipPath = roundedPath(points, readLength(this.stage, "--frame-radius"));
    this.media.style.left = `${left}px`;
    this.media.style.width = `${right - left}px`;
    this.placeLabels(left, right, height);
  };

  private measureNotches(height: number, inset: number): NotchSizes {
    const size = (name: NotchName, verticalInset: number, opening = this.state.notch) => {
      const label = this.labels[name];
      const visible = label.offsetParent !== null;
      return {
        width: visible ? Math.max(0, label.offsetWidth - inset) * opening : 0,
        height: visible ? Math.max(0, label.offsetHeight - verticalInset) * opening : 0,
      };
    };
    return {
      topStart: size("topStart", inset, this.state.brand),
      bottomEnd: size("bottomEnd", inset),
      edgeEnd: { ...size("edgeEnd", 0), top: height * edgeNotchPositions.edgeEnd },
      edgeStart: { ...size("edgeStart", 0), top: height * edgeNotchPositions.edgeStart },
    };
  }

  private placeLabels(left: number, right: number, height: number): void {
    const place = (name: NotchName, atStart: boolean, y: (label: HTMLElement) => number, opening = this.state.notch) => {
      const label = this.labels[name];
      const onLeft = atStart !== this.mirrored;
      gsap.set(label, {
        x: onLeft ? left : right - label.offsetWidth,
        y: y(label),
        autoAlpha: gsap.utils.clamp(0, 1, opening * 2 - 1),
      });
    };
    place("topStart", true, () => 0, isDesktop() ? this.state.brand : 1);
    place("bottomEnd", false, (label) => height - label.offsetHeight);
    place("edgeEnd", false, () => height * edgeNotchPositions.edgeEnd);
    place("edgeStart", true, () => height * edgeNotchPositions.edgeStart);
  }

  private find(selector: string): HTMLElement {
    const element = this.root.querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`Missing auth element: ${selector}`);
    }
    return element;
  }
}

class AuthScreen {
  private readonly root: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly frame: AuthFrame;
  private mode: AuthMode;
  private timeline: gsap.core.Timeline | undefined;
  private slide: gsap.core.Tween | undefined;

  constructor(root: HTMLElement, stage: HTMLElement) {
    this.root = root;
    this.stage = stage;
    this.mode = modeFromPath(window.location.pathname);
    this.frame = new AuthFrame(root, stage, this.mode);
    new ResizeObserver(() => this.onResize()).observe(stage);
    this.frame.render();
    this.bindNavigation();
  }

  private bindNavigation(): void {
    this.root.addEventListener("click", (event) => this.onClick(event));
    window.addEventListener("popstate", () => this.switchTo(modeFromPath(window.location.pathname)));
  }

  private onClick(event: MouseEvent): void {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("[data-auth-switch]") : null;
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    const mode = modeFromPath(link.pathname);
    window.history.pushState(null, "", link.href);
    this.switchTo(mode);
  }

  private switchTo(mode: AuthMode): void {
    if (mode === this.mode) {
      return;
    }
    this.mode = mode;
    document.title = authTitles[mode];
    this.timeline?.kill();
    if (window.matchMedia(reducedMotionQuery).matches) {
      this.settle();
      return;
    }
    this.timeline = this.buildTimeline(mode);
  }

  private buildTimeline(mode: AuthMode): gsap.core.Timeline {
    const { state, render } = this.frame;
    const cover = isDesktop() ? { start: 0, end: 1, notch: 0, brand: 0 } : { notch: 0 };
    return gsap
      .timeline({ onUpdate: render })
      .to(state, { ...cover, ...travel })
      .call(() => this.switchContent())
      .to(state, { ...restingState(mode), ...travel, onComplete: () => this.focusTitle() });
  }

  private switchContent(): void {
    const from = {
      top: this.stage.offsetTop + Number(gsap.getProperty(this.stage, "y")),
      height: this.stage.offsetHeight,
    };
    this.releaseStage();
    this.showMode();
    if (!isDesktop()) {
      this.slideStage(from);
      this.revealPanel();
    }
  }

  private releaseStage(): void {
    this.slide?.kill();
    gsap.set(this.stage, { clearProps: "flex,height,minHeight,transform" });
  }

  private slideStage(position: { top: number; height: number }): void {
    const target = { top: this.stage.offsetTop, height: this.stage.offsetHeight };
    const place = () => {
      Object.assign(this.stage.style, { flex: "none", minHeight: "0", height: `${position.height}px` });
      gsap.set(this.stage, { y: position.top - this.stage.offsetTop });
      this.frame.render();
    };
    place();
    this.slide = gsap.to(position, { ...target, ...travel, onUpdate: place, onComplete: () => this.releaseStage() });
  }

  private revealPanel(): void {
    const incoming = this.root.querySelector<HTMLElement>(`[data-auth-panel="${this.mode}"]`);
    if (incoming) {
      gsap.killTweensOf(incoming);
      gsap.fromTo(incoming, { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.2, ease: "power2.out" });
    }
  }

  private settle(): void {
    Object.assign(this.frame.state, restingState(this.mode));
    this.showMode();
    this.focusTitle();
  }

  private showMode(): void {
    this.root.dataset.mode = this.mode;
    this.frame.setMode(this.mode);
    this.root.querySelectorAll<HTMLElement>("[data-auth-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.authPanel !== this.mode;
    });
    this.frame.render();
  }

  private focusTitle(): void {
    this.root.querySelector<HTMLElement>("[data-auth-panel]:not([hidden]) h1")?.focus({ preventScroll: true });
  }

  private onResize(): void {
    if (!this.timeline?.isActive()) {
      Object.assign(this.frame.state, restingState(this.mode));
    }
    this.frame.render();
  }
}

export function initAuthScreen(): void {
  const root = document.querySelector<HTMLElement>("[data-auth-screen]");
  const stage = root?.querySelector<HTMLElement>("[data-auth-stage]");
  if (root && stage) {
    new AuthScreen(root, stage);
  }
}

type Variant = "desktop" | "mobile";

const hiddenClass = "opacity-0";
const videoType = "video/webm";

class AuthVideo {
  private readonly video: HTMLVideoElement;
  private readonly desktop = window.matchMedia(desktopQuery);
  private readonly reducedMotion = window.matchMedia(reducedMotionQuery);

  constructor(video: HTMLVideoElement) {
    this.video = video;
  }

  start(): void {
    this.video.muted = true;
    this.video.addEventListener("playing", () => this.video.classList.remove(hiddenClass));
    this.desktop.addEventListener("change", () => this.sync());
    this.reducedMotion.addEventListener("change", () => this.sync());
    this.sync();
  }

  private sync(): void {
    this.unload();
    if (!this.reducedMotion.matches) {
      this.load(this.desktop.matches ? "desktop" : "mobile");
    }
  }

  private load(variant: Variant): void {
    this.video.append(this.createSource(variant));
    this.video.load();
    this.video.play().catch(() => undefined);
  }

  private unload(): void {
    this.video.pause();
    this.video.classList.add(hiddenClass);
    this.video.replaceChildren();
    this.video.load();
  }

  private createSource(variant: Variant): HTMLSourceElement {
    const source = document.createElement("source");
    source.src = this.video.getAttribute(`data-${variant}-webm`) ?? "";
    source.type = videoType;
    return source;
  }
}

export function initAuthVideo(): void {
  const video = document.querySelector<HTMLVideoElement>("[data-auth-video]");
  if (video) {
    new AuthVideo(video).start();
  }
}
