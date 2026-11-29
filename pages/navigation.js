// Navigation partagée des pages de l’encyclopédie et des fiches.
(() => {
  let touchStart = null;
  let detailAtStart = false;
  let startedAtEdge = false;

  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') {
      touchStart = null;
      return;
    }

    if (event.target.closest('input, textarea, select, button, a, [contenteditable="true"]')) {
      touchStart = null;
      return;
    }

    detailAtStart = Boolean(window.DreamlightCompanionDetailNavigation?.isActive());
    startedAtEdge = event.clientX <= 40;
    if (!detailAtStart && !startedAtEdge) {
      touchStart = null;
      return;
    }

    touchStart = { x: event.clientX, y: event.clientY };
  }, { passive: true });

  document.addEventListener('pointerup', event => {
    if (!touchStart || event.pointerType !== 'touch') return;

    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;

    if (Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 1.4) return;

    if (!detailAtStart) {
      const referrer = document.referrer;
      const fromThisApp = Boolean(referrer) && (
        location.protocol === 'file:' || new URL(referrer).origin === location.origin
      );
      if (startedAtEdge && dx > 0 && fromThisApp && history.length > 1) history.back();
      startedAtEdge = false;
      return;
    }
    detailAtStart = false;

    const navigation = window.DreamlightCompanionDetailNavigation;
    if (dx > 0) navigation?.back();
    else navigation?.move(1);
    startedAtEdge = false;
  }, { passive: true });

  document.addEventListener('pointercancel', () => {
    touchStart = null;
    detailAtStart = false;
    startedAtEdge = false;
  }, { passive: true });
})();
