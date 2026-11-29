// Drag & drop for tap-to-select games (cards, tiles).
// A drag is translated into the game's existing "tap source, then tap target"
// logic, so every game keeps a single rule path for tap and drag.
export function enableDrag(root, opts) {
  if (root._dragOff) root._dragOff();
  const { source, drop, hasSel, cancel, stack } = opts;
  let st = null;

  const pick = (x, y) => document.elementFromPoint(x, y);

  const onDown = (e) => {
    if (e.button > 0 || st) return;
    const el = e.target.closest?.(source);
    if (!el || !root.contains(el)) return;
    st = { el, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null, items: null, dx: 0, dy: 0 };
  };

  const startDrag = (e) => {
    const { el } = st;
    const r = el.getBoundingClientRect();
    st.items = stack && el.matches(stack) ? [el] : [el];
    if (stack && el.matches(stack)) {
      for (let n = el.nextElementSibling; n; n = n.nextElementSibling) st.items.push(n);
    }
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.style.width = r.width + 'px';
    st.items.forEach((n) => {
      const c = n.cloneNode(true);
      c.classList.remove('selected');
      c.style.width = '100%';
      ghost.appendChild(c);
      n.classList.add('drag-src');
    });
    document.body.appendChild(ghost);
    st.ghost = ghost;
    st.dx = st.x - r.left;
    st.dy = st.y - r.top;
  };

  const onMove = (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.ghost) {
      if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 8) return;
      startDrag(e);
    }
    st.ghost.style.left = e.clientX - st.dx + 'px';
    st.ghost.style.top = e.clientY - st.dy + 'px';
    e.preventDefault();
  };

  const finish = (e, cancelled) => {
    if (!st || e.pointerId !== st.id) return;
    const cur = st;
    st = null;
    if (!cur.ghost) return;
    cur.ghost.remove();
    cur.items.forEach((n) => n.classList.remove('drag-src'));
    if (!cancelled) {
      const { el } = cur;
      const alreadySel = el.matches('.selected') || !!el.querySelector('.selected');
      if (!alreadySel) {
        if (hasSel()) cancel();
        el.click();
      }
      if (hasSel()) {
        const under = pick(e.clientX, e.clientY);
        const t = under && root.contains(under) ? drop(under) : null;
        if (t) t.click();
        if (hasSel()) cancel();
      }
    }
    // Swallow the native click that follows a drag release.
    const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', swallow, true);
    setTimeout(() => window.removeEventListener('click', swallow, true), 0);
  };
  const onUp = (e) => finish(e, false);
  const onCancel = (e) => finish(e, true);

  root.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  root._dragOff = () => {
    root.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    root._dragOff = null;
  };
}

// Helper: last card of a column, or its empty placeholder.
export function lastOf(col, stackSel, rowSel, emptySel) {
  if (!col) return null;
  const stk = col.querySelector(stackSel);
  return (stk && stk.querySelector(`${rowSel}:last-child`)) || col.querySelector(emptySel);
}
