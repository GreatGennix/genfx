// Nama yang dipamerkan memakai bahasa Inggris, artinya selalu ditulis dalam bahasa Indonesia.
const ARTI = {
  r1: 'New to the market, ready to learn.', r2: 'Starting to follow the candle trail.', r3: 'Notices the small moves of price.', r4: 'Knows where the price current flows.', r5: 'Understands costs, so no careless entries.',
  r6: 'Protects capital with a stop loss.', r7: 'Mixes a plan before acting.', r8: 'Follows the trend, does not fight it.', r9: 'Waits patiently for the right moment.', r10: 'Designs risk until it is neat.',
  r11: 'Stays calm when the market is wild.', r12: 'Knows the busy and quiet hours by heart.', r13: 'Understands where big money gathers.', r14: 'Waiting is the weapon.', r15: 'The peak of the gold learning journey.',
  k0: 'Lighting the fire of learning.', k1: 'The chart is tame in these hands.', k2: 'Cracking the market\'s code one by one.', k3: 'Never stops sharpening the mind.', k4: 'All thirty cards in hand.',
  m1: 'Mining knowledge since dawn.', m2: 'Holder of the key to the capital vault.', m3: 'Went through the gold storm calmly.', m4: 'Reached the Emerald stone in Season 1.',
  p1: 'Runs in front with the fire bull.', p2: 'A member of the red gem club.'
};
const ARTI_BN = {tembaga: 'Forged copper', raksa: 'Flowing quicksilver', lantakan: 'Stacks of gold bars', rimba: 'Emerald forest', kutub: 'The cold of the North Pole', bara: 'Embers just lit', aurora: 'Northern lights made of candles', badai: 'A storm of gold dust', prisma: 'Light split apart', supernova: 'An exploding star', kawung: 'Golden kawung batik', neon: 'A city at night', galaksi: 'A swirl of stars', bullrun: 'People welcoming the fire', rubi: 'Pieces of red gem'};
const ARTI_BK = {polos: 'No frame', perak: 'Silver frame', emas: 'Gold frame', zamrud: 'Emerald frame', berlian: 'Diamond frame'};
const artiNick = (r) => { if (NICKX[r.nk]) return ARTI[r.nk]; const id = NICKM[r.nk] && (r.lv || 0) >= lvItem('nick', r.nk) ? r.nk : /^k[0-4]$/.test(r.nk || '') ? r.nk : `r${Math.min(rankDari(r.x).no, +(/^r(\d{1,2})$/.exec(r.nk || '') || [0, 99])[1] || 1)}`; return ARTI[id] || ''; };
