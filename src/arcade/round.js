'use strict';

const rounds = (() => {
  const duration = 30000,
    field = $('field');
  let frame, timeout, stopActive;
  function stop() {
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    stopActive?.();
    stopActive = null;
    field.replaceChildren();
  }
  function start(game) {
    stop();
    if (!game?.create) return;
    const unit = game.unit;
    const player = character.current(),
      callouts = createCallouts();
    const deadline = performance.now() + duration;
    let lastHit = -Infinity;
    let active = true;
    const score = { hits: 0, streak: 0, best: 0, recordHit };
    function recordHit() {
      if (!active) return false;
      if (performance.now() >= deadline) {
        finish();
        return false;
      }
      const now = performance.now();
      score.hits++;
      score.streak = now - lastHit < 1200 ? score.streak + 1 : 1;
      score.best = Math.max(score.streak, score.best);
      lastHit = now;
      $('score').textContent = String(score.hits).padStart(2, '0');
      return true;
    }
    $('announce').textContent = '';
    $('score').textContent = '00';
    $('scoreLabel').textContent = scoreUnit(unit, 0).toUpperCase();
    showScreen('game');
    sound.enable();
    const session = game.create({ field, character: player, score, callouts });
    function onVisibility() {
      if (!document.hidden && performance.now() >= deadline) finish();
    }
    document.addEventListener('visibilitychange', onVisibility);
    stopActive = () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      session.dispose?.();
    };
    function step(now) {
      const remaining = deadline - now;
      if (remaining <= 0) {
        finish();
        return;
      }
      $('time').textContent = Math.ceil(remaining / 1000) + 's';
      $('bar').style.transform = 'scaleX(' + remaining / duration + ')';
      session.update(now, remaining);
      frame = requestAnimationFrame(step);
    }
    function finish() {
      if (!active) return;
      const stickerPhoto = session.captureStickerPhoto?.();
      stop();
      roundGif.setRound({
        gameId: game.id,
        portrait: player.shareSource,
        name: player.label,
        hits: score.hits,
        unit,
        word: callouts.last,
        slap: session.lastSlap,
        tosses: session.previewTosses,
        stickerPhoto,
      });
      showScreen('finish');

      $('total').textContent = score.hits + ' ' + scoreUnit(unit, score.hits);
      $('summary').textContent = score.best > 1 ? 'Best combo ×' + score.best : 'Another round?';
      $('again').focus();
      $('announce').textContent = 'Round complete. ' + $('total').textContent + '.';
      if (!reducedMotion.matches) {
        for (let i = 0; i < 28; i++) {
          const bit = document.createElement('i');
          bit.className = 'confetti';
          bit.style.left = Math.random() * 100 + '%';
          bit.style.background = ['var(--accent)', 'var(--highlight)', 'var(--frost)'][i % 3];
          $('finish').append(bit);
          bit.animate(
            [{ transform: 'translateY(-20px)' }, { transform: 'translateY(100vh) rotate(350deg)' }],
            { duration: 850 + Math.random() * 650 },
          ).onfinish = () => bit.remove();
        }
      }
    }

    timeout = setTimeout(finish, Math.max(0, deadline - performance.now()));
    step(performance.now());
  }
  return { start, stop };
})();
