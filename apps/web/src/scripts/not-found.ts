import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const digitCharClass = "digit-char";

type Reveal = { progress: number };

type Glyph = {
  element: HTMLElement;
  char: string;
  reveal: Reveal;
  x: number;
  width: number;
  baseline: number;
};

function sizeCanvas(canvas: HTMLCanvasElement, width: number, height: number, dpr: number): void {
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
}

class DigitVideoMask {
  private readonly digits: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly video: HTMLVideoElement;
  private readonly buffer = document.createElement("canvas");
  private readonly glyphs: Glyph[];
  private width = 0;
  private height = 0;
  private font = "";

  constructor(digits: HTMLElement, canvas: HTMLCanvasElement, video: HTMLVideoElement, chars: HTMLElement[]) {
    this.digits = digits;
    this.canvas = canvas;
    this.video = video;
    this.glyphs = chars.map((element) => ({
      element,
      char: element.textContent ?? "",
      reveal: { progress: 0 },
      x: 0,
      width: 0,
      baseline: 0,
    }));
  }

  revealTargets(): Reveal[] {
    return this.glyphs.map((glyph) => glyph.reveal);
  }

  showAll(): void {
    this.glyphs.forEach((glyph) => {
      glyph.reveal.progress = 1;
    });
  }

  measure(): void {
    const box = this.digits.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const style = getComputedStyle(this.digits);
    this.width = box.width;
    this.height = box.height;
    this.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    sizeCanvas(this.canvas, this.width, this.height, dpr);
    sizeCanvas(this.buffer, this.width, this.height, dpr);
    const baseline = this.measureBaseline();
    this.glyphs.forEach((glyph) => {
      const rect = glyph.element.getBoundingClientRect();
      glyph.x = rect.left - box.left;
      glyph.width = rect.width;
      glyph.baseline = baseline;
    });
  }

  renderWhenReady(): void {
    if (this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      this.render();
      return;
    }
    this.video.addEventListener("loadeddata", () => this.render(), { once: true });
  }

  startLoop(): void {
    const frame = (): void => {
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  private measureBaseline(): number {
    const context = this.canvas.getContext("2d");
    if (!context) {
      return 0;
    }
    context.font = this.font;
    const metrics = context.measureText("4");
    const contentHeight = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
    return (this.height - contentHeight) / 2 + metrics.fontBoundingBoxAscent;
  }

  private render(): void {
    const context = this.canvas.getContext("2d");
    const bufferContext = this.buffer.getContext("2d");
    if (!context || !bufferContext) {
      return;
    }
    bufferContext.clearRect(0, 0, this.width, this.height);
    this.drawGlyphs(bufferContext);
    bufferContext.globalCompositeOperation = "source-in";
    this.drawVideo(bufferContext);
    bufferContext.globalCompositeOperation = "source-over";
    context.clearRect(0, 0, this.width, this.height);
    context.drawImage(this.buffer, 0, 0, this.width, this.height);
  }

  private drawGlyphs(context: CanvasRenderingContext2D): void {
    context.font = this.font;
    context.textBaseline = "alphabetic";
    context.fillStyle = "#000";
    this.glyphs.forEach((glyph) => {
      context.save();
      context.beginPath();
      context.rect(glyph.x, 0, glyph.width, this.height);
      context.clip();
      context.fillText(glyph.char, glyph.x, glyph.baseline + (1 - glyph.reveal.progress) * this.height);
      context.restore();
    });
  }

  private drawVideo(context: CanvasRenderingContext2D): void {
    if (this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || this.video.videoWidth === 0) {
      return;
    }
    const videoHeight = (this.width * this.video.videoHeight) / this.video.videoWidth;
    context.drawImage(this.video, 0, (this.height - videoHeight) / 2, this.width, videoHeight);
  }
}

function initDigitVideo(digits: HTMLElement, canvas: HTMLCanvasElement, video: HTMLVideoElement, reduced: boolean): void {
  SplitText.create(digits, { type: "chars", charsClass: digitCharClass });
  const chars = Array.from(digits.querySelectorAll<HTMLElement>(`.${digitCharClass}`));
  const mask = new DigitVideoMask(digits, canvas, video, chars);

  void document.fonts.ready.then(() => {
    mask.measure();
    window.addEventListener("resize", () => mask.measure());

    if (reduced) {
      mask.showAll();
      mask.renderWhenReady();
      return;
    }

    video.play().catch(() => undefined);
    gsap.fromTo(mask.revealTargets(), { progress: 0 }, { progress: 1, duration: 0.9, stagger: 0.1, ease: "power3.out" });
    mask.startLoop();
  });
}

function initTitle(title: HTMLElement): void {
  const titleSplit = SplitText.create(title, { type: "words", mask: "words" });
  gsap.from(titleSplit.words, { yPercent: 110, duration: 0.9, stagger: 0.12, ease: "power3.out", delay: 0.3 });
}

export function initNotFoundAnimation(): void {
  const reduced = window.matchMedia(reducedMotionQuery).matches;
  const digits = document.querySelector<HTMLElement>("[data-not-found-digits]");
  const canvas = document.querySelector<HTMLCanvasElement>("[data-not-found-canvas]");
  const video = document.querySelector<HTMLVideoElement>("[data-not-found-video]");
  const title = document.querySelector<HTMLElement>("[data-not-found-title]");

  if (digits && canvas && video) {
    initDigitVideo(digits, canvas, video, reduced);
  }

  if (title && !reduced) {
    initTitle(title);
  }
}
