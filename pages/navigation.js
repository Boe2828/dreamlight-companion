// Navigation partagée des pages de l’encyclopédie.
(() => {
  let touchStart = null;
  let detailAtStart = false;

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
    if (!detailAtStart && event.clientX > 40) {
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

    if (!detailAtStart || Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    detailAtStart = false;

    const navigation = window.DreamlightCompanionDetailNavigation;
    navigation?.move(dx < 0 ? 1 : -1);
  }, { passive: true });

  document.addEventListener('pointercancel', () => {
    touchStart = null;
    detailAtStart = false;
  }, { passive: true });
})();
