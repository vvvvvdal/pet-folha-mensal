const LANDED_MS = 1200;

/** Callback ref: marks each `[data-reveal]` (enters) and `[data-play]` (acts out a scene) inside the page with
    `data-in` the first time it shows on screen. A scene can name the part that has to be visible with `[data-cue]`.
    `data-motion` on the page turns the starting states on, so without this script, or with
    "reduce motion", everything is simply in its final state. */
export function revealOnScroll(page: HTMLElement) {
  if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  page.dataset.motion = "";
  const started = performance.now();
  const targets = new Map<Element, HTMLElement>();
  page.querySelectorAll<HTMLElement>("[data-reveal], [data-play]").forEach((element) => {
    targets.set(element.querySelector("[data-cue]") ?? element, element);
  });
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const element = targets.get(entry.target);
      if (!entry.isIntersecting || !element) continue;
      observer.unobserve(entry.target);
      // Already on screen when the page opens: the scene waits for the page's own entrance.
      if (performance.now() - started < LANDED_MS / 2) element.style.setProperty("--after", `${LANDED_MS}ms`);
      void picturesReady(element).then(() => element.setAttribute("data-in", ""));
    }
  }, { threshold: 0.3 });
  targets.forEach((_, target) => observer.observe(target));
  return () => observer.disconnect();
}

/** A scene made of pictures starts when they can be painted, or after 2 seconds on a slow connection. */
function picturesReady(element: HTMLElement) {
  const pictures = element.matches("[data-play]") ? [...element.querySelectorAll("img")].filter((image) => image.offsetParent) : [];
  if (!pictures.length) return Promise.resolve();
  return Promise.race([
    Promise.allSettled(pictures.map((image) => image.decode())),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ]);
}
