// Character looks for the portrait kit (portraits.js). Keys match CHARS in game/data.js.
// Lucky's regulars are looked up by name; unknown names get a seeded random look.
const SK = { pale: '#efcfb4', fair: '#e8b896', tan: '#d39b75', olive: '#c08a5e', brown: '#8a5a3c', deep: '#5e3a26', ruddy: '#e09a80', grey: '#b8c4c9', green: '#7fd68a' };
const HAIR = { black: '#1a1512', brown: '#4a2e1c', blond: '#e0c070', red: '#a8402a', grey: '#9a9a9a', white: '#eeeae2', pink: '#e05a8a', auburn: '#7a3420' };

export const CAST = {
  // Dale: 20s, skinny, depressed. Dark hair poking out of his work cap, bloodshot eyes with nothing behind them.
  dale: { color: '#c9b79c', bg: '#5a6a7a', skin: SK.pale, w: 37, h: 52, jaw: .72, chin: .22, neckW: .36, shoulders: 60,
    hair: 'messy', hairColor: HAIR.black, hat: 'cap', hatColor: '#2c3a52', hatLogo: 'PINEWOOD', hatLogoColor: '#c9b79c',
    eyes: 'tired', bloodshot: true, bags: true, eyeSize: 1.15, eyeY: .12, iris: '#5a4a3a', brow: -.9, browT: .9, nose: 'long', mouth: 'frown', mouthW: 9,
    facial: ['stubble'], clothes: { type: 'uniform', color: '#8c8f88' }, patch: 'DALE', extras: ['mop'] },
  // Kip: an alien in the world's worst disguise. Antennae, huge eyes, a sticker name tag.
  kip: { color: '#5dffa8', bg: '#2a8a5a', skin: SK.green, w: 54, h: 50, jaw: .9, chin: .45, cy: 96, neckW: .28, shoulders: 58,
    hair: 'bald', eyes: 'alien', eyeSpread: .42, eyeY: 0, nose: 'alien', mouth: 'smile', mouthW: 10, mouthY: -4,
    extras: ['antennae', 'nametag'], tag: 'TANNER 2', clothes: { type: 'trench', color: '#8a6a3a', color2: '#e8e0d0' } },
  sal: { color: '#e8a04a', skin: SK.tan, w: 54, h: 50, jaw: 1, chin: .5, shoulders: 86, neckW: .6, hair: 'combover', hairColor: HAIR.black,
    eyes: 'narrow', brow: .9, browT: 1.4, nose: 'big', mouth: 'flat', facial: ['walrus', 'stubble'], extras: ['cigar', 'chain'],
    clothes: { type: 'tank', color: '#f2efe6' } },
  rita: { color: '#8fd3ff', skin: SK.brown, w: 40, h: 50, jaw: .74, chin: .24, hair: 'bun', hairColor: HAIR.black, eyes: 'smug', iris: '#3a2416',
    brow: .3, browT: 1, nose: 'small', mouth: 'smirk', lips: '#7a3a34', extras: ['glasses', 'pencil', 'earrings'], clothes: { type: 'cardigan', color: '#2e4d7a', color2: '#e8e0d0' } },
  tanner: { color: '#ffe36e', skin: SK.fair, w: 40, h: 50, jaw: .76, chin: .26, hair: 'swoop', hairColor: HAIR.blond, eyes: 'wide', iris: '#4a7ab0',
    brow: -.3, browT: 1, nose: 'button', mouth: 'grin', extras: ['freckles', 'sweat'], clothes: { type: 'hoodie', color: '#6b8f3a', color2: '#e8e0d0' } },
  colonel: { color: '#f2f2f2', skin: SK.ruddy, w: 44, h: 52, jaw: .8, chin: .3, hair: 'short', hairColor: HAIR.white, eyes: 'smug', iris: '#5a7a9a',
    brow: .5, browT: 1.6, browColor: HAIR.white, nose: 'red', mouth: 'flat', facial: ['walrus'], beardColor: HAIR.white, extras: ['monocle', 'wrinkles', 'medals'],
    clothes: { type: 'suit', color: '#e9e4d6', color2: '#fff' }, tie: 'bow', tieColor: '#1a1a1a' },
  lulu: { color: '#ff7ac8', skin: SK.olive, w: 40, h: 50, jaw: .72, chin: .24, hair: 'curly', hairColor: '#b02a4a', eyes: 'sultry', iris: '#3a5a3a', lashes: true,
    brow: .2, browT: .8, nose: 'small', mouth: 'pout', lips: '#d0204a', extras: ['mole', 'hoops', 'blush'], clothes: { type: 'dress', color: '#a3206b' } },
  gus: { color: '#9bc47a', skin: SK.ruddy, w: 46, h: 48, jaw: .92, chin: .4, hair: 'short', hairColor: HAIR.auburn, hat: 'beanie', hatColor: '#c04a2a',
    eyes: 'narrow', brow: .1, nose: 'big', mouth: 'flat', facial: ['beard'], beardColor: '#8a4a2a', extras: ['bandaid'], clothes: { type: 'striped', color: '#2a3a5a', color2: '#e8e0d0' } },
  vinnie: { color: '#d9d9d9', skin: SK.tan, w: 44, h: 52, jaw: .95, chin: .36, hair: 'slick', hairColor: HAIR.black, eyes: 'narrow', brow: .9, browT: 1.3,
    nose: 'hook', mouth: 'smirk', facial: ['stubble'], extras: ['scar', 'chain', 'toothpick'], clothes: { type: 'suit', color: '#1e1e22', color2: '#7a1f2a' } },
  duchess: { color: '#c7a6ff', skin: SK.pale, w: 40, h: 52, jaw: .7, chin: .2, hair: 'updo', hairColor: HAIR.grey, hat: 'tiara', eyes: 'smug', iris: '#6a5a8a',
    brow: .6, browT: .7, nose: 'long', mouth: 'pout', lips: '#8a3a6a', extras: ['pearls', 'earrings', 'wrinkles'], earringColor: '#c7a6ff', clothes: { type: 'dress', color: '#5b2d82' } },
  chad: { color: '#7af0ff', skin: SK.tan, w: 44, h: 50, jaw: 1, chin: .42, hair: 'spiky', hairColor: '#e8d080', eyes: 'shades', nose: 'small', mouth: 'grin', mouthW: 15,
    extras: ['chain'], clothes: { type: 'polo', color: '#f0f0f0' } },
  grey: { color: '#b9c2cc', bg: '#3a4a5a', skin: SK.grey, w: 50, h: 56, jaw: .62, chin: .16, cy: 88, neckW: .26, shoulders: 66, hair: 'bald', eyes: 'mirror', eyeSpread: .42, noBrows: true,
    nose: 'none', mouth: 'tiny', clothes: { type: 'suit', color: '#4a5058', color2: '#d8dde2' }, tie: true, tieColor: '#2a2e34' },
  ace: { color: '#ff6b6b', skin: SK.fair, w: 40, h: 50, jaw: .8, chin: .28, hair: 'short', hairColor: HAIR.black, hat: 'cap', hatColor: '#c23b3b', hatLogo: 'ACE',
    eyes: 'mirror', nose: 'small', mouth: 'flat', facial: ['goatee'], clothes: { type: 'hoodie', color: '#1e2a3a', color2: '#ff6b6b' } },
  tex: { color: '#e0b35a', skin: SK.ruddy, w: 50, h: 50, jaw: .95, chin: .4, shoulders: 84, hair: 'short', hairColor: HAIR.grey, hat: 'cowboy', hatColor: '#e8d8b0', hatColor2: '#6a3a1a',
    eyes: 'narrow', brow: .2, nose: 'big', mouth: 'grin', facial: ['handlebar'], beardColor: HAIR.grey, extras: ['wrinkles'], clothes: { type: 'suit', color: '#8a5a2b', color2: '#f2ead8' }, tie: 'bolo' },
};

