'use strict';

function createPunchRound({ field, character, score, callouts }) {
  field.setAttribute(
    'aria-label',
    'Flying targets. Aim with a pointer, or use Tab to select a target and Space to punch or S to slap.',
  );
  const targets = new Map();
  let gesture;
  let previousFrame = performance.now(),
    nextSpawn = previousFrame + 220;
  function place(t) {
    t.el.style.transform =
      'translate(' +
      t.x +
      'px,' +
      t.y +
      'px) rotate(' +
      (reducedMotion.matches ? 0 : t.vx * 0.035) +
      'deg)';
  }
  function spawn() {
    const el = document.createElement('button');
    el.className = 'target';
    el.setAttribute('aria-label', 'Hit flying avatar');
    const img = new Image();
    img.className = 'mascot' + (character.custom ? ' custom' : '');
    img.src = character.source;
    img.alt = '';
    el.append(img);
    field.append(el);
    const w = Math.max(0, field.clientWidth - el.offsetWidth),
      h = Math.max(0, field.clientHeight - el.offsetHeight);
    const boost = (1 + Math.min(score.hits, 25) / 55) * (reducedMotion.matches ? 0.27 : 1);
    const t = {
      el,
      size: el.offsetWidth,
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() < 0.5 ? -1 : 1) * (165 + Math.random() * 85) * boost,
      vy: (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 70) * boost,
    };
    targets.set(el, t);
    place(t);
    el.onclick = (e) => {
      if (e.detail === 0) strike(el, false);
    };
  }
  function update(now, remaining) {
    const dt = Math.min(0.05, (now - previousFrame) / 1000);
    previousFrame = now;
    const w = field.clientWidth,
      h = field.clientHeight;
    for (const t of targets.values()) {
      const right = Math.max(0, w - t.size),
        bottom = Math.max(0, h - t.size);
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x <= 0 || t.x >= right) t.vx = (t.x <= 0 ? 1 : -1) * Math.abs(t.vx);
      if (t.y <= 0 || t.y >= bottom) t.vy = (t.y <= 0 ? 1 : -1) * Math.abs(t.vy);
      t.x = Math.min(right, Math.max(0, t.x));
      t.y = Math.min(bottom, Math.max(0, t.y));
      place(t);
    }
    if (now >= nextSpawn && targets.size < (remaining < 18000 ? 5 : 4)) {
      spawn();
      nextSpawn = now + 220;
    }
  }
  function showImpact(t, slap, direction, contact) {
    const bounds = field.getBoundingClientRect();
    const x = contact ? contact.x - bounds.left : t.x + t.size / 2;
    const y = contact ? contact.y - bounds.top : t.y + t.size / 2;
    const burst = document.createElement('div');
    burst.className = 'impact';
    burst.setAttribute('aria-hidden', 'true');
    const word = document.createElement('strong');
    word.className = 'impact-word';
    word.textContent = callouts.drawWord(slap ? 'slap' : 'punch');
    burst.style.setProperty('--burst', slap ? 'var(--highlight)' : 'var(--accent)');
    burst.append(word);
    if (score.streak > 1) {
      const badge = document.createElement('small');
      badge.textContent = '×' + score.streak;
      burst.append(badge);
    }
    field.append(burst);
    const marginX = burst.offsetWidth / 2 + 7;
    const marginY = burst.offsetHeight / 2 + 10;
    burst.style.left =
      Math.max(marginX, Math.min(field.clientWidth - marginX, x + direction * 18)) + 'px';
    burst.style.top =
      Math.max(marginY, Math.min(field.clientHeight - marginY, y - t.size * 0.35)) + 'px';
    const idle = 'translate(-50%, -50%)';
    const poses = reducedMotion.matches
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }]
      : [
          { transform: idle + ' scale(.55)', opacity: 0 },
          { transform: idle + ' scale(1.12)', opacity: 1, offset: 0.12 },
          { transform: idle + ' scale(1)', opacity: 1, offset: 0.27 },
          { transform: idle, opacity: 1, offset: 0.75 },
          { transform: idle + ' translateY(-6px)', opacity: 0 },
        ];
    burst.animate(poses, { duration: 700, fill: 'both' }).onfinish = () => burst.remove();

    const prop = new Image();
    prop.src = slap ? 'assets/games/punch/foam-hand.svg' : 'assets/games/punch/glove.svg';
    prop.alt = '';
    prop.className = 'striker';
    prop.style.left = x + 'px';
    prop.style.top = y + 'px';
    field.append(prop);
    const aimed = 'translate(-50%,-50%) scaleX(' + direction + ')';
    const travel = reducedMotion.matches ? 0 : slap ? 44 : 28;
    prop.animate(
      [
        { transform: aimed + ' translateX(' + -travel + 'px) scale(.7)', opacity: 0.35 },
        { transform: aimed, opacity: 1, offset: 0.2 },
        { transform: aimed + ' translateX(' + (slap ? travel : -travel) + 'px)', opacity: 0 },
      ],
      { duration: 235, fill: 'both' },
    ).onfinish = () => prop.remove();
  }
  function strike(el, slap, direction, contact) {
    const t = targets.get(el);
    if (!t || !score.recordHit()) return;
    direction ??= t.vx > 0 ? -1 : 1;
    showImpact(t, slap, direction, contact);
    const focused = el === document.activeElement;
    targets.delete(el);
    el.disabled = true;
    el.style.pointerEvents = 'none';
    const pose = el.style.transform;
    const recoil = reducedMotion.matches
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { transform: pose, opacity: 1 },
          { transform: pose + ' scale(.88,1.08)', opacity: 1, offset: 0.16 },
          {
            transform:
              pose +
              ' translate(' +
              direction * (slap ? 48 : 31) +
              'px,-12px) rotate(' +
              direction * (slap ? 33 : 13) +
              'deg)',
            opacity: 1,
            offset: 0.55,
          },
          {
            transform:
              pose +
              ' translate(' +
              direction * (slap ? 65 : 44) +
              'px,8px) rotate(' +
              direction * 39 +
              'deg) scale(.85)',
            opacity: 0,
          },
        ];
    el.animate(recoil, { duration: 285, fill: 'both' }).onfinish = () => el.remove();
    sound.impact(slap);
    if (!targets.size) spawn();
    if (focused) targets.keys().next().value.focus({ preventScroll: true });
  }
  field.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || gesture) return;
    const el = e.target.closest('.target');
    gesture = { el, x: e.clientX, y: e.clientY, id: e.pointerId };
    field.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  field.onpointerup = (e) => {
    if (gesture?.id !== e.pointerId) return;
    const { el, x, y } = gesture;
    gesture = null;
    const slap = Math.hypot(e.clientX - x, e.clientY - y) >= 22;
    const target =
      el || (slap && document.elementFromPoint(e.clientX, e.clientY)?.closest('.target'));
    const contact = el ? { x, y } : { x: e.clientX, y: e.clientY };
    strike(target, slap, slap ? (e.clientX < x ? -1 : 1) : undefined, contact);
  };
  field.onlostpointercapture = field.onpointercancel = () => {
    gesture = null;
  };
  field.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.code !== 'Space' && e.key.toLowerCase() !== 's') return;
    e.preventDefault();
    if (!e.repeat)
      strike(e.target.closest('.target') || targets.keys().next().value, e.code !== 'Space');
  };

  for (let i = 0; i < 3; i++) spawn();
  field.focus({ preventScroll: true });
  function dispose() {
    field.onpointerdown =
      field.onpointerup =
      field.onpointercancel =
      field.onlostpointercapture =
      field.onkeydown =
        null;
    targets.clear();
  }
  return { update, dispose };
}
