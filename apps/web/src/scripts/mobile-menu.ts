import { gsap } from "gsap";

const desktopQuery = "(min-width: 1024px)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const openLabel = "Ouvrir le menu";
const closeLabel = "Fermer le menu";
const lineOffset = 10;

export class MobileMenu {
  private readonly toggle: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly timeline: gsap.core.Timeline;
  private isOpen = false;

  constructor(toggle: HTMLButtonElement, panel: HTMLElement, timeline: gsap.core.Timeline) {
    this.toggle = toggle;
    this.panel = panel;
    this.timeline = timeline;
  }

  bindEvents(): void {
    this.toggle.addEventListener("click", () => this.setOpen(!this.isOpen));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.setOpen(false);
      }
    });
    window.matchMedia(desktopQuery).addEventListener("change", (event) => {
      if (event.matches) {
        this.setOpen(false);
      }
    });
  }

  private setOpen(open: boolean): void {
    if (open === this.isOpen) {
      return;
    }
    this.isOpen = open;
    this.toggle.setAttribute("aria-expanded", String(open));
    this.toggle.setAttribute("aria-label", open ? closeLabel : openLabel);
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      this.timeline.play();
    } else {
      this.timeline.reverse();
    }
  }
}

function buildTimeline(toggle: HTMLButtonElement, panel: HTMLElement): gsap.core.Timeline {
  const reduceMotion = window.matchMedia(reducedMotionQuery).matches;
  const duration = (seconds: number): number => (reduceMotion ? 0 : seconds);
  const items = panel.querySelectorAll<HTMLElement>("[data-menu-item]");
  const [top, middle, bottom] = toggle.querySelectorAll<HTMLElement>("[data-menu-line]");

  gsap.set(panel, { autoAlpha: 0, clipPath: "circle(0% at 100% 0%)" });

  const timeline = gsap.timeline({ paused: true });
  timeline
    .to(panel, { autoAlpha: 1, clipPath: "circle(150% at 100% 0%)", duration: duration(0.45), ease: "power2.inOut" }, 0)
    .fromTo(items, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: duration(0.35), stagger: reduceMotion ? 0 : 0.05, ease: "power2.inOut" }, duration(0.15))
    .to(middle, { autoAlpha: 0, scaleX: 0, duration: duration(0.12), ease: "power2.in" }, 0)
    .to(top, { y: lineOffset, duration: duration(0.2), ease: "power2.in" }, 0.1)
    .to(bottom, { y: -lineOffset, duration: duration(0.2), ease: "power2.in" }, 0.1)
    .to(top, { rotate: 45, duration: duration(0.35), ease: "back.out(1.6)" }, 0.3)
    .to(bottom, { rotate: -45, duration: duration(0.35), ease: "back.out(1.6)" }, 0.3);
  return timeline;
}

export function initMobileMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const panel = document.querySelector<HTMLElement>("[data-menu-panel]");
  if (!toggle || !panel) {
    return;
  }
  const menu = new MobileMenu(toggle, panel, buildTimeline(toggle, panel));
  menu.bindEvents();
}
