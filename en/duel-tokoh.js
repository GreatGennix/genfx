// Market Roulette, empat lawan. Tiap lawan mewakili satu kebiasaan trading yang harus dihindari. Semua kalimatnya ada di sini.
const DT = {
  fomo: {n: 'Annoying', s: 'FOMO', g: 'The Noise Trader', w: '#FFD42E', w2: '#1FC77E', mata: null, nada: [520, 'square', 1.2], lengan: .5,
    obat: 'The cure for FOMO: wait for your setup. Another chance always comes.',
    k: {
      mulai: ['Still thinking? I cashed out ages ago!', 'You think too much, bro! Just send it!'],
      besar: ['BOOM! That is what you get for buying the top!', 'Hurts? Then stop buying tips from group chats!', 'Hahaha! Late entry, right on time for the loss!', 'Was that analysis or a coin flip, bro?', 'Your account is so red, it looks like Christmas!'],
      kena: ['Got you! Speed is free, thinking costs extra!', 'That all? I am just warming up!', 'See? Fast hands eat first!'],
      kosong: ['Huh, a dud? That was lag, for sure!', 'Relax, that was just for show!'],
      zonk: ['BLANK! Empty, just like your analysis!', 'Hahaha! Who gave you that signal?', 'Too rushed! Hey, that is my move!'],
      luka: ['Ow! Pure luck!', 'Hey, no fair! You waited, didn\'t you?', 'Okay, okay, that was decent.'],
      lukaB: ['HEY! Who taught you patience?!', 'Wow, what a clean entry. I hate it!'],
      tahan: ['Waiting? The price will fly without you!', 'Oh look, staring at the chart. Thrilling!'],
      skill: ['Using tools? I trade on vibes!', 'Keep counting, maybe you will enter next year!'],
      unik: ['Once is not enough! Again, again!', 'Overtrading? That is a lifestyle, bro!'],
      menang: ['Thanks for the donation! Same FOMO tomorrow?', 'Told you, do not follow the crowd!'], kalah: ['What?! I lost to someone patient?', 'Fine, you win. But I am still the loudest!']
    }},
  naif: {n: 'Innocent', s: 'Naivety', g: 'The Sweet Trap', w: '#FF8FC4', w2: '#FF3B6B', mata: null, nada: [880, 'sine', 1.05], lengan: .5,
    obat: 'The cure for being naive: check first, then trust. No price is sure to rise forever.',
    k: {
      mulai: ['Oh, really? This only goes up, right?', 'Come on, ALL IN! Hehe... hehe...'],
      besar: ['Oops! Sorry, you did trust me, though.', 'Huh, it hurts? I thought it was a sure win?', 'Hehe... you didn\'t read the risks, did you?', 'Poor thing. All your money in one place?', 'I only said "it always goes up". You believed me.'],
      kena: ['Oh, did that hit? Not on purpose!', 'Hihi, all those red numbers are cute!', 'Relax, it will come back. Maybe.'],
      kosong: ['Aw, empty. But they said it was a sure thing?', 'Hmm? Why no bang?'],
      zonk: ['Empty! You were so sure, weren\'t you?', 'Hihi, the odds were written right there.', 'Aw... and I was ready to get hurt.'],
      luka: ['Ouch! How could you do that to me?', 'It hurts... I was only asking!', 'You checked first? No fun.'],
      lukaB: ['You... don\'t trust me anymore?', 'OW! That is no way to treat a friend!'],
      tahan: ['So quiet? Come on, just trust me!', 'Doubts? I told you it\'s a sure thing!'],
      skill: ['Checking again? You don\'t believe me?', 'Why count the risk? It only goes up!'],
      unik: ['Hehe... hehe... HAHAHA! Playtime is over.', 'You thought I was innocent? How sweet.'],
      menang: ['Thanks for trusting me. Hehe... hehe...', 'Read it first next time. Too late now.'], kalah: ['What? You really checked everything?', 'Fine... You were not fooled this time.']
    }},
  grit: {n: 'Grit', s: 'Greed', g: 'The Red Vampire', w: '#FF4A55', w2: '#D8A23A', mata: [[371, 171], [545, 222]], nada: [196, 'triangle', .96], lengan: .5,
    obat: 'The cure for greed: set your profit target before you enter, then stick to it.',
    k: {
      mulai: ['Is that all? A bigger profit is right there...', 'Do not stop now. Add more...'],
      besar: ['Delicious. Tastes like a margin call.', 'You were in profit, no? Why did you not leave?', 'Your greed pressed the button. I only drink.', 'Thank you. Your oversized lot was filling.', 'Just a little more, you said. My favorite words.'],
      kena: ['Mm. Sweet, like profit never taken.', 'Keep holding. I am still thirsty.', 'One more sip.'],
      kosong: ['An empty glass. No matter, the night is long.', 'Patience. My prey is going nowhere.'],
      zonk: ['Empty. You paid for hope.', 'Missed. This is where you usually add to the lot.', 'Air. I will drink something else.'],
      luka: ['Bold. But you will want more.', 'Taking profit? How boring.', 'A scratch. I can always drink again.'],
      lukaB: ['You... know when to stop?!', 'My cloak! It costs more than your account!'],
      tahan: ['Waiting? With profit right in front of you?', 'Self-control. How irritating.'],
      skill: ['A plan? I prefer appetite.', 'Stop losses are for people afraid of riches.'],
      unik: ['Your profit is mine now.', 'Ah... refreshed.'],
      menang: ['You were almost rich. Almost.', 'Come back when it never feels like enough.'], kalah: ['Impossible. You walked away with enough?', 'Enough... that word hurts me.']
    }},
  void: {n: 'Void', s: 'Revenge', g: 'The Black Devil', w: '#FF2A2A', w2: '#8A1020', mata: [[350, 482], [492, 478]], nada: [104, 'sawtooth', .9], lengan: .5,
    obat: 'The cure for revenge: after a loss, stop for a while. The market has nothing personal against you.',
    k: {
      mulai: ['You mocked the market... Now it is the market\'s turn.', 'Every mistake sends a bill.'],
      besar: ['One loss, then you double the lot. I know the pattern.', 'You are not trading. You are just angry.', 'Feel that. It is the interest on your own grudge.', 'The market does not know you. I do.', 'You want to break even? I want it all.'],
      kena: ['One.', 'Small mistake, small price.', 'I am not finished.'],
      kosong: ['You got lucky. Once.', 'Just wait.'],
      zonk: ['Empty. Like your excuses.', 'You fired because you were mad, not because you were sure.', 'Wasted.'],
      luka: ['I will remember that.', 'Hit me again. Add to your debt.', 'Good. My turn.'],
      lukaB: ['That... I will pay back twice.', 'You will regret that number.'],
      tahan: ['You paused? Few can do that.', 'Silence does not clear a debt.'],
      skill: ['Preparation. You finally learn.', 'Tools do not help a hot head.'],
      unik: ['Revenge is charged.', 'Now it hurts more.'],
      menang: ['Go home. No revenge tonight.', 'Your grudge ends here. So does your account.'], kalah: ['You did not take the bait... Go.', 'Without your anger, I have no power.']
    }}
};
// kalimat tidak pernah sama dua kali berturut-turut
const DT_INGAT = {}; const kataDT = (id, jenis) => { const L = DT[id].k[jenis], k = `${id}${jenis}`; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === DT_INGAT[k]) i = (i + 1) % L.length; DT_INGAT[k] = i; return L[i]; };
// lawan berikutnya: keempatnya bergiliran dalam urutan acak, dan tidak pernah sama dua kali berturut-turut
function lawanBaru() { let L = ingat.baca('gx-duel-antre', []).filter((x) => DT[x]); const akhir = ingat.baca('gx-duel-akhir', null); if (!L.length) { L = DU_TOKOH.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (L[0] === akhir) L.push(L.shift()); } const t = L.shift(); ingat.tulis('gx-duel-antre', L); ingat.tulis('gx-duel-akhir', t); return t; }

