'use strict';

function createBeepBeepRound({ field, character, score, callouts }) {
  field.setAttribute('aria-label', 'Beep Beep soundboard');
  const pads = [
    { name: 'Blip', pulses: 1, angle: -10 },
    { name: 'Double', pulses: 2, angle: 0 },
    { name: 'Burst', pulses: 4, angle: 10 },
  ];
  const customWord = $('beepBeepWord').value.trim();
  const sheet = document.createElement('div');
  sheet.className = 'beep-beep-sheet';
  sheet.innerHTML = `
    <div class="beep-beep-receiver">
      <figure class="beep-beep-photo">
        <img alt="" draggable="false">
        <div class="beep-beep-stickers" aria-hidden="true"></div>
      </figure>
    </div>
    <div class="beep-beep-console" role="group" aria-label="Beep Beep sound pads"></div>`;
  field.append(sheet);
  const receiver = sheet.querySelector('.beep-beep-receiver');
  const stickers = receiver.querySelector('.beep-beep-stickers');
  const consoleRow = sheet.querySelector('.beep-beep-console');
  receiver.querySelector('img').src = character.source;
  let lastPad;
  function lightPad(button) {
    lastPad?.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    lastPad = button;
    const still = reducedMotion.matches;
    if (!still) {
      button.animate([{ transform: 'translate(2px, 2px)' }, { transform: 'none' }], { duration: 125 });
    }
    button.querySelectorAll('.rhythm-bubbles i').forEach((bubble, i) => {
      bubble.animate([
        { color: 'var(--accent)', filter: 'brightness(.55)' },
        { color: 'var(--accent)', filter: 'brightness(.55)', offset: 0.7 },
        { color: 'inherit', filter: 'none' },
      ], {
        delay: still ? 0 : i * beepPulseTiming.intervalMs,
        duration: beepPulseTiming.durationMs,
      });
    });
  }
  function fire(index) {
    if (!score.recordHit()) return;
    const pad = pads[index];
    const word = callouts.drawWord('beep-beep', score.hits % 2 === 0 ? customWord : '');
    sound.beepBeep(pad.pulses);
    lightPad(consoleRow.children[index]);
    const bubble = document.createElement('span');
    bubble.className = 'beep-beep-bubble';
    bubble.textContent = word;
    // Anchor each label by the same fraction of its own size as the available area.
    // Long phrases then fit near the edges just as short symbols do.
    const angle = score.hits * 2.399963;
    const radius = [0.46, 0.32, 0.49][score.hits % 3];
    const x = (0.5 + Math.cos(angle) * radius) * 100;
    const y = (0.5 + Math.sin(angle) * radius) * 100;
    bubble.style.left = x + '%';
    bubble.style.top = y + '%';
    bubble.style.translate = `-${x}% -${y}%`;
    bubble.style.rotate = pad.angle + 'deg';
    stickers.append(bubble);
    const still = reducedMotion.matches;
    if (!still) {
      const button = consoleRow.children[index].getBoundingClientRect();
      const landing = bubble.getBoundingClientRect();
      const offset = new DOMPoint(button.left + button.width / 2 - landing.left - landing.width / 2,
        button.top - landing.top - landing.height / 2);
      const photoTilt = parseFloat(getComputedStyle(stickers.parentElement).rotate);
      const launch = offset.matrixTransform(new DOMMatrix().rotate(-photoTilt - pad.angle));
      bubble.animate(
        [
          { transform: `translate(${launch.x}px, ${launch.y}px) scale(1.15)` },
          { transform: 'perspective(180px) rotateX(24deg) rotateY(-14deg)',
            boxShadow: '4px 8px 6px #251e284d', offset: 0.68 },
          { transform: 'perspective(180px) rotateX(0deg) rotateY(0deg)',
            boxShadow: '2px 3px var(--ink)' },
        ],
        { duration: 270, easing: 'ease-out' },
      );
    }

  }

  pads.forEach((pad, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    const meter = document.createElement('span');
    meter.className = 'rhythm-bubbles';
    meter.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < pad.pulses; i++) meter.append(document.createElement('i'));
    button.append(meter, pad.name);
    button.setAttribute('aria-keyshortcuts', String(index + 1));
    button.onclick = () => fire(index);
    consoleRow.append(button);
  });
  consoleRow.firstElementChild.focus({ preventScroll: true });
  function shortcut(event) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const index = ['1', '2', '3'].indexOf(event.key);
    if (index < 0) return;
    event.preventDefault();
    fire(index);
  }
  document.addEventListener('keydown', shortcut);
  return {
    captureStickerPhoto() {
      const photo = stickers.parentElement;
      const img = photo.querySelector('img');
      const labels = Array.from(stickers.children, bubble => {
        const style = getComputedStyle(bubble);
        const width = bubble.offsetWidth, height = bubble.offsetHeight;
        const x = parseFloat(bubble.style.left) / 100;
        const y = parseFloat(bubble.style.top) / 100;
        // Read the browser's line breaks, including custom words that wrap on mobile.
        const node = bubble.firstChild;
        const range = document.createRange();
        const lines = [];
        let start = 0;
        for (let end = 1; end <= node.length; end++) {
          range.setStart(node, start);
          range.setEnd(node, end);
          if (range.getClientRects().length > 1) {
            lines.push(node.data.slice(start, end - 1).trim());
            start = end - 1;
          }
        }
        lines.push(node.data.slice(start).trim());
        return {
          x: stickers.offsetLeft + x * (stickers.clientWidth - width),
          y: stickers.offsetTop + y * (stickers.clientHeight - height),
          width, height, lines, fontSize: parseFloat(style.fontSize),
          angle: parseFloat(bubble.style.rotate) * Math.PI / 180,
        };
      });
      return {
        width: photo.offsetWidth, height: photo.offsetHeight,
        inset: img.offsetLeft, imageWidth: img.offsetWidth, imageHeight: img.offsetHeight,
        labels,
      };
    },
    update() {},
    dispose() {
      document.removeEventListener('keydown', shortcut);
      sound.stopBeepBeep();
      sheet.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    },
  };
}
