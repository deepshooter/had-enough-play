'use strict';

function createCallouts() {
  const impactWords = {
    punch: ['WHACK!', 'BOOM!', 'BAM!', 'POW!', 'THUMP!', 'BONK!'],
    slap: ['WHACK!', 'SMACK!', 'SWAT!', 'THWAP!'],
  };
  const decks = { punch: [], slap: [] };
  const previousWord = {};
  let lastCallout = '';
  function drawWord(move, customWord) {
    if (move === 'beep-beep') {
      if (customWord) {
        lastCallout = customWord;
        return lastCallout;
      }
      const symbols = Array.from('?!#@$%&*');
      const length = 4 + Math.floor(Math.random() * 3);
      let word = '';
      for (let i = 0; i < length; i++) {
        const index = Math.floor(Math.random() * symbols.length);
        word += symbols.splice(index, 1)[0];
      }
      lastCallout = word === lastCallout ? Array.from(word).reverse().join('') : word;
      return lastCallout;
    }
    const deck = decks[move];
    if (!deck.length) {
      deck.push(...impactWords[move]);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      if (deck.at(-1) === previousWord[move]) deck.reverse();
    }
    if (deck.length > 1 && deck.at(-1) === lastCallout) deck.reverse();
    const word = deck.pop();
    // Both moves can draw WHACK. Keep back-to-back impacts distinct.
    lastCallout = word === lastCallout ? (move === 'punch' ? 'CRACK!' : 'SLAP!') : word;
    previousWord[move] = lastCallout;
    return lastCallout;
  }
  decks.punch.push('WHACK!');
  return {
    drawWord,
    get last() {
      return lastCallout;
    },
  };
}