// sembilan tempat duel
const DA = [
  ['forex', 'Forex Room', 'The currency room', '#3BE8A8'], ['crypto', 'Crypto Core', 'Crypto servers', '#9B6BFF'], ['saham', 'Stock Exchange', 'The stock exchange floor', '#FFD27A'], ['obligasi', 'Bond Hall', 'The government bond hall', '#8FB4FF'], ['uang', 'Cash Vault', 'A vault of cash and gold', '#FFB84A'],
  ['langit', 'Above the Clouds', 'Above the clouds', '#FF9A6A'], ['dubai', 'Dubai Nights', 'Dubai at dusk', '#FF7BA8'], ['gedung', 'Skyscraper Roof', 'On top of a tall building', '#6FB6FF'], ['kantor', 'Corner Office', 'An office on the top floor', '#FFCF8A']
];
const daCari = (id) => DA.find((a) => a[0] === id) || DA[0];
// gambar dimuat saat dibutuhkan saja, dan disimpan supaya duel berikutnya langsung tampil
const DG = {}, muatDG = (n) => DG[n] || (DG[n] = new Promise((ya) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { DG[n].i = i; ya(i); }; i.onerror = () => { delete DG[n]; ya(null); }; i.src = `img/duel/${n}.webp`; })), gbDG = (n) => { const p = DG[n]; return p && p.i || (muatDG(n), null); };
