/** Callback ref: marks the element with `data-scrolled` once the page leaves the top (no re-render per scroll).
    Pulling the page down on iPhone gives a negative scroll, which still counts as the top. */
export function watchPageScroll(element: HTMLElement | null) {
  if (!element) return;
  let frame = 0;
  const update = () => {
    frame = 0;
    element.toggleAttribute("data-scrolled", window.scrollY > 4);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  update();
  window.addEventListener("scroll", schedule, { passive: true });
  return () => {
    window.removeEventListener("scroll", schedule);
    cancelAnimationFrame(frame);
  };
}
