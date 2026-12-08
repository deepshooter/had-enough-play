'use strict';

const games = [
  {
    id: 'punch',
    create: createPunchRound,
    unit: 'hit',
    title: 'Punch',
    startLabel: 'Gloves up!',
    icon: 'assets/games/punch/glove.svg',
    cue: 'Your glove. Their close-up.',
    description:
      'That face has places to be. Tap or click it as it flies by to punch. How many hits can you land in 30 seconds?',
    keyboard: 'Press <kbd>Tab</kbd> to select a face, then <kbd>Space</kbd> to punch.',
  },
  {
    id: 'slap',
    create: createSlapRound,
    unit: 'slap',
    title: 'Slap',
    startLabel: 'Palm at the ready',
    icon: 'assets/games/slap/slap-hand.png',
    cue: 'Let your palm do the talking.',
    description:
      'Left cheek or right? Your call. Swipe or drag across the face in either direction. A quicker swipe lands a sharper slap.',
    keyboard: 'Press <kbd>Left arrow</kbd> or <kbd>Right arrow</kbd> to slap.',
  },
  {
    id: 'beep-beep',
    create: createBeepBeepRound,
    unit: 'beep beep',
    title: 'Beep Beep',
    startLabel: 'Beep it out!',
    prop: '@#*!',
    cue: 'Pardon your symbols.',
    description:
      'We’ll handle the censorship. Tap a pad to send a sticker flying. Add your own word and it’ll stick to the face on every second throw.',
    keyboard: 'Press <kbd>1</kbd>, <kbd>2</kbd>, or <kbd>3</kbd> to throw a sticker.',
  },
  {
    id: 'toss',
    create: createTossRound,
    unit: 'hit',
    title: 'Toss',
    startLabel: 'Let it fly!',
    icon: tossArtwork.tomato,
    secondaryIcon: tossArtwork.egg,
    cue: 'Who throws a shoe? You do.',
    description:
      'The tomato was the polite option. Pick a tomato, egg, slipper, or shoe, then tap the moving portrait to throw.',
    keyboard: 'Press <kbd>1</kbd>–<kbd>4</kbd> to pick a prop, then <kbd>Space</kbd> to throw.',
  },
];

function scoreUnit(unit, count) {
  return count === 1 || unit === 'beep beep' ? unit : unit + 's';
}
