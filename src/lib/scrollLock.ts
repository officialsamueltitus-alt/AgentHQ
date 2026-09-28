import { useEffect } from 'react';

// Stops the page behind an open modal or drawer from scrolling.
// `overflow: hidden` on <body> alone doesn't do this on iPhone/iPad Safari: the page still
// scrolls (and bounces) under the modal. Pinning <body> with position: fixed does, and we
// put the reader back where they were when the last lock is released. Locks are counted,
// so two open modals don't unlock the page when only one of them closes.

let locks = 0;
let savedScrollY = 0;
let savedStyle = '';

function lock() {
  locks += 1;
  if (locks > 1) return;
  const body = document.body;
  savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  savedStyle = body.getAttribute('style') || '';
  body.style.position = 'fixed';
  body.style.top = `-${savedScrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
  body.style.overflow = 'hidden';
}

function unlock() {
  if (locks === 0) return;
  locks -= 1;
  if (locks > 0) return;
  const body = document.body;
  if (savedStyle) body.setAttribute('style', savedStyle);
  else body.removeAttribute('style');
  window.scrollTo(0, savedScrollY);
}

export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lock();
    return unlock;
  }, [active]);
}
