// PrintKarr Motion & Tagline Reveal Controller (elayadesign B7 & B11)
// Base curve: cubic-bezier(0.22, 1, 0.36, 1) — IntersectionObserver + rAF-throttled scroll only.

declare global {
  interface Window {
    pkAnimatePrice?: (el: HTMLElement | null, target: number) => void;
    pkOpenAssistant?: (opts?: { prompt?: string; prefill?: string }) => void;
  }
}

function initPrintKarrMotion() {
  const root = document.querySelector<HTMLElement>('[data-pk-home]');
  if (!root) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Smooth Rupee Price Counter (instant in reduced motion)
  window.pkAnimatePrice = (el, target) => {
    if (!el) return;
    const formatRs = (v: number) => {
      const rounded = Math.round(v * 100) / 100;
      const isInt = Math.abs(rounded - Math.round(rounded)) < 0.005;
      return `₹${isInt ? Math.round(rounded) : rounded.toFixed(2)}`;
    };
    if (prefersReduced) {
      el.textContent = formatRs(target);
      return;
    }
    const startVal = Number(String(el.textContent || '0').replace(/[^\d.]/g, '')) || 0;
    const startTime = performance.now();
    const duration = 280;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // easeOutQuart approximation of cubic-bezier(0.22, 1, 0.36, 1)
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatRs(startVal + (target - startVal) * eased);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = formatRs(target);
    };
    requestAnimationFrame(tick);
  };

  // 2. B11 Word-by-word Tagline Reveal (rAF-throttled, instant full opacity in reduced motion)
  const taglineEl = root.querySelector<HTMLElement>('[data-pk-tagline-reveal]');
  if (taglineEl) {
    const words = Array.from(taglineEl.querySelectorAll<HTMLElement>('.pk-tagline-word'));
    if (prefersReduced) {
      words.forEach((w) => w.classList.add('is-lit'));
    } else if (words.length > 0) {
      let ticking = false;
      const updateTagline = () => {
        ticking = false;
        const rect = taglineEl.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const start = vh * 0.88;
        const end = vh * 0.32;
        const progress = Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, start - end)));
        const litCount = Math.round(progress * words.length);
        words.forEach((w, idx) => {
          w.classList.toggle('is-lit', idx < litCount);
        });
      };
      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateTagline);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      updateTagline();
    }
  }

  // 3. One-shot IntersectionObserver Section Reveals (B7: rise 32px, fade 0->1, once only)
  const revealItems = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-item]'));
  if (revealItems.length) {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealItems.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target as HTMLElement;
            io.unobserve(el);
            el.style.transition =
              'opacity 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 650ms cubic-bezier(0.22, 1, 0.36, 1)';
            el.style.opacity = '1';
            el.style.transform = 'translate3d(0, 0, 0)';
          });
        },
        { rootMargin: '40px 0px -24px 0px', threshold: 0.01 }
      );

      revealItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < (window.innerHeight || 800) * 0.96) {
          el.style.opacity = '1';
          el.style.transform = 'none';
        } else {
          el.style.opacity = '0';
          el.style.transform = 'translate3d(0, 32px, 0)';
          io.observe(el);
        }
      });
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPrintKarrMotion, { once: true });
} else {
  initPrintKarrMotion();
}
