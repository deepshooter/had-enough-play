'use strict';

const tossProps = [
  { name: 'Tomato', image: tossArtwork.tomato, splashes: true, word: 'SPLAT!' },
  { name: 'Egg', image: tossArtwork.egg, splashes: true, word: 'CRACK!' },
  { name: 'Slipper', image: tossArtwork.slipper, word: 'WHAP!' },
  { name: 'Shoe', image: tossArtwork.shoe, word: 'THUD!' },
];

// Both the live portrait and the recap use the same prop imprints.
function drawTossMark(ctx, prop, x, y, size, progress = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(-0.35);
  if (prop.splashes) {
    const spread = 0.25 + 0.75 * (1 - (1 - progress) ** 4);
    ctx.scale(spread, spread);
    const egg = prop.name === 'Egg';
    ctx.fillStyle = egg ? '#fff5ddd9' : '#d83a20';
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const angle = (i * Math.PI) / 40;
      const radius = 0.65 + 0.13 * Math.cos(5 * angle) + 0.12 * Math.sin(3 * angle);
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.85);
    }
    ctx.fill();
    // Beads fan out on contact, then settle lower as the liquid spreads.
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4;
      const reach = 0.6 + (0.48 + (i % 3) * 0.19) * spread;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(angle) * reach,
        Math.sin(angle) * reach * 0.82 + progress ** 2 * 0.18,
        0.09 + (i % 3) * 0.025,
        0.065,
        angle,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.save();
    ctx.rotate(0.35);
    ctx.lineCap = 'round';
    ctx.lineWidth = egg ? 0.11 : 0.15;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.beginPath();
    ctx.moveTo(0.12, 0.36);
    ctx.quadraticCurveTo(0.08, 0.5, 0.11, 0.5 + 0.54 * progress ** 2);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(-0.04, -0.05, 0.32, 0.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = egg ? '#ffb625' : '#ff7451';
    ctx.fill();
    ctx.fillStyle = egg ? '#ffe89a' : '#ffd38b';
    for (const offset of egg ? [-0.12] : [-0.22, 0.1, 0.33]) {
      ctx.beginPath();
      ctx.ellipse(
        offset,
        -0.13 + offset * offset * 2,
        egg ? 0.09 : 0.047,
        0.027,
        -0.4,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  } else {
    ctx.fillStyle = prop.name === 'Shoe' ? '#4b322ad9' : '#207684d9';
    ctx.beginPath();
    ctx.ellipse(0, -0.28, 0.32, 0.55, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 0.52, 0.23, 0.23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe5bc';
    ctx.lineWidth = 0.055;
    for (const row of [-0.5, -0.28, -0.06]) {
      ctx.beginPath();
      ctx.moveTo(-0.2, row);
      ctx.lineTo(0, row + 0.08);
      ctx.lineTo(0.2, row);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Coordinates are fractions of the portrait width, shared with the GIF renderer.
function tossRebound(prop, x, progress) {
  const side = x < 0.5 ? -1 : 1;
  const light = prop.name === 'Slipper';
  return {
    x: side * progress * (light ? 0.81 : 0.63),
    y: progress * progress * 1.1 - Math.sin(progress * Math.PI) * (light ? 0.34 : 0.21),
    angle: side * progress * (light ? 260 : 145),
    scale: 0.72 + progress * 0.48,
    opacity: Math.min(1, (1 - progress) * 4),
  };
}

function createTossRound({ field, character, score }) {
  field.setAttribute('aria-label', 'Toss booth');
  const booth = document.createElement('div');
  booth.className = 'toss-booth';
  booth.innerHTML = `
    <div class="toss-lane"><button type="button" class="toss-target">
      <img alt="" draggable="false"><canvas width="400" height="400" aria-hidden="true"></canvas>
    </button></div>
    <div class="toss-tray" role="group" aria-label="Throwing props"></div>`;
  field.append(booth);
  const target = booth.querySelector('.toss-target');
  const tray = booth.querySelector('.toss-tray');
  const marks = target.querySelector('canvas').getContext('2d');
  target.querySelector('img').src = character.source;
  let selected = 0;
  const freshMarks = [];
  const settled = document.createElement('canvas');
  settled.width = settled.height = 400;
  const dry = settled.getContext('2d');
  function update(now) {
    if (!freshMarks.length) return;
    marks.clearRect(0, 0, 400, 400);
    marks.drawImage(settled, 0, 0);
    for (const mark of freshMarks) {
      const progress = Math.min(1, Math.max(0, (now - mark.at) / 480));
      drawTossMark(marks, mark.prop, mark.x, mark.y, 48, progress);
      if (progress === 1) drawTossMark(dry, mark.prop, mark.x, mark.y, 48);
    }
    while (freshMarks.length && now - freshMarks[0].at >= 480) freshMarks.shift();
  }

  function select(index) {
    selected = index;
    Array.from(tray.children).forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === index)),
    );
    target.setAttribute(
      'aria-label',
      'Throw ' + tossProps[index].name.toLowerCase() + ' at the character',
    );
  }
  tossProps.forEach((prop, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    const thumbnail = new Image();
    thumbnail.src = prop.image;
    thumbnail.alt = '';
    button.append(thumbnail, prop.name);
    button.setAttribute('aria-keyshortcuts', String(index + 1));
    button.onclick = () => {
      select(index);
      target.focus({ preventScroll: true });
    };
    tray.append(button);
  });
  select(0);

  target.onclick = (event) => {
    if (!score.recordHit()) return;
    const prop = tossProps[selected];
    const rect = target.getBoundingClientRect();
    const x = event.detail ? (event.clientX - rect.left) / rect.width : 0.5;
    const y = event.detail ? (event.clientY - rect.top) / rect.height : 0.5;
    const origin = tray.children[selected].getBoundingClientRect();
    const sprite = new Image();
    sprite.className = 'toss-projectile';
    sprite.src = prop.image;
    sprite.alt = '';
    sprite.draggable = false;
    sprite.setAttribute('aria-hidden', 'true');
    sprite.style.left = x * 100 + '%';
    sprite.style.top = y * 100 + '%';
    target.append(sprite);
    function land() {
      if (!target.isConnected) return;
      if (!reducedMotion.matches || freshMarks.length) {
        freshMarks.push({ prop, x: x * 400, y: y * 400, at: performance.now() });
      } else {
        drawTossMark(dry, prop, x * 400, y * 400, 48);
        drawTossMark(marks, prop, x * 400, y * 400, 48);
      }
      if (prop.splashes || reducedMotion.matches) {
        sprite.remove();
      } else {
        const tumble = Array.from({ length: 13 }, (_, step) => {
          const pose = tossRebound(prop, x, step / 12);
          return {
            transform: `translate(${pose.x * rect.width}px,${pose.y * rect.height}px) rotate(${pose.angle}deg) scale(${pose.scale})`,
            opacity: pose.opacity,
          };
        });
        sprite.animate(tumble, { duration: 540 }).onfinish = () => sprite.remove();
      }
      sound.toss(prop.name);
      const burst = document.createElement('span');
      burst.className = 'toss-burst';
      burst.textContent = prop.word;
      burst.setAttribute('aria-hidden', 'true');
      target.append(burst);
      burst.animate([{ opacity: 1, offset: 0.65 }, { opacity: 0 }], { duration: 420 }).onfinish =
        () => burst.remove();
    }
    if (reducedMotion.matches) {
      land();
      return;
    }
    const dx = origin.left + origin.width / 2 - rect.left - x * rect.width;
    const dy = origin.top - rect.top - y * rect.height;
    sprite.animate(
      [
        { transform: `translate(${dx}px,${dy}px) rotate(-65deg) scale(1.4)` },
        { transform: `translate(${dx * 0.42}px,${dy * 0.25 - 35}px) rotate(-25deg)`, offset: 0.55 },
        { transform: 'translate(0,0) scale(.72)' },
      ],
      { duration: 270, easing: 'ease-out' },
    ).onfinish = land;
  };
  booth.onkeydown = (event) => {
    if (!/^[1-4]$/.test(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    select(Number(event.key) - 1);
    target.focus({ preventScroll: true });
    event.preventDefault();
  };
  target.focus({ preventScroll: true });
  return {
    get previewTosses() {
      if (!score.hits) return [];
      const [tomato, egg, slipper, shoe] = tossProps;
      return [
        { prop: tomato, x: 0.3, y: 0.59 },
        { prop: egg, x: 0.68, y: 0.58 },
        { prop: slipper, x: 0.38, y: 0.33 },
        { prop: tomato, x: 0.68, y: 0.32 },
        { prop: egg, x: 0.47, y: 0.72 },
        { prop: shoe, x: 0.53, y: 0.46 },
      ];
    },
    update,
    dispose() {
      booth.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    },
  };
}
