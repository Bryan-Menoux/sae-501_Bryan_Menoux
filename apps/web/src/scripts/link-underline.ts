import { gsap } from "gsap";

const underlineDuration = 0.45;
const underlineEase = "power3.out";

export function initLinkUnderlines(): void {
  const styles = getComputedStyle(document.documentElement);
  const restColor = styles.getPropertyValue("--altitudes-nuit").trim();
  const activeColor = styles.getPropertyValue("--altitudes-lichen").trim();
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = prefersReducedMotion ? 0 : underlineDuration;

  document.querySelectorAll<HTMLElement>("[data-link-underline]").forEach((link) => {
    bindUnderline(link, restColor, activeColor, duration);
  });
}

function bindUnderline(link: HTMLElement, restColor: string, activeColor: string, duration: number): void {
  const tweenTo = (color: string) => {
    gsap.to(link, { textDecorationColor: color, duration, ease: underlineEase, overwrite: "auto" });
  };

  gsap.set(link, { textDecorationColor: restColor });
  link.addEventListener("pointerenter", () => tweenTo(activeColor));
  link.addEventListener("pointerleave", () => tweenTo(restColor));
  link.addEventListener("focus", () => tweenTo(activeColor));
  link.addEventListener("blur", () => tweenTo(restColor));
}