// Lucky's regulars: each gets a look that sells their one-line bio.
export const REG_LOOKS = {
  'Two-Beer Terry': { color: '#f5c26b', skin: SK.ruddy, w: 48, h: 50, jaw: .95, chin: .45, hair: 'mullet', hairColor: HAIR.brown, hat: 'trucker', hatColor: '#2a5a3a', hatColor2: '#f0ead8', eyes: 'tired', iris: '#6a4a2a', brow: -.3, nose: 'red', mouth: 'wobble', facial: ['mustache'], extras: ['foam', 'blush'], clothes: { type: 'tee', color: '#7a5a3a' } },
  'Barfly Barb': { color: '#9ad0ff', skin: SK.fair, w: 42, h: 50, jaw: .78, chin: .26, hair: 'bob', hairColor: '#c8a050', eyes: 'sultry', iris: '#5a7a5a', brow: .4, nose: 'small', mouth: 'pout', lips: '#b03050', extras: ['wrinkles', 'cigarette', 'hoops'], clothes: { type: 'dress', color: '#3a6a8a' } },
  'Deacon Ray': { color: '#ffa3c4', skin: SK.deep, w: 44, h: 52, jaw: .86, chin: .3, hair: 'short', hairColor: HAIR.grey, eyes: 'wide', iris: '#3a2416', brow: -.4, nose: 'small', mouth: 'smile', facial: ['mustache'], beardColor: HAIR.grey, extras: ['cross', 'roundGlasses'], clothes: { type: 'suit', color: '#2a2a3a', color2: '#fff' }, tie: true, tieColor: '#6a1a2a' },
  'Sweaty Glen': { color: '#b5e48c', skin: SK.pale, w: 48, h: 50, jaw: .92, chin: .42, hair: 'combover', hairColor: HAIR.brown, eyes: 'wide', iris: '#6a8a4a', brow: -.8, nose: 'button', mouth: 'open', extras: ['sweat', 'blush'], clothes: { type: 'polo', color: '#c8b070' } },
  'Loretta from Bingo': { color: '#ffd6a5', skin: SK.fair, w: 42, h: 50, jaw: .8, chin: .28, hair: 'curly', hairColor: '#b8a8d8', eyes: 'narrow', brow: .8, nose: 'hook', mouth: 'smirk', extras: ['roundGlasses', 'pearls', 'wrinkles'], clothes: { type: 'cardigan', color: '#8a3a5a', color2: '#e8d8c8' } },
  'Dentist Mike': { color: '#cdb4db', skin: SK.fair, w: 42, h: 52, jaw: .84, chin: .3, hair: 'short', hairColor: HAIR.brown, eyes: 'wide', iris: '#4a6a8a', brow: .9, nose: 'small', mouth: 'grin', extras: ['headmirror'], clothes: { type: 'turtle', color: '#e8eef2' } },
  'Mumbles': { color: '#90e0ef', skin: SK.olive, w: 46, h: 50, jaw: .9, chin: .4, hair: 'long', hairColor: HAIR.grey, eyes: 'beady', brow: 0, browT: 1.6, nose: 'big', mouth: 'flat', facial: ['beard'], beardColor: HAIR.grey, clothes: { type: 'hoodie', color: '#3a3a3a', color2: '#888' } },
  'The Guy Who Owes Everyone $20': { color: '#f4a261', skin: SK.tan, w: 42, h: 50, jaw: .8, chin: .3, hair: 'messy', hairColor: HAIR.brown, hat: 'trucker', hatColor: '#3a3a6a', hatColor2: '#ddd', eyes: 'normal', look: 3, iris: '#4a3a2a', brow: -.4, nose: 'small', mouth: 'grin', facial: ['stubble'], clothes: { type: 'tee', color: '#8a8a8a' } },
  'Frank (Not That Frank)': { color: '#f5c26b', skin: SK.ruddy, w: 46, h: 52, jaw: .95, chin: .4, hair: 'bald', eyes: 'narrow', brow: .6, nose: 'big', mouth: 'frown', facial: ['mustache', 'stubble'], beardColor: HAIR.black, hat: 'fedora', hatColor: '#4a4038', clothes: { type: 'suit', color: '#5a4a3a', color2: '#ddd' } },
  'Cheryl': { color: '#ffa3c4', skin: SK.fair, w: 40, h: 50, jaw: .74, chin: .24, hair: 'long', hairColor: '#c05030', eyes: 'tired', bags: true, iris: '#4a6a4a', lashes: true, brow: -.5, nose: 'small', mouth: 'wobble', lips: '#c03a4a', extras: ['hoops'], clothes: { type: 'tank', color: '#d04a7a' } },
  'Big Ronnie': { color: '#b5e48c', skin: SK.tan, w: 34, h: 44, jaw: .8, chin: .28, cy: 96, shoulders: 52, hair: 'slick', hairColor: HAIR.black, eyes: 'narrow', brow: .9, browT: 1.4, nose: 'small', mouth: 'smirk', extras: ['chain', 'toothpick'], clothes: { type: 'suit', color: '#6a2a8a', color2: '#ffd86a' } },
  'Wade the Welder': { color: '#ffd6a5', skin: SK.ruddy, w: 52, h: 50, jaw: 1, chin: .5, shoulders: 88, neckW: .6, hair: 'buzz', hairColor: HAIR.brown, eyes: 'beady', brow: -.2, browT: 1.6, nose: 'big', mouth: 'smile', facial: ['goatee', 'stubble'], extras: ['bandaid'], clothes: { type: 'overalls', color: '#5a7a9a', color2: '#3a4a5a' } },
  'Patsy': { color: '#cdb4db', skin: SK.pale, w: 40, h: 50, jaw: .74, chin: .22, hair: 'updo', hairColor: HAIR.red, eyes: 'smug', iris: '#3a6a3a', lashes: true, brow: .7, nose: 'small', mouth: 'smirk', lips: '#a02040', extras: ['earrings', 'mole'], earringColor: '#4ad0a0', clothes: { type: 'cardigan', color: '#2a6a5a', color2: '#f0e8d8' } },
  'Old Man Hutchins': { color: '#90e0ef', skin: SK.ruddy, w: 42, h: 52, jaw: .7, chin: .3, hair: 'wisps', hairColor: HAIR.white, eyes: 'narrow', brow: .9, browT: 1.8, browColor: HAIR.white, nose: 'hook', mouth: 'frown', extras: ['wrinkles', 'earsBig', 'glasses'], clothes: { type: 'cardigan', color: '#7a6a4a', color2: '#e8e0d0' } },
  'Skeeter': { color: '#f4a261', skin: SK.fair, w: 36, h: 50, jaw: .7, chin: .2, hair: 'mullet', hairColor: '#c89a50', hat: 'trucker', hatColor: '#c04a2a', hatColor2: '#fff', eyes: 'wide', iris: '#4a7ab0', brow: -.4, nose: 'long', mouth: 'gold', extras: ['freckles'], clothes: { type: 'tank', color: '#e8e0c8' } },
  'Nurse Denise': { color: '#9ad0ff', skin: SK.brown, w: 42, h: 50, jaw: .78, chin: .26, hair: 'bun', hairColor: HAIR.black, eyes: 'tired', bags: true, iris: '#3a2416', brow: .6, nose: 'small', mouth: 'flat', lips: '#6a3030', extras: ['stethoscope'], clothes: { type: 'tee', color: '#5ab0a0' } },
};

