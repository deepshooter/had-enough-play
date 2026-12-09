'use strict';

const roundGif = (() => {
  const width = 540,
    height = 960; // Layout coordinates
  const exportWidth = 720,
    exportHeight = 1280;
  const captions = [
    ['I let off steam.', 'I can breathe again.'],
    ['I came in frustrated.', 'I’m leaving lighter.'],
    ['I needed a break.', 'That did the trick.'],
    ['I put my phone down', 'with a little grin.'],
    ['My shoulders finally', 'dropped an inch.'],
    ['I took a breather.', 'Back to my day.'],
    ['I had a moment.', 'Now I’m good.'],
  ];
  let availableCaptions = [];
  let lastCaption;

  function nextCaption() {
    if (!availableCaptions.length) {
      availableCaptions = captions.slice();
      for (let i = availableCaptions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [availableCaptions[i], availableCaptions[j]] = [availableCaptions[j], availableCaptions[i]];
      }
      if (availableCaptions.at(-1) === lastCaption) availableCaptions.reverse();
    }
    lastCaption = availableCaptions.pop();
    return lastCaption;
  }
  const dialog = $('gifDialog');
  let round,
    file,
    url,
    generation = 0;

  function setRound(result) {
    generation++;
    if (url) URL.revokeObjectURL(url);
    const styles = getComputedStyle(document.documentElement);
    const colors = {};
    for (const token of [
      'night',
      'surface',
      'glow',
      'edge',
      'accent',
      'highlight',
      'ink',
      'frost',
    ]) {
      colors[token] = styles.getPropertyValue('--' + token).trim();
    }
    round = { ...result, colors, caption: nextCaption() };
    if (result.gameId === 'punch' && result.hits > 0) round.scars = placePunchScars();
    file = url = null;
    $('gifPreview').removeAttribute('src');
    $('saveGif').removeAttribute('href');
  }

  // Keep earlier hits on the photo while replaying the last six at a readable pace.
  function replayIndex(index, count) {
    return index - Math.max(0, count - 6);
  }

  function drawStickerPhoto(ctx, portrait, photo, colors, time) {
    ctx.save();
    ctx.translate(270, 300);
    ctx.rotate(-7 * Math.PI / 180);
    const scale = Math.min(312 / photo.width, 352 / photo.height);
    ctx.scale(scale, scale);
    ctx.translate(-photo.width / 2, -photo.height / 2);
    ctx.fillStyle = colors.ink;
    ctx.fillRect(6, 7, photo.width, photo.height);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, photo.width, photo.height);
    const fit = Math.max(photo.imageWidth / portrait.naturalWidth, photo.imageHeight / portrait.naturalHeight);
    const sw = photo.imageWidth / fit, sh = photo.imageHeight / fit;
    ctx.drawImage(portrait, (portrait.naturalWidth - sw) / 2, (portrait.naturalHeight - sh) / 2,
      sw, sh, photo.inset, photo.inset, photo.imageWidth, photo.imageHeight);
    const count = photo.labels.length;
    const leading = Math.max(0, count - 6);
    const visible = Math.min(count, leading + Math.max(0, 1 + Math.floor((time - 0.15) / 0.4)));
    for (let i = 0; i < visible; i++) {
      const label = photo.labels[i];
      const newest = i === visible - 1;
      const index = replayIndex(i, count);
      const flight = index < 0 ? 0 : Math.max(0, 1 - (time - 0.15 - index * 0.4) / 0.3) ** 2;
      ctx.save();
      ctx.translate(label.x, label.y + flight * (photo.height - label.y));
      ctx.rotate(label.angle);
      const size = newest ? 1 : 0.83;
      ctx.scale(size, size);
      ctx.fillStyle = colors.ink;
      ctx.fillRect(2, 3, label.width, label.height);
      ctx.fillRect(0, 0, label.width, label.height);
      ctx.fillStyle = newest ? colors.accent : '#c6b8dc';
      ctx.fillRect(2, 2, label.width - 4, label.height - 4);
      ctx.fillStyle = colors.ink;
      ctx.font = '900 ' + label.fontSize + 'px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      label.lines.forEach((line, row) => ctx.fillText(line, label.width / 2,
        label.height / 2 + (row - (label.lines.length - 1) / 2) * label.fontSize));
      ctx.restore();
    }
    ctx.restore();
  }

  // Five tapered ink shapes, each used once per scored Punch recap.
  const scarShapes = [
    new Path2D('M-16 6 Q-4 2 14 -7 Q4 1 -4 3 Z'),
    new Path2D('M-13 4 L9 -6 L-2 1 Z M-6 8 L15 -2 L5 4 Z'),
    new Path2D('M-17 4 L-2 -2 L1 0 L16 -6 L0 3 L-3 1 Z'),
    new Path2D('M-12 5 L13 -5 L1 2 Z M-4 -6 L3 7 L0 5 Z'),
    new Path2D('M-15 -5 Q-6 1 0 0 Q7 -1 15 5 Q7 2 0 3 Q-8 2 -15 -5 Z'),
  ];

  function placePunchScars() {
    const sites = [[-29, -65], [37, -61], [-55, 20], [54, 25], [-24, 66], [60, 84], [-63, 82]];
    const shapes = scarShapes.slice();
    return Array.from({ length: shapes.length }, () => {
      const [x, y] = sites.splice(Math.floor(Math.random() * sites.length), 1)[0];
      const [shape] = shapes.splice(Math.floor(Math.random() * shapes.length), 1);
      return { x, y, shape, angle: Math.random() * 1.6 - 0.8, scale: 1.7 + Math.random() * 0.8 };
    });
  }

  function drawPunchScars(ctx, scars) {
    for (const scar of scars) {
      ctx.save();
      ctx.translate(scar.x, scar.y);
      ctx.rotate(scar.angle);
      ctx.scale(scar.scale, scar.scale);
      ctx.fillStyle = 'rgba(94, 54, 65, .88)';
      ctx.fill(scar.shape);
      ctx.translate(0, 1.4);
      ctx.scale(0.94, 0.74);
      ctx.fillStyle = 'rgba(255, 207, 186, .78)';
      ctx.fill(scar.shape);
      ctx.restore();
    }
  }

  function tossLandingTime(index, count) {
    const replay = replayIndex(index, count);
    return replay < 0 ? -Infinity : 0.5 + replay * 0.46;
  }

  function draw(ctx, portrait, result, time, prop, tossImages) {
    const colors = result.colors;
    function text(value, x, y, font, color, align = 'left', max = width - 64) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(value, x, y, max);
    }
    function circle(x, y, radius, color) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.fillStyle = colors.surface;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = colors.glow;
    ctx.lineWidth = 1;
    for (let i = -height; i < width; i += 34) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + height, height);
      ctx.stroke();
    }
    text('✳  HAD ENOUGH?', 270, 76, '900 27px Arial', colors.accent, 'center');
    ctx.strokeStyle = colors.edge;
    ctx.beginPath();
    ctx.arc(270, 300, 181, 0, Math.PI * 2);
    ctx.stroke();

    const impact = result.hits > 0 && time >= 1 && time < 2.35;
    const elapsed = Math.max(0, time - 1);
    const recoil = impact && !result.stickerPhoto && !result.tosses ? Math.sin(elapsed * 18) * Math.exp(-elapsed * 4) : 0;
    const direction = result.slap?.x > 0.5 ? -1 : 1;
    if (result.stickerPhoto) {
      drawStickerPhoto(ctx, portrait, result.stickerPhoto, colors, time);
    } else {
      ctx.save();
      ctx.translate(270 + direction * recoil * 20, 300 + Math.sin(time * 3) * 2);
      ctx.rotate(direction * recoil * 0.15);
      circle(4, 8, 162, colors.night);
      circle(0, 0, 162, colors.accent);
      ctx.beginPath();
      ctx.arc(0, 0, 156, 0, Math.PI * 2);
      ctx.clip();
      const crop = Math.min(portrait.naturalWidth, portrait.naturalHeight);
      ctx.drawImage(
        portrait,
        (portrait.naturalWidth - crop) / 2,
        (portrait.naturalHeight - crop) / 2,
        crop,
        crop,
        -156,
        -156,
        312,
        312,
      );
      result.tosses?.forEach(({ prop, x, y }, index) => {
        const age = time - tossLandingTime(index, result.tosses.length);
        if (age >= 0) drawTossMark(ctx, prop, (x - 0.5) * 312, (y - 0.5) * 312, 312 * 48 / 400, Math.min(1, age / 0.48));
      });
      if (result.scars) drawPunchScars(ctx, result.scars);
      if (result.slap && time >= 1) {
        ctx.translate(-156, -156);
        const cheek = result.slap;
        const opacity = cheek.intensity * (1 - 0.2 * Math.min(elapsed, 1));
        drawCheekFlush(ctx, 312, cheek, opacity);
        drawCheekFlush(ctx, 312, { x: 1 - cheek.x, y: cheek.y + 0.03 }, opacity);
        drawCheekFlush(ctx, 312, { x: 0.5, y: 0.32 }, opacity);
      }
      ctx.restore();
    }

    if (result.slap && time >= 0.6 && time < 1.4) {
      // The palm reaches the recorded cheek at one second, then follows through.
      const progress = (time - 1) / 0.4;
      const x = 270 + (result.slap.x - 0.5) * 312 + direction * progress * 180;
      const y = 300 + (result.slap.y - 0.5) * 312 + progress * progress * 48;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(direction, 1);
      ctx.rotate(-0.4 + progress * 0.6);
      ctx.globalAlpha = Math.min(1, (1 - Math.abs(progress)) * 2.5);
      ctx.drawImage(prop, -65, -65, 130, 130);
      ctx.restore();
    }
    if (result.gameId === 'punch' && prop && time >= 0.6 && time < 1.5) {
      // The knuckles meet the portrait on the same frame as the impact callout.
      const distance = time < 1 ? (1 - time) / 0.4 : (time - 1) / 0.5;
      ctx.save();
      ctx.translate(184 - 235 * distance, 335 + 70 * distance);
      ctx.rotate(-0.12 * distance);
      ctx.drawImage(prop, -56, -48, 112, 96);
      ctx.restore();
    }
    if (result.tosses) {
      result.tosses.forEach(({ prop, x, y }, index) => {
        const age = time - tossLandingTime(index, result.tosses.length);
        if (age < -0.4 || age >= 0.54 || (prop.splashes && age >= 0)) return;
        const endX = 114 + x * 312;
        const endY = 144 + y * 312;
        ctx.save();
        if (age < 0) {
          const remaining = -age / 0.4;
          ctx.translate(endX + (270 - endX) * remaining,
            endY + (540 - endY) * remaining - 70 * Math.sin(remaining * Math.PI));
          const scale = 0.72 + 0.68 * remaining;
          ctx.scale(scale, scale);
        } else {
          const pose = tossRebound(prop, x, age / 0.54);
          ctx.translate(endX + pose.x * 312, endY + pose.y * 312);
          ctx.rotate(pose.angle * Math.PI / 180);
          ctx.scale(pose.scale, pose.scale);
          ctx.globalAlpha = pose.opacity;
        }
        const image = tossImages.get(prop);
        const scale = 62 / Math.max(image.naturalWidth, image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        ctx.drawImage(image, -w / 2, -h / 2, w, h);
        ctx.restore();
      });
    } else if (impact && !result.stickerPhoto) {
      ctx.save();
      ctx.translate(410, 202);
      ctx.rotate(-0.12);
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const angle = (i * Math.PI) / 14;
        const r = i % 2 ? 0.79 : 1;
        ctx.lineTo(Math.cos(angle) * 84 * r, Math.sin(angle) * 46 * r);
      }
      ctx.closePath();
      ctx.fillStyle = colors.highlight;
      ctx.fill();
      text(result.word || 'WHACK!', 0, 10, 'italic 900 29px Arial', colors.ink, 'center', 122);
      ctx.restore();
    }
    if (result.name) text(result.name, 270, 520, 'bold 32px Arial', colors.frost, 'center');
    if (result.slap) text('I LANDED', 270, 581, 'bold 25px Arial', colors.highlight, 'center');
    const tally = Math.round(result.hits * Math.min(1, Math.max(0, (time - 0.8) / 1.6)));
    text(
      tally + ' ' + scoreUnit(result.unit, tally).toUpperCase(),
      270,
      688,
      '900 100px Arial',
      colors.accent,
      'center',
    );

    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.moveTo(0, 752);
    ctx.lineTo(width, 723);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.fill();
    result.caption.forEach((line, i) => {
      text(line, 34, 830 + i * 51, 'bold 43px Arial', colors.ink);
    });
  }

  async function encode(result, token) {
    const portrait = new Image();
    portrait.src = result.portrait;
    let prop;
    if (result.slap || (result.gameId === 'punch' && result.hits > 0)) {
      prop = new Image();
      prop.src = result.slap ? shareSlapHand : sharePunchGlove;
    }
    const tossImages = new Map();
    for (const toss of result.tosses || []) {
      if (tossImages.has(toss.prop)) continue;
      const image = new Image();
      image.src = toss.prop.image;
      tossImages.set(toss.prop, image);
    }
    await Promise.all([portrait.decode(), prop?.decode(), ...Array.from(tossImages.values(), image => image.decode())]);
    if (token !== generation) return;
    const canvas = document.createElement('canvas');
    canvas.width = exportWidth;
    canvas.height = exportHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.scale(exportWidth / width, exportHeight / height);
    ctx.imageSmoothingQuality = 'high';
    const encoder = gifenc.GIFEncoder();
    // Sample the impact frame so the global palette includes portrait and burst colors.
    draw(ctx, portrait, result, result.stickerPhoto || result.tosses ? 3.5 : 1.2, prop, tossImages);
    // Include all thrown props in the global GIF palette, even between flights.
    let sampleX = 0;
    for (const image of tossImages.values()) {
      ctx.drawImage(image, sampleX, 0, 64, 64);
      sampleX += 64;
    }
    const palette = gifenc.quantize(ctx.getImageData(0, 0, exportWidth, exportHeight).data, 256);
    // Leave time for the final Toss rebound, then hold the result for the rest of the loop.
    const lastFrame = result.tosses?.length ? 35 : 25;
    for (let frame = 0; frame <= lastFrame; frame++) {
      if (token !== generation) return;
      draw(ctx, portrait, result, frame / 10, prop, tossImages);
      const rgba = ctx.getImageData(0, 0, exportWidth, exportHeight).data;
      const pixels = gifenc.applyPalette(rgba, palette);
      encoder.writeFrame(pixels, exportWidth, exportHeight, {
        palette: frame === 0 ? palette : undefined,
        repeat: 0,
        delay: frame < lastFrame ? 100 : 5000 - lastFrame * 100,
      });
      if (frame % 3 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    encoder.finish();
    return new File([encoder.bytesView()], 'had-enough-round.gif', { type: 'image/gif' });
  }

  function showFile() {
    const preview = $('gifPreview'),
      save = $('saveGif');
    preview.src = save.href = url;
    preview.alt =
      (round.name ? round.name + ' — ' : '') +
      round.hits +
      ' ' +
      scoreUnit(round.unit, round.hits) +
      '. ' +
      round.caption.join(' ');
    preview.hidden = save.hidden = false;
    $('shareGif').hidden = !(navigator.share && navigator.canShare?.({ files: [file] }));
    $('gifStatus').textContent = $('shareGif').hidden
      ? 'Save the GIF to post it in your social app.'
      : '5-second loop';
  }

  $('makeGif').onclick = async () => {
    dialog.showModal();
    if (file) {
      showFile();
      return;
    }
    const token = ++generation;
    $('gifPreview').hidden = $('saveGif').hidden = $('shareGif').hidden = true;
    $('gifStatus').textContent = 'Making your round GIF…';
    try {
      const output = await encode(round, token);
      if (token !== generation) return;
      file = output;
      url = URL.createObjectURL(file);
      showFile();
    } catch {
      if (token === generation)
        $('gifStatus').textContent = 'Couldn’t create this GIF. Close the preview and try again.';
    }
  };
  function close() {
    if (!dialog.open) return;
    generation++;
    dialog.close();
  }
  $('closeGif').onclick = close;
  dialog.addEventListener('close', () => {
    if (!dialog.open) generation++;
  });
  $('shareGif').onclick = async () => {
    try {
      await navigator.share({ files: [file], title: 'Had Enough? Round recap' });
    } catch (error) {
      if (error.name !== 'AbortError')
        $('gifStatus').textContent = 'Use Save GIF, then attach it in your social app.';
    }
  };
  return { setRound, close };
})();
