import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const digitCharClass = "digit-char";
const photoRatio = 2688 / 1512;

function alignDigitPhoto(digits: HTMLElement): void {
  const box = digits.getBoundingClientRect();
  const photoHeight = box.width / photoRatio;
  digits.querySelectorAll<HTMLElement>(`.${digitCharClass}`).forEach((char) => {
    const rect = char.getBoundingClientRect();
    char.style.setProperty("--photo-size", `${box.width}px`);
    char.style.setProperty("--photo-x", `${box.left - rect.left}px`);
    char.style.setProperty("--photo-y", `${(box.height - photoHeight) / 2 - (rect.top - box.top)}px`);
  });
}

export function initNotFoundAnimation(): void {
  if (window.matchMedia(reducedMotionQuery).matches) {
    return;
  }

  const digits = document.querySelector<HTMLElement>("[data-not-found-digits]");
  const title = document.querySelector<HTMLElement>("[data-not-found-title]");

  if (digits) {
    const digitSplit = SplitText.create(digits, { type: "chars", mask: "chars", charsClass: digitCharClass });
    alignDigitPhoto(digits);
    window.addEventListener("resize", () => alignDigitPhoto(digits));
    gsap.from(digitSplit.chars, { yPercent: 110, duration: 0.9, stagger: 0.1, ease: "power3.out", clearProps: "transform" });
  }

  if (title) {
    const titleSplit = SplitText.create(title, { type: "words", mask: "words" });
    gsap.from(titleSplit.words, { yPercent: 110, duration: 0.9, stagger: 0.12, ease: "power3.out", delay: 0.3 });
  }
}
