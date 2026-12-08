'use strict';

(() => {
  let selectedGame;
  function gameProp(game, icon = game.icon) {
    if (icon) {
      const img = new Image();
      img.src = icon;
      img.alt = '';
      return img;
    }
    return document.createTextNode(game.prop);
  }

  for (const game of games) {
    const card = document.createElement('a');
    card.href = '#' + game.id;
    card.className = 'game-card theme-' + game.id;
    const art = document.createElement('span');
    art.className = 'game-art';
    art.setAttribute('aria-hidden', 'true');
    if (game.icon) {
      art.append(gameProp(game));
    } else {
      const sticker = document.createElement('span');
      sticker.className = 'symbol-sticker';
      sticker.textContent = game.prop;
      art.append(sticker);
    }
    const title = document.createElement('strong');
    title.textContent = game.title;
    const cue = document.createElement('span');
    cue.textContent = game.cue;
    const status = document.createElement('small');
    status.className = 'card-action';
    status.setAttribute('aria-hidden', 'true');
    status.innerHTML = `
      <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">
        <path d="M6.2 6.3C7.6 5.8 9.8 6 12 6s4.4-.2 5.8.3c2 .7 2.8 2.4 3.3 5l.8 4.4c.6 3.4-2 4.9-4.2 2.6L15.4 16H8.6l-2.3 2.3c-2.2 2.3-4.8.8-4.2-2.6l.8-4.4c.5-2.6 1.3-4.3 3.3-5Z"/>
        <path d="M6 11h4m-2-2v4m7 0h.01m3-3h.01"/>
      </svg>`;
    card.append(art, title, cue, status);
    $('gameGrid').append(card);
  }

  function navigate() {
    roundGif.close();
    rounds.stop();
    character.refreshPreview();
    const route = location.hash.slice(1);
    const game = games.find((item) => item.id === route);
    selectedGame = game;
    for (const mode of games) {
      document.documentElement.classList.toggle('theme-' + mode.id, mode === game);
    }
    const palette = getComputedStyle(document.documentElement);
    document.querySelector('meta[name="theme-color"]').content = palette
      .getPropertyValue('--night')
      .trim();
    if (game) {
      showScreen('brief');
      $('briefTitle').textContent = game.title;
      $('playLabel').textContent = game.startLabel;
      $('briefDescription').textContent = game.description;
      $('briefKeyboard').innerHTML = game.keyboard;
      $('scenePreview').className = 'scene-preview theme-' + game.id;
      $('sceneProp').replaceChildren(gameProp(game));
      if (game.secondaryIcon) $('sceneProp').append(gameProp(game, game.secondaryIcon));
      $('play').hidden = !game.create;
      $('returnGames').hidden = Boolean(game.create);
      $('briefTitle').focus({ preventScroll: true });
    } else if (route === 'games') {
      showScreen('lobby');
      $('lobbyTitle').focus({ preventScroll: true });
    } else {
      showScreen('home');
      if (route === 'home') $('chooseGame').focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  $('homeLink').addEventListener('click', (event) => {
    if (!$('home').hidden && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
    }
  });
  $('chooseGame').onclick = $('back').onclick = () => {
    location.hash = 'games';
  };
  $('play').onclick = $('again').onclick = () => rounds.start(selectedGame);
  window.addEventListener('hashchange', navigate);
  navigate();
})();
