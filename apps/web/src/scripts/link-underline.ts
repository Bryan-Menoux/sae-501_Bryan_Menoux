import { gsap } from "gsap";
import { prefersReducedMotion, queryAll } from "./dom";

const underlineDuration = 0.45;
const underlineEase = "power3.out";

class LinkUnderline {
  private readonly link: HTMLElement;
  private readonly restColor: string;
  private readonly activeColor: string;
  private readonly instant: boolean;

  constructor(link: HTMLElement, restColor: string, activeColor: string, instant: boolean) {
    this.link = link;
    this.restColor = restColor;
    this.activeColor = activeColor;
    this.instant = instant;
  }

  bind(): void {
    gsap.set(this.link, { textDecorationColor: this.restColor });

    this.link.addEventListener("pointerenter", () => this.tweenTo(this.activeColor));
    this.link.addEventListener("pointerleave", () => this.tweenTo(this.restColor));
    this.link.addEventListener("focus", () => this.tweenTo(this.activeColor));
    this.link.addEventListener("blur", () => this.tweenTo(this.restColor));
  }

  private tweenTo(color: string): void {
    gsap.to(this.link, {
      textDecorationColor: color,
      duration: this.instant ? 0 : underlineDuration,
      ease: underlineEase,
      overwrite: "auto",
    });
  }
}

export function initLinkUnderlines(): void {
  const styles = getComputedStyle(document.documentElement);
  const restColor = styles.getPropertyValue("--altitudes-nuit").trim();
  const activeColor = styles.getPropertyValue("--altitudes-lichen").trim();
  const instant = prefersReducedMotion();

  queryAll("[data-link-underline]").forEach((link) => {
    new LinkUnderline(link, restColor, activeColor, instant).bind();
  });
}
