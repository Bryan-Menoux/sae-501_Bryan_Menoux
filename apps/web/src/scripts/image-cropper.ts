export type ImageName = "avatar" | "banner";

type Point = { x: number; y: number };
type Size = { width: number; height: number };

const outputSizes: Record<ImageName, Size> = {
  avatar: { width: 512, height: 512 },
  banner: { width: 1600, height: 600 },
};
const outputType = "image/webp";
const outputQuality = 0.92;
const savedValue = "save";
const minZoom = 1;
const maxZoom = 5;
const wheelSpeed = 0.002;
const keyboardStep = 16;
const arrowMoves: Record<string, Point> = {
  ArrowLeft: { x: -keyboardStep, y: 0 },
  ArrowRight: { x: keyboardStep, y: 0 },
  ArrowUp: { x: 0, y: -keyboardStep },
  ArrowDown: { x: 0, y: keyboardStep },
};

export class ImageCropper {
  private readonly pointers = new Map<number, Point>();
  private output = outputSizes.avatar;
  private center: Point = { x: 0, y: 0 };
  private zoom = minZoom;

  constructor(
    private readonly dialog: HTMLDialogElement,
    private readonly stage: HTMLElement,
    private readonly frame: HTMLElement,
    private readonly image: HTMLImageElement,
    private readonly slider: HTMLInputElement,
    private readonly bannerHint: HTMLElement,
  ) {
    slider.min = String(minZoom);
    slider.max = String(maxZoom);
    slider.addEventListener("input", () => this.zoomTo(Number(slider.value)));
    stage.addEventListener("wheel", (event) => this.zoomWithWheel(event), { passive: false });
    stage.addEventListener("keydown", (event) => this.moveWithKeyboard(event));
    stage.addEventListener("pointerdown", (event) => this.addPointer(event));
    stage.addEventListener("pointermove", (event) => this.followPointers(event));
    stage.addEventListener("pointerup", (event) => this.pointers.delete(event.pointerId));
    stage.addEventListener("pointercancel", (event) => this.pointers.delete(event.pointerId));
    new ResizeObserver(() => this.render()).observe(stage);
  }

  async crop(file: File, name: ImageName): Promise<Blob | null> {
    const url = URL.createObjectURL(file);
    try {
      this.image.src = url;
      await this.image.decode();
      this.open(name);
      await new Promise((resolve) => this.dialog.addEventListener("close", resolve, { once: true }));
      return this.dialog.returnValue === savedValue ? await this.draw() : null;
    } finally {
      this.image.removeAttribute("src");
      URL.revokeObjectURL(url);
    }
  }

  private open(name: ImageName): void {
    this.output = outputSizes[name];
    this.frame.dataset.shape = name;
    this.bannerHint.hidden = name !== "banner";
    this.pointers.clear();
    this.center = { x: this.image.naturalWidth / 2, y: this.image.naturalHeight / 2 };
    this.dialog.returnValue = "";
    this.dialog.showModal();
    this.zoomTo(minZoom);
  }

  private get visibleSize(): Size {
    const ratio = this.output.width / this.output.height;
    const width = Math.min(this.image.naturalWidth, this.image.naturalHeight * ratio) / this.zoom;
    return { width, height: width / ratio };
  }

  private get scale(): number {
    return this.frame.clientWidth / this.visibleSize.width;
  }

  private zoomTo(zoom: number, anchor: Point = { x: 0, y: 0 }): void {
    const scaleBefore = this.scale;
    this.zoom = clamp(zoom, minZoom, maxZoom);
    this.slider.value = String(this.zoom);
    const shift = 1 / scaleBefore - 1 / this.scale;
    this.moveCenter(anchor.x * shift, anchor.y * shift);
  }

  private moveCenter(x: number, y: number): void {
    const { width, height } = this.visibleSize;
    this.center = {
      x: clamp(this.center.x + x, width / 2, this.image.naturalWidth - width / 2),
      y: clamp(this.center.y + y, height / 2, this.image.naturalHeight - height / 2),
    };
    this.render();
  }

  private render(): void {
    const { scale } = this;
    this.image.style.transform = `translate(${-this.center.x * scale}px, ${-this.center.y * scale}px) scale(${scale})`;
  }

  private zoomWithWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoomTo(this.zoom * Math.exp(-event.deltaY * wheelSpeed), this.fromStageCenter(event));
  }

  private moveWithKeyboard(event: KeyboardEvent): void {
    const move = arrowMoves[event.key];
    if (move) {
      event.preventDefault();
      this.moveCenter(move.x / this.scale, move.y / this.scale);
    }
  }

  private addPointer(event: PointerEvent): void {
    this.stage.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, this.fromStageCenter(event));
  }

  private followPointers(event: PointerEvent): void {
    if (!this.pointers.has(event.pointerId)) {
      return;
    }
    const before = describeGesture([...this.pointers.values()]);
    this.pointers.set(event.pointerId, this.fromStageCenter(event));
    const after = describeGesture([...this.pointers.values()]);
    this.moveCenter((before.middle.x - after.middle.x) / this.scale, (before.middle.y - after.middle.y) / this.scale);
    if (before.spread > 0) {
      this.zoomTo(this.zoom * (after.spread / before.spread), after.middle);
    }
  }

  private fromStageCenter({ clientX, clientY }: MouseEvent): Point {
    const { left, top, width, height } = this.stage.getBoundingClientRect();
    return { x: clientX - left - width / 2, y: clientY - top - height / 2 };
  }

  private draw(): Promise<Blob> {
    const { width, height } = this.visibleSize;
    const canvas = document.createElement("canvas");
    canvas.width = this.output.width;
    canvas.height = this.output.height;
    const context = canvas.getContext("2d");
    if (!context) {
      return Promise.reject(new Error("Canvas indisponible"));
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(this.image, this.center.x - width / 2, this.center.y - height / 2, width, height, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Image non créée"))), outputType, outputQuality);
    });
  }
}

export function findImageCropper(): ImageCropper | null {
  const dialog = document.querySelector<HTMLDialogElement>("#image-crop");
  const stage = dialog?.querySelector<HTMLElement>("[data-crop-stage]");
  const frame = dialog?.querySelector<HTMLElement>("[data-crop-frame]");
  const image = dialog?.querySelector<HTMLImageElement>("[data-crop-image]");
  const slider = dialog?.querySelector<HTMLInputElement>("[data-crop-zoom]");
  const bannerHint = dialog?.querySelector<HTMLElement>("[data-crop-banner-hint]");
  if (!dialog || !stage || !frame || !image || !slider || !bannerHint) {
    return null;
  }
  return new ImageCropper(dialog, stage, frame, image, slider, bannerHint);
}

function describeGesture(points: Point[]): { middle: Point; spread: number } {
  const [first = { x: 0, y: 0 }, second = first] = points;
  return {
    middle: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    spread: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
