import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion, queryAll } from "./dom";

gsap.registerPlugin(ScrollTrigger);

const EASE = "power3.out";
const CLEAR_PROPS = "transform,opacity";
const BOUNCE_EASE = "back.out(1.7)";

type Tokens = {
  duration: number;
  distance: number;
  stagger: number;
  scale: number;
  split: boolean;
  start: number;
};

type BuildTimeline = (timeline: gsap.core.Timeline) => void;

const formatNumber = (value: number) => Math.round(value).toLocaleString("fr-FR");

function readTokens(element: Element): Tokens {
  const styles = getComputedStyle(element);
  const read = (name: string, fallback: number) => {
    const value = parseFloat(styles.getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };

  return {
    duration: read("--reveal-duration", 0.35),
    distance: read("--reveal-distance", 8),
    stagger: read("--reveal-stagger", 0.05),
    scale: read("--reveal-scale", 1),
    split: read("--reveal-split", 0) === 1,
    start: read("--reveal-start", 90),
  };
}

export function splitWords(element: HTMLElement): HTMLElement[] {
  const words = (element.textContent ?? "").trim().split(/\s+/);
  element.textContent = "";

  return words.map((word, index) => {
    const span = document.createElement("span");
    span.className = "inline-block";
    span.textContent = word;
    element.append(span);
    if (index < words.length - 1) element.append(" ");
    return span;
  });
}

export class Reveal {
  private readonly scope: ParentNode;
  private readonly timelines: gsap.core.Timeline[] = [];

  constructor(scope: ParentNode = document) {
    this.scope = scope;

    if (prefersReducedMotion()) {
      this.showFinalCounts();
      return;
    }

    queryAll("[data-reveal]", scope).forEach((element) => this.revealElement(element));
    queryAll("[data-reveal-group]", scope).forEach((group) => this.revealGroup(group));
  }

  replay(): void {
    this.timelines.forEach((timeline) => timeline.restart());
  }

  private showFinalCounts(): void {
    queryAll('[data-reveal="count"]', this.scope).forEach((element) => {
      element.textContent = formatNumber(Number(element.dataset.countTo ?? 0));
    });
  }

  private revealElement(element: HTMLElement): void {
    const tokens = readTokens(element);

    switch (element.dataset.reveal) {
      case "fade":
        return this.revealFade(element, tokens);
      case "words":
        return tokens.split ? this.revealWords(element, tokens) : this.revealUp(element, tokens);
      case "pop":
        return tokens.scale < 1 ? this.revealPop(element, tokens) : this.revealUp(element, tokens);
      case "count":
        return this.revealCount(element, tokens);
      default:
        return this.revealUp(element, tokens);
    }
  }

  private revealFade(element: HTMLElement, tokens: Tokens): void {
    this.addTimeline(element, tokens, (timeline) => {
      timeline.from(element, { opacity: 0, clearProps: CLEAR_PROPS });
    });
  }

  private revealUp(element: HTMLElement, tokens: Tokens): void {
    this.addTimeline(element, tokens, (timeline) => {
      timeline.from(element, { opacity: 0, y: tokens.distance, clearProps: CLEAR_PROPS });
    });
  }

  private revealPop(element: HTMLElement, tokens: Tokens): void {
    this.addTimeline(element, tokens, (timeline) => {
      timeline.from(element, { opacity: 0, scale: tokens.scale, ease: BOUNCE_EASE, clearProps: CLEAR_PROPS });
    });
  }

  private revealWords(element: HTMLElement, tokens: Tokens): void {
    const words = splitWords(element);

    this.addTimeline(element, tokens, (timeline) => {
      timeline.from(words, {
        opacity: 0,
        y: tokens.distance * 0.6,
        stagger: tokens.stagger * 0.6,
        clearProps: CLEAR_PROPS,
      });
    });
  }

  private revealCount(element: HTMLElement, tokens: Tokens): void {
    const target = Number(element.dataset.countTo ?? 0);
    const state = { value: 0 };
    element.textContent = "0";

    this.addTimeline(element, tokens, (timeline) => {
      timeline.to(state, {
        value: target,
        duration: Math.max(tokens.duration * 2, 0.6),
        ease: "power2.out",
        onUpdate: () => {
          element.textContent = formatNumber(state.value);
        },
      });
    });
  }

  private revealGroup(group: HTMLElement): void {
    const items = queryAll("[data-reveal-item]", group);
    if (!items.length) return;

    const tokens = readTokens(group);
    this.addTimeline(group, tokens, (timeline) => {
      timeline.from(items, {
        opacity: 0,
        y: tokens.distance,
        scale: tokens.scale,
        stagger: tokens.stagger,
        clearProps: CLEAR_PROPS,
      });
    });
  }

  private addTimeline(trigger: Element, tokens: Tokens, build: BuildTimeline): void {
    const timeline = gsap.timeline({
      paused: true,
      defaults: { ease: EASE, duration: tokens.duration },
      // clamp() garde le déclencheur atteignable même pour un bloc situé en bas de page.
      scrollTrigger: { trigger, start: `clamp(top ${tokens.start}%)`, once: true },
    });

    build(timeline);
    this.timelines.push(timeline);
  }
}
