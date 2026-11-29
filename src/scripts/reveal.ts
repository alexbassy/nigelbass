// An element marked data-js-reveal rises into place the first time it scrolls into view. The layout
// hides these before anything paints (see [data-js-reveal] in global.css), so the ones already on
// screen at load make up the page's entrance, arriving one after another in reading order. The attribute's value is
// the element's progress: empty until this script finds it, then waiting, shown, and settled.
const STAGGER_MS = 90;
// A long jump can bring many elements in at once. Past this many, they arrive together.
const MAX_STAGGER_STEPS = 5;
// Longer than the slowest reveal transition in global.css.
const SETTLE_MS = 1300;
// The entrance at load is spaced a little wider, so a page's opening lines read as a sequence.
const ENTRANCE_STAGGER_MS = 120;

function stagger(index: number, step = STAGGER_MS) {
  return Math.min(index, MAX_STAGGER_STEPS) * step;
}

function reveal(element: HTMLElement, delay: number) {
  element.style.setProperty("--reveal-delay", `${delay}ms`);
  element.dataset.jsReveal = "shown";
  // Once settled, the element's own hover and press transitions are its own again.
  setTimeout(() => {
    element.dataset.jsReveal = "settled";
    element.style.removeProperty("--reveal-delay");
  }, delay + SETTLE_MS);
}

const observer = new IntersectionObserver(
  (entries) => {
    entries
      .filter((entry) => entry.isIntersecting)
      .map((entry) => entry.target as HTMLElement)
      // Stagger in reading order, whatever order the observer reports them in.
      .sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      )
      .forEach((element, index) => {
        observer.unobserve(element);
        reveal(element, stagger(index));
      });
  },
  // Wait until the element is a little way up the screen, so the reader sees it arrive. A phone's
  // screen is short, so there the wait is longer, or the element arrives before the eye reaches it.
  {
    rootMargin: window.matchMedia("(min-width: 810px)").matches
      ? "0px 0px -10% 0px"
      : "0px 0px -15% 0px",
  }
);

function startReveals() {
  document.documentElement.classList.add("-revealReady");
  const onScreen: HTMLElement[] = [];
  for (const element of document.querySelectorAll<HTMLElement>(
    // Any value this script has not set yet counts as new; some components render a bare attribute as "true".
    "[data-js-reveal]:not([data-js-reveal=waiting], [data-js-reveal=shown], [data-js-reveal=settled])"
  )) {
    // Measuring also settles the hidden style, so the reveal has a start to transition from.
    const { top, bottom } = element.getBoundingClientRect();
    // Already scrolled past, as after a reload partway down: show it without a show.
    if (bottom <= 0) {
      element.dataset.jsReveal = "settled";
    } else if (top < window.innerHeight) {
      element.dataset.jsReveal = "waiting";
      onScreen.push(element);
    } else {
      element.dataset.jsReveal = "waiting";
      observer.observe(element);
    }
  }
  onScreen.forEach((element, index) => {
    reveal(element, stagger(index, ENTRANCE_STAGGER_MS));
  });
}

startReveals();
// A client-side navigation back to the homepage swaps in new elements without running this script again.
document.addEventListener("astro:page-load", startReveals);
// Let go of the outgoing page's elements, or the observer keeps the whole old page alive.
document.addEventListener("astro:before-swap", () => observer.disconnect());
