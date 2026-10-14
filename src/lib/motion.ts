// Site-wide motion wiring (runs once):
// - [data-reveal] elements fade/slide in the first time they scroll into view. New elements
//   (React renders, tab switches) are picked up by a MutationObserver.
// - <html> gets "is-scrolled" once the page moves, so the header can deepen its shadow.
export function initMotion() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const root = document.documentElement;

  const reveal = (el: Element) => el.classList.add('is-revealed');
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (e.isIntersecting) {
                reveal(e.target);
                io?.unobserve(e.target);
              }
            }
          },
          { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
        )
      : null;

  const watch = (node: ParentNode) => {
    const els = node.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)');
    els.forEach((el) => (io ? io.observe(el) : reveal(el)));
  };

  watch(document);
  new MutationObserver((records) => {
    for (const r of records) {
      r.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        if (n.matches('[data-reveal]:not(.is-revealed)')) (io ? io.observe(n) : reveal(n));
        watch(n);
      });
    }
  }).observe(document.body, { childList: true, subtree: true });

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      root.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
