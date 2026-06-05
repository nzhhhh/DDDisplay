/**
 * Simulated gaze: cursor tracking + scene parallax (inverse pan).
 */
(function () {
  const sceneStage = document.getElementById('sceneStage');
  const sceneFrame = document.getElementById('sceneFrame');
  const sceneParallax = document.getElementById('sceneParallax');
  const gazeCursor = document.getElementById('gazeCursor');
  const lensViewport = document.getElementById('lensViewport');
  if (!sceneStage || !sceneParallax || !gazeCursor) return;

  const MAX_PARALLAX_X = 28;
  const MAX_PARALLAX_Y = 18;
  const GLASSES_FOLLOW = 6;

  let targetPx = 0;
  let targetPy = 0;
  let currentPx = 0;
  let currentPy = 0;
  let glassesOx = 0;
  let glassesOy = 0;
  let isGazing = false;
  let rafId = null;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function tick() {
    currentPx = lerp(currentPx, targetPx, 0.14);
    currentPy = lerp(currentPy, targetPy, 0.14);
    glassesOx = lerp(glassesOx, targetPx * (GLASSES_FOLLOW / MAX_PARALLAX_X), 0.12);
    glassesOy = lerp(glassesOy, targetPy * (GLASSES_FOLLOW / MAX_PARALLAX_Y), 0.12);

    sceneParallax.style.transform = `translate(${currentPx}px, ${currentPy}px)`;

    const glassesOverlay = document.querySelector('.glasses-overlay');
    if (glassesOverlay) {
      glassesOverlay.style.transform =
        `translateY(-50%) translate(${glassesOx * 0.35}px, ${glassesOy * 0.35}px)`;
    }

    rafId = requestAnimationFrame(tick);
  }

  function updateParallaxFromPointer(clientX, clientY) {
    const rect = sceneFrame.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;

    targetPx = -nx * MAX_PARALLAX_X;
    targetPy = -ny * MAX_PARALLAX_Y;
  }

  function updateGazeCursor(clientX, clientY) {
    const rect = sceneStage.getBoundingClientRect();
    gazeCursor.style.left = `${clientX - rect.left}px`;
    gazeCursor.style.top = `${clientY - rect.top}px`;
  }

  function setGazing(active) {
    isGazing = active;
    sceneStage.classList.toggle('is-gazing', active);
    if (!active) {
      targetPx = 0;
      targetPy = 0;
      lensViewport?.classList.remove('has-gaze-target');
    }
  }

  function bindWidgetGaze() {
    lensViewport?.querySelectorAll('.glass-widget').forEach((widget) => {
      if (widget.dataset.gazeBound) return;
      widget.dataset.gazeBound = '1';

      widget.addEventListener('mouseenter', () => {
        lensViewport.classList.add('has-gaze-target');
        widget.classList.add('is-gazed');
      });

      widget.addEventListener('mouseleave', () => {
        widget.classList.remove('is-gazed');
        if (!lensViewport.querySelector('.glass-widget.is-gazed')) {
          lensViewport.classList.remove('has-gaze-target');
        }
      });
    });
  }

  sceneStage.addEventListener('pointerenter', () => setGazing(true));
  sceneStage.addEventListener('pointerleave', () => setGazing(false));

  sceneStage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    updateParallaxFromPointer(e.clientX, e.clientY);
    updateGazeCursor(e.clientX, e.clientY);
  });

  const observer = new MutationObserver(bindWidgetGaze);
  if (lensViewport) {
    observer.observe(lensViewport, { childList: true });
    bindWidgetGaze();
  }

  rafId = requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    if (rafId) cancelAnimationFrame(rafId);
  });
})();