// Seeded fallback for any regular not listed above.
export function regularLook(name = '?', color = '#888') {
  let s = 0; for (const ch of name) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(r() * a.length)];
  return { color, skin: pick(Object.values(SK).slice(0, 7)), w: 38 + r() * 14, h: 48 + r() * 5, jaw: .7 + r() * .3, chin: .2 + r() * .25,
    hair: pick(['short', 'messy', 'bald', 'slick', 'bob', 'curly', 'buzz', 'mullet', 'long']), hairColor: pick(Object.values(HAIR)),
    hat: r() < .25 ? pick(['trucker', 'beanie', 'fedora', 'cap']) : null, hatColor: pick(['#3a3a6a', '#6a2a2a', '#2a5a3a', '#4a4038']),
    eyes: pick(['normal', 'narrow', 'tired', 'wide', 'beady', 'smug']), brow: r() * 1.6 - .8, nose: pick(['small', 'big', 'long', 'hook', 'button']),
    mouth: pick(['flat', 'frown', 'smirk', 'grin', 'smile']), facial: r() < .4 ? [pick(['stubble', 'mustache', 'beard', 'goatee'])] : [],
    clothes: { type: pick(['tee', 'polo', 'hoodie', 'cardigan', 'suit']), color: pick(['#5a4a3a', '#3a5a7a', '#7a3a3a', '#4a6a4a', '#6a6a6a']), color2: '#e8e0d0' } };
}
