/* LearnSpace — Reusable UI Motion & Interaction Helpers */

window.LearnSpaceMotion = (function () {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initHeaderScroll() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initReveal(scope = document) {
    const nodes = scope.querySelectorAll('[data-reveal]:not(.is-visible)');
    if (!nodes.length) return;

    if (prefersReduced() || !('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );

    nodes.forEach((el) => observer.observe(el));
  }

  function bindCardTilt(el, maxTilt = 7) {
    if (!el || prefersReduced()) return;

    const reset = () => {
      el.style.transform = '';
    };

    el.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * (maxTilt * 2);
      const rotateX = (0.5 - y) * (maxTilt * 2);
      el.style.transform = `perspective(950px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
    });

    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointercancel', reset);
  }

  function initTilt(scope = document) {
    scope.querySelectorAll('[data-tilt]').forEach((card) => {
      const intensity = Number(card.getAttribute('data-tilt')) || 6;
      bindCardTilt(card, intensity);
    });
  }

  function initProgressBars() {
    document.querySelectorAll('[data-progress-target]').forEach((bar) => {
      const target = bar.getAttribute('data-progress-target') || '0';
      if (prefersReduced()) {
        bar.style.width = `${target}%`;
        return;
      }
      requestAnimationFrame(() => {
        setTimeout(() => {
          bar.style.width = `${target}%`;
        }, 280);
      });
    });
  }

  function showToast(title, message) {
    let region = document.querySelector('.toast-region');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');

    const badge = document.createElement('span');
    badge.className = 'toast__badge';
    badge.textContent = 'i';

    const body = document.createElement('div');
    body.className = 'toast__body';
    const heading = document.createElement('strong');
    heading.className = 'toast__title';
    heading.textContent = title;
    const text = document.createElement('span');
    text.textContent = message;
    body.appendChild(heading);
    body.appendChild(text);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'toast__close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss notice');
    closeBtn.textContent = '×';

    const removeToast = () => {
      if (toast.parentNode) toast.remove();
    };
    closeBtn.addEventListener('click', removeToast);

    toast.appendChild(badge);
    toast.appendChild(body);
    toast.appendChild(closeBtn);
    region.appendChild(toast);

    while (region.children.length > 3) {
      region.firstElementChild.remove();
    }

    setTimeout(removeToast, 4600);
  }

  return {
    initHeaderScroll,
    initReveal,
    initTilt,
    bindCardTilt,
    initProgressBars,
    showToast
  };
})();
