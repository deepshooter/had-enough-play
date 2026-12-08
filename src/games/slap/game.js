'use strict';

function drawCheekFlush(ctx, size, cheek, opacity) {
  ctx.save();
  ctx.translate(size * cheek.x, size * cheek.y);
  ctx.rotate(cheek.x < 0.5 ? 0.2 : -0.2);
  ctx.scale(size * 0.13, size * 0.09);
  const tint = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1);
  tint.addColorStop(0, 'rgba(225,65,73,.86)');
  tint.addColorStop(0.55, 'rgba(227,75,80,.53)');
  tint.addColorStop(1, 'rgba(230,88,91,0)');
  ctx.globalAlpha = opacity;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = tint;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function createSlapRound({ field, character, score, callouts }) {
  field.setAttribute('aria-label', 'Slap playfield');
  const stage = document.createElement('div');
  stage.className = 'slap-studio';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute(
    'aria-label',
    'Slap arena. Swipe across the face or press the left and right arrow keys.',
  );
  stage.innerHTML = `
    <div class="slap-frame">
      <div class="slap-face"><canvas width="512" height="512" aria-hidden="true"></canvas></div>
      <span class="slap-word" aria-hidden="true"></span>
      <img class="slap-hand" src="assets/games/slap/slap-hand.png" alt="">
    </div>
    <div class="slap-hint">← &nbsp; Swipe across the face &nbsp; →</div>`;
  field.append(stage);
  stage.focus({ preventScroll: true });
  const frame = stage.querySelector('.slap-frame');
  const face = stage.querySelector('.slap-face');
  const canvas = face.querySelector('canvas');
  const hand = stage.querySelector('.slap-hand');
  const word = stage.querySelector('.slap-word');

  const ctx = canvas.getContext('2d');
  const portrait = new Image();
  portrait.src = character.source;
  const size = canvas.width;
  let swipe,
    response = 0,
    impactAt = -Infinity,
    needsPaint = true;
  const flushDuration = 1800;
  const cheeks = [
    { x: 0.31, y: 0.57, at: -Infinity, intensity: 0 },
    { x: 0.69, y: 0.57, at: -Infinity, intensity: 0 },
  ];
  let contactCheek = cheeks[0];
  const base = document.createElement('canvas');
  base.width = base.height = size;
  const skin = base.getContext('2d');
  portrait.onload = () => {
    needsPaint = true;
  };

  function flushOpacity(cheek, now) {
    const age = Math.max(0, now - cheek.at);
    return cheek.intensity * Math.max(0, 1 - age / flushDuration) ** 1.35;
  }

  function update(now) {
    if (!portrait.naturalWidth) return;
    const reacting = cheeks.some((cheek) => now - cheek.at < flushDuration);
    if (!reacting && !needsPaint) return;
    needsPaint = reacting;
    const crop = Math.min(portrait.naturalWidth, portrait.naturalHeight);
    skin.clearRect(0, 0, size, size);
    skin.drawImage(
      portrait,
      (portrait.naturalWidth - crop) / 2,
      (portrait.naturalHeight - crop) / 2,
      crop,
      crop,
      0,
      0,
      size,
      size,
    );
    for (const cheek of cheeks) {
      const opacity = flushOpacity(cheek, now);
      if (!opacity) continue;
      drawCheekFlush(skin, size, cheek, opacity);
    }
    ctx.clearRect(0, 0, size, size);
    const seconds = Math.max(0, (now - impactAt) / 1000);
    const moving = seconds < 0.72 && !reducedMotion.matches;
    if (!moving) {
      ctx.drawImage(base, 0, 0);
      return;
    }
    const bend = response * Math.exp(-seconds * 6.6) * Math.sin(seconds * 17);
    const flinch = response * Math.exp(-seconds * 14) * Math.sin(seconds * 24);
    const split = size * contactCheek.x;
    for (let y = 0; y < size; y += 4) {
      const shift = bend * 41 * (1 - (y / size) ** 2);
      const zoom = Math.abs(shift) + 1;
      const left = shift - zoom;
      const right = size + shift + zoom;
      // Compress the contact cheek locally, tapering the displacement above and below it.
      const dy = (y / size - contactCheek.y) / 0.11;
      const middle = left + (right - left) * contactCheek.x + flinch * 20 * Math.exp(-dy * dy);
      ctx.drawImage(base, 0, y, split, 4, left, y, middle - left, 4);
      ctx.drawImage(base, split, y, size - split, 4, middle, y, right - middle, 4);
    }
  }

  function land(direction, strength, height = 0.57) {
    if (!score.recordHit()) return;
    sound.impact(true, 0.55 + strength);
    const callout = callouts.drawWord('slap');
    impactAt = performance.now();
    response = direction * (0.55 + 0.8 * strength);
    contactCheek = cheeks[direction > 0 ? 0 : 1];
    contactCheek.intensity = Math.min(
      0.83,
      0.42 + 0.26 * strength + 0.24 * flushOpacity(contactCheek, impactAt),
    );
    contactCheek.at = impactAt;
    contactCheek.y = Math.max(0.51, Math.min(0.65, height));
    word.textContent = callout;
    word.style.setProperty('--tilt', direction * 7 + 'deg');
    for (const node of [word, hand, face])
      node.getAnimations().forEach((animation) => animation.cancel());
    word.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 560 });
    if (reducedMotion.matches) return;
    const pose = (x, y, angle) =>
      'translate(' + x + '%,' + y + '%) scaleX(' + direction + ') rotate(' + angle + 'deg)';
    hand.animate(
      [
        { transform: pose(-50 - direction * 76, -15, -18), opacity: 0 },
        { transform: pose(-50 - direction * 12, -45, -3), opacity: 1, offset: 0.19 },
        { transform: pose(-50 + direction * 40, -56, 9), opacity: 1, offset: 0.46 },
        { transform: pose(-50 + direction * 92, -26, 26), opacity: 0 },
      ],
      { duration: 300 - strength * 60, easing: 'ease-out' },
    );
    const twist = response * 15;
    face.animate(
      [0, 1, -0.32, 0.12, 0].map((n, i) => ({
        transform:
          'perspective(650px) rotateY(' + n * twist + 'deg) rotate(' + n * twist * 0.22 + 'deg)',
        offset: [0, 0.16, 0.46, 0.72, 1][i],
      })),
      { duration: 490, easing: 'ease-out' },
    );
  }

  function follow(event) {
    if (!swipe || swipe.id !== event.pointerId || swipe.landed) return;
    const rect = frame.getBoundingClientRect();
    // Test each movement segment against an ellipse inside the portrait.
    const rx = rect.width * 0.42,
      ry = rect.height * 0.43;
    const ax = (swipe.x - rect.left - rect.width / 2) / rx;
    const ay = (swipe.y - rect.top - rect.height * 0.47) / ry;
    const vx = (event.clientX - swipe.x) / rx,
      vy = (event.clientY - swipe.y) / ry;
    const along = Math.max(0, Math.min(1, -(ax * vx + ay * vy) / (vx * vx + vy * vy || 1)));
    if (Math.hypot(ax + vx * along, ay + vy * along) <= 1) {
      swipe.contactY = (swipe.y + along * (event.clientY - swipe.y) - rect.top) / rect.height;
    }
    swipe.x = event.clientX;
    swipe.y = event.clientY;
    const dx = swipe.x - swipe.startX,
      dy = swipe.y - swipe.startY;
    if (
      swipe.contactY === undefined ||
      Math.abs(dx) < Math.max(26, rect.width * 0.15) ||
      Math.abs(dy) > Math.abs(dx) * 1.25
    )
      return;
    swipe.landed = true;
    const speed = Math.abs(dx) / Math.max(24, event.timeStamp - swipe.time);
    land(Math.sign(dx), Math.min(1, speed / 1.7), swipe.contactY);
  }
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || swipe) return;
    stage.setPointerCapture(e.pointerId);
    swipe = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      time: e.timeStamp,
    };
    e.preventDefault();
  };
  stage.onpointermove = follow;
  stage.onpointerup = (e) => {
    follow(e);
    if (swipe?.id === e.pointerId) swipe = null;
  };
  stage.onpointercancel = stage.onlostpointercapture = (e) => {
    if (swipe?.id === e.pointerId) swipe = null;
  };
  stage.onkeydown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    if (!e.repeat) land(e.key === 'ArrowRight' ? 1 : -1, 0.7);
  };
  return {
    update,
    get lastSlap() {
      if (impactAt === -Infinity) return;
      return { x: contactCheek.x, y: contactCheek.y, intensity: contactCheek.intensity };
    },
  };
}
