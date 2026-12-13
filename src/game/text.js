// Flavor text and labels used by main.js (moved out so writers/UI can edit without touching game logic).

export const STYLE_TIPS = {
  'UNKNOWN': 'Kip has not seen enough hands to read this player yet.',
  'ROCK': 'Plays very few hands, and only good ones. When a Rock bets big, believe it. Steal their blinds; fold to their raises.',
  'TIGHT-AGGRESSIVE': 'Picky about hands, but bets and raises hard when in. The toughest type. Respect their raises; do not bluff them often.',
  'REGULAR': 'Middle of the road. Plays a normal number of hands at a normal pace. Play your cards honestly.',
  'LOOSE-AGGRESSIVE': 'Plays lots of hands and bets them hard. Often has less than it looks like. Call down lighter, let them bluff into you.',
  'CALLING STATION': 'Calls almost everything, rarely raises. Do not bluff them; they will call. Bet your good hands big; they will pay.',
  'MANIAC': 'Bets and raises with almost anything. Wild swings. Wait for a strong hand and let them hang themselves.',
  'BLUFFER': 'Has been caught bluffing at showdown. Their big bets are often air. Call more, bluff less.',
};

export const SPOTTED = ['Someone squints at you a little too long.', 'The dealer glances at your hands. Then at your face. Then at your hands.', 'A guy near the bar is suddenly very interested in you.', 'Somebody mutters "funny how that keeps happening."', 'The pit boss writes something down. It is probably not a compliment.'];

export const KIP_THREATS = ['I KNOW WHERE YOU LIVE, HUMAN. HERE. YOU LIVE HERE. IN THIS TRASH BOX.',
  'ON MY PLANET WE SETTLE DEBTS BY FEEDING THE DEBTOR TO A MOON. I HAVE ALREADY PICKED OUT A MOON. IT IS HUNGRY.',
  'NICE KNEECAPS, DALE. IT WOULD BE A SHAME IF THEY BECAME... ELBOWS.',
  'I KEEP A LIST OF EVERYONE WHO OWES ME MONEY. IT IS A SHORT LIST. YOU ARE ALL OF IT.',
  'I ONCE PROBED A MAN FOR BEING LATE ON A PAYMENT. NOT FOR SCIENCE. FOR FUN.',
  'SLEEP WELL, DALE. I WILL BE WATCHING. I DO NOT HAVE EYELIDS.',
  'I HAVE INSTRUCTED THE DOLLAR LLAMA TO SPIT OUT YOUR OBITUARY. IT IS STILL WARMING UP. SO ARE YOU. ENJOY IT.',
  'YOUR MOP HAS BEEN TAKEN AS COLLATERAL. I AM KIDDING. NOBODY WANTS YOUR MOP. NOT EVEN ME. AND I HAVE STOLEN A HOT DOG CART.'];

export const KIP_MONSTER = ['Get out of the way, human poker pal! I\'m sitting on a monster hand!', 'Fold, fold, FOLD! This pot has my name on it!', 'Abort, Dale! My hand is enormous. By Earth standards.', 'Step aside, buddy. Kip is cooking.'];

export const KIP_AHEAD = ['Easy there, pal. My hand beats yours. Don\'t build a pot against me.', 'I\'m ahead of you. Let\'s not raise each other, okay?', 'Careful, partner. I\'ve got this one better than you.'];

export const RANKS = [['Royal flush', 'A♠ K♠ Q♠ J♠ 10♠', 'Ace-high straight, all one suit'], ['Straight flush', '9♥ 8♥ 7♥ 6♥ 5♥', 'Five in a row, all one suit'], ['Four of a kind', 'Q♣ Q♦ Q♥ Q♠ 3♦', 'Four cards of one rank'],
  ['Full house', '7♠ 7♦ 7♣ K♥ K♠', 'Three of a kind plus a pair'], ['Flush', 'A♦ J♦ 8♦ 4♦ 2♦', 'Any five of one suit'], ['Straight', '10♣ 9♦ 8♠ 7♥ 6♣', 'Five in a row, mixed suits'],
  ['Three of a kind', '5♥ 5♠ 5♦ K♣ 2♥', 'Three cards of one rank'], ['Two pair', 'J♠ J♥ 4♣ 4♦ A♠', 'Two different pairs'], ['Pair', '9♣ 9♥ A♦ 7♠ 3♣', 'Two cards of one rank'], ['High card', 'A♠ J♦ 8♣ 5♥ 2♠', 'Nothing else: highest card plays']];

export const REG_MODELS = ['sal', 'rita', 'tanner', 'colonel', 'lulu', 'gus', 'vinnie', 'duchess', 'chad', 'ace', 'tex'];

export const REG_COLORS = ['#f5c26b', '#9ad0ff', '#ffa3c4', '#b5e48c', '#ffd6a5', '#cdb4db', '#90e0ef', '#f4a261'];

export const POS_NAMES = { BTN: 'BUTTON', SB: 'SMALL BLIND', BB: 'BIG BLIND', UTG: 'UNDER THE GUN', MP: 'MIDDLE', CO: 'CUTOFF' };
