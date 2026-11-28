(() => {
  const sidebar = document.querySelector('#aside_feed.aside_feed');
  if (!sidebar) return;

  const root = document.documentElement;
  const drawer = window.matchMedia('(max-width: 840px)');
  const defaultWidth = parseFloat(getComputedStyle(root).getPropertyValue('--width-aside'));
  const direction = getComputedStyle(sidebar).direction === 'rtl' ? -1 : 1;
  const handle = document.createElement('div');
  handle.className = 'chadashot-sidebar-resizer';
  handle.tabIndex = 0;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-label', 'Sidebar width');
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-controls', sidebar.id);

  const preferredWidths = { desktop: defaultWidth, mobile: defaultWidth };
  const storageKey = (layout) => `chadashot.sidebar-width.${layout}`;
  try {
    for (const layout of Object.keys(preferredWidths)) {
      preferredWidths[layout] = Number(localStorage.getItem(storageKey(layout))) || defaultWidth;
    }
  } catch {
    // The handle still works if the browser blocks storage.
  }

  let layout, minWidth, maxWidth, width, drag;

  function setWidth(value) {
    width = Math.round(Math.min(maxWidth, Math.max(minWidth, value)));
    root.style.setProperty('--width-aside', `${width}px`);
    handle.setAttribute('aria-valuenow', width);
    handle.setAttribute('aria-valuetext', `${width} pixels`);
  }

  function saveWidth() {
    preferredWidths[layout] = width;
    try {
      localStorage.setItem(storageKey(layout), width);
    } catch {
      // Keep the chosen width for this page if storage is unavailable.
    }
  }

  function stopDrag() {
    const { id } = drag;
    drag = null;
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    root.classList.remove('chadashot-resizing-sidebar');
    handle.classList.remove('dragging');
  }

  function fitViewport() {
    if (drag) stopDrag();
    layout = drawer.matches ? 'mobile' : 'desktop';
    const viewport = root.clientWidth;
    // Keep the drawer backdrop and room for the desktop reading pane.
    maxWidth = Math.max(1, Math.floor(drawer.matches ? viewport - 56 : Math.min(480, viewport * 0.45)));
    minWidth = Math.min(180, maxWidth);
    handle.setAttribute('aria-valuemin', minWidth);
    handle.setAttribute('aria-valuemax', maxWidth);
    setWidth(preferredWidths[layout]);
  }

  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    // Prevent the browser's native mouse drag from canceling pointer capture.
    event.preventDefault();
    handle.focus({ preventScroll: true });
    drag = { id: event.pointerId, startX: event.clientX, startWidth: width };
    handle.setPointerCapture(event.pointerId);
    root.classList.add('chadashot-resizing-sidebar');
    handle.classList.add('dragging');
  });

  function resizeFromPointer(event) {
    setWidth(drag.startWidth + (event.clientX - drag.startX) * direction);
  }

  handle.addEventListener('pointermove', (event) => {
    if (event.pointerId === drag?.id) resizeFromPointer(event);
  });

  handle.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return;
    resizeFromPointer(event);
    if (width !== drag.startWidth) saveWidth();
    stopDrag();
  });

  function cancelDrag(event) {
    if (event.pointerId !== drag?.id) return;
    setWidth(drag.startWidth);
    stopDrag();
  }

  handle.addEventListener('pointercancel', cancelDrag);
  handle.addEventListener('lostpointercapture', cancelDrag);

  handle.addEventListener('keydown', (event) => {
    const keyWidths = {
      ArrowLeft: width - 16 * direction,
      ArrowRight: width + 16 * direction,
      Home: minWidth,
      End: maxWidth,
    };
    if (!Object.hasOwn(keyWidths, event.key) || drag) return;
    event.preventDefault();
    event.stopPropagation();
    setWidth(keyWidths[event.key]);
    saveWidth();
  });

  fitViewport();
  sidebar.append(handle);
  window.addEventListener('resize', fitViewport);
})();
