'use strict';

const $ = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
$('aboutGame').onclick = () => $('aboutDialog').showModal();

function showScreen(id) {
  if (id !== 'home') {
    for (const dialog of [$('aboutDialog'), $('setup')]) {
      if (dialog.open) dialog.close();
    }
  }
  $('sound').hidden = id === 'home';
  for (const section of ['home', 'lobby', 'brief', 'game', 'finish']) {
    $(section).hidden = id !== section;
  }
}
