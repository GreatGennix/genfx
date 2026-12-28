// Market Roulette, empat lawan. Tiap lawan mewakili satu kebiasaan trading yang harus dihindari, dengan watak dan cara bicaranya sendiri.
// k: kalimat menurut kejadian. pribadi: kalimat yang memakai kejadian nyata pemain, dan hanya muncul kalau memang terjadi.
const DT = {
  // Annoying: berisik, pamer, selalu buru-buru. Gue, lo, bro
  fomo: {n: 'Annoying', s: 'FOMO', g: 'The Noise Trader', w: '#FFD42E', w2: '#1FC77E', mata: null, suara: {f: 318, jenis: 'sawtooth', bentuk: 1.14, ayun: .5},
    obat: 'The cure for FOMO: wait for your setup. Another chance always comes.',
    k: {
      mulai: ['Still thinking? Dude, I\'ve been in profit for ages!', 'You study charts? I study group chat notifications!', 'Sit down, bro. My candle already took off!', 'The whole group says up. You wanna argue?', 'Hurry! Every second you think, price goes up!'],
      besar: ['BOOM! You bought the top again. Cozy up there, huh?', 'That\'s not an entry, bro. That\'s a donation!', 'What\'s your analysis? "Feels like up"? Hahaha!', 'Late to get in, right on time to lose!', 'Your account is red so consistently. Only thing that\'s consistent!', 'You\'re the liquidity, bro. Thank you!', 'You followed the signal and still got it wrong. That\'s talent, bro!', 'Where\'s your stop loss? Oh right, in your prayers!', 'You\'re not a trader. You\'re a fan who paid for the ticket!', 'Everyone\'s out and you just walked in. Great teamwork!', 'Your face on a red candle? Priceless, bro!'],
      kena: ['Got you! Speed is free, thinking costs extra!', 'Your reflexes look like a holiday chart. Flat!', 'There it is. That\'s what chasing price feels like!', 'Relax, that was nothing. Night\'s still young!', 'See? Fast hands eat first!', 'Outpaced, outearned, outstyled!', 'That\'s called slippage, bro. Mental slippage!'],
      kosong: ['Uh, a dud? Gotta be lag!', 'Relax, that was just for show!', 'My group said it was loaded! Who\'s the admin?!', 'Okay, that was a fake breakout. I meant to do that!'],
      zonk: ['DUD! Empty, just like your analysis!', 'You shot the air, bro. The air won!', 'Was that a gut feeling? Your gut is on vacation!', 'Should\'ve scanned first. But hey, it\'s you!', 'So impatient! Wait, that\'s MY thing!', 'Congrats, you just bought empty hype!', 'Click first, regret later. Classic!'],
      luka: ['Ow! Pure luck!', 'Hey, no fair! You waited, didn\'t you?', 'Okay, okay, not bad. Don\'t get emotional!', 'Ouch, bro! I just posted my wins!', 'You memorized the order? Who even does that?!', 'Wait, I wasn\'t ready! Redo, redo!', 'Admin! Someone here is using their brain!'],
      lukaB: ['HEY! Who taught you patience?!', 'Damn, that entry was clean. I hate it!', 'Stop, stop! I\'m not a punching bag!', 'Aaah! My followers can see all this!', 'That wasn\'t luck... that was a plan?! Gross!'],
      skip: ['Skip? You just missed history, bro!', 'A break? The market never sleeps, and neither do I!', 'Tea break? I\'m already three positions in!', 'Keep skipping, then cry when it goes green!'],
      tahan: ['Waiting? The price will fly without you!', 'Oh look, staring at the chart. Thrilling!', 'Patience, patience. Are you a trader or a monk?', 'Scared? Just admit it, I won\'t screenshot it!', 'Everyone\'s partying and you\'re guarding the parking lot!', 'Every time you sit still, a rocket takes off!'],
      ungu: ['Purple! No idea what\'s inside, I love it!', 'Whoa, airdrop! Grab it, grab it, grab it!', 'Three cards? I\'ll take four!'], untung: ['HAHA! Fortune favors the fast!', 'See? What did I tell you!', 'You picked, I profited. Thanks, bro!'],
      apes: ['Cheater! That shuffle was crooked!', 'That\'s my card! It should\'ve been mine!', 'Ugh, lucky again, always lucky!'],
      skill: ['You use tools? I use vibes!', 'Memorizing? I cheated on every exam!', 'You research, I make noise. Let\'s see who wins!', 'Keep counting, maybe you will enter next year!'],
      unik: ['Once is not enough! Again, again!', 'Overtrading? That is a lifestyle, bro!', 'Two positions! No, three! Wait, I lost count!'],
      lama: ['Hello? Are you trading or meditating?', 'I\'ve entered three times and you\'re still reading the question!', 'Too slow, bro. That candle will retire first!', 'What are you waiting for? Your in-laws\' blessing?'],
      menang: ['Thanks for the donation! Same FOMO tomorrow?', 'Hold on, making content: "How to Beat You in 3 Minutes"!', 'Followed the crowd, panicked, lost. The full package, bro!', 'Don\'t be sad. You\'re great... at getting in late!'],
      kalah: ['What?! I lost to someone patient?', 'Fine, you win. But I\'m still the loudest!', 'You don\'t follow anyone... Kinda scary.', 'Delete the recording! Delete it!'],
    },
    pribadi: [
      ['mulai besar', (x) => x.kalah >= 2 && `Lost to me ${x.kalah} times and still back. That's loyalty, bro!`], ['besar zonk kena', (x) => x.buta >= 3 && `${x.buta} shots without a scan. Eyes closed, bro?`], ['zonk', (x) => x.zonk >= 2 && `Dud number ${x.zonk}! You collecting them?`], ['mulai lama', (x) => x.hewan && `Trading type: ${x.hewan}? All I've seen so far is a snail!`],
      ['mulai lama kena', (x) => x.nama && `Hey, ${x.nama}! I saved your contact as "Buys the Top"!`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'Still on the chart at this hour? Your eyes look like red candles!'], ['besar kena', (x) => x.hp <= 30 && `${x.hp} HP left! Looks like a wallet before payday!`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} hits in a row?! You've got a cheat sheet, don't you?!`],
      ['mulai', (x) => x.menang >= 2 && `You've beaten me ${x.menang} times. I told the group it was edited!`], ['mulai besar', (x) => x.runtun >= 3 && `${x.runtun} wins in a row? That's the top, bro. Time to drop!`], ['tahan', (x) => x.tahan >= 3 && `Holding again? That's ${x.tahan} times. You selling patience?`]
    ]},
  // Innocent: manis, bertanya polos tapi menusuk. Begitu Psycho Mode aktif, kalimatnya dingin (akhiran P)
  naif: {n: 'Innocent', s: 'Naivety', g: 'The Sweet Trap', w: '#FF8FC4', w2: '#FF3B6B', mata: null, suara: {f: 560, jenis: 'triangle', bentuk: 1.28, ayun: .34},
    obat: 'The cure for being naive: check first, then trust. No price is sure to rise forever.',
    k: {
      mulai: ['Hi! This only goes up, right? Right? Right?', 'I brought all my savings. You too, right? Hehe.', 'You look so easy to convince. I like you!', 'People on the internet say we can\'t lose!', 'Come on, ALL IN! Don\'t read it, it\'s too long!'],
      besar: ['Oops! Sorry, you did trust me though.', 'Huh, that hurt? You said you were experienced!', 'Hehe... you didn\'t read the risks, did you?', 'Poor thing. All your eggs in one basket, huh?', 'I only said "it always goes up". You believed me.', 'You\'re so kind. Giving all your money to the market!', 'Did you forget the stop loss, or not know about it? Hehe.', 'Don\'t cry. You\'ll get the chart wet.', 'Your innocence is real, isn\'t it? I\'m just pretending.', 'Wow, what a pretty red! Red really suits you.', 'That was on page one, you know. You skipped it, right?'],
      kena: ['Oh, did that hit? Not on purpose!', 'Hehe, look how cute that number is going down!', 'Relax, it will come back. Maybe.', 'Does it hurt? Come here, I\'ll blow on it. Phew.', 'Surprised? It was written right there.', 'Aww. Want another sweet promise from me?', 'Why do you keep believing me? Adorable!'],
      kosong: ['Aw, empty. But they said it was guaranteed...', 'Hmm? Why no bang?', 'Wait, someone lied to me? So this is how it feels?', 'Maybe the candle is just shy.'],
      zonk: ['Empty! You were so sure, weren\'t you?', 'Aw... and I was ready to get hurt.', 'You didn\'t check first? Me neither! Hehe.', 'Being confident and just believing are different, you know.', 'Poor candle. You forced it and it was empty.', 'A hundred percent sure, zero result. Math is so cute!', 'It\'s okay, everyone is naive once. You, quite often.'],
      luka: ['Ouch! How could you do that to me?', 'It hurts... I was only asking!', 'You checked first? No fun.', 'Sniff. You used to be nice. Now you\'re smart.', 'Don\'t memorize it! That\'s cheating!', 'You\'ve changed. You used to trust everyone.', 'Ow! I\'m telling my group admin!'],
      lukaB: ['You... don\'t trust me anymore?', 'OW! That is no way to treat a friend!', 'How can you tell a promise from proof?!', 'I don\'t like you when you\'re careful.', 'Stop reading! Stop checking!'],
      skip: ['Resting? I\'ll wait for you. Always.', 'Skip? But I had a surprise ready.', 'Take it slow. I like it when it lasts.', 'Backing off? Cute. I already locked the door.'],
      tahan: ['So quiet? Come on, just trust me!', 'Doubts? I told you it\'s a sure thing!', 'You\'re thinking? Oh no, don\'t. You\'ll get a headache.', 'Scared? I only mean well. Hehe.', 'Waiting for proof? Was my promise not sweet enough?', 'Aw, so careful. Who taught you that?'],
      ungu: ['What a pretty color. It must be good, right?', 'Pick the middle one! Or, um, the side? Hihi.', 'I like surprises. Don\'t you?'], untung: ['Yay! The card loves me!', 'So sweet of you to pick that for me!', 'I didn\'t ask for it. You gave it to me!'],
      apes: ['Huh? Why is the card mean to me?', 'They said it\'d be good... who said that?', 'Sniff. I thought purple was a nice color.'],
      skill: ['Checking again? You don\'t believe me?', 'Why count the risk? It only goes up!', 'You read the terms and conditions? Seriously?', 'You memorized it? I can\'t even remember my password.'],
      unik: ['Hehe... hehe... HAHAHA! Playtime is over.', 'You thought I was innocent? How sweet.', 'This mask is getting warm. I\'ll take it off.'],
      lama: ['Still there? I miss your money. I mean, you.', 'You think so long. It\'s just one click!', 'I\'ll count to three. One, two, trust me!', 'You read it all? Me too! Just kidding.'],
      menang: ['Thanks for trusting me. Hehe. Same time tomorrow!', 'Read it first next time, okay? Too late now, though.', 'You\'re my favorite victim today!', 'Don\'t be mad. You\'re the one who clicked.'],
      kalah: ['What? You really checked everything?', 'Fine... You were not fooled this time.', 'You\'re no fun. You\'re... smart.', 'Cheater. You used your brain.'],
      besarP: ['That\'s the price of one click without reading.', 'Everyone is sweet before they ask for your money.', 'You only noticed now? Being too late is funny.', 'I never lied. You never asked.', 'Look into my eyes. Still trust me?'],
      kenaP: ['One more. I\'m not done playing.', 'Don\'t blink.', 'Red. Finally, we share a favorite color.'],
      zonkP: ['Empty. Just like the promise you bought.', 'Still guessing? In front of me?', 'You hope. I count.'],
      lukaP: ['Hahaha! Again. Again!', 'You\'re learning. What a pity.', 'Okay. Now I\'m serious.'], lukaBP: ['HAHAHA! You finally checked!', 'Who woke you up?!'],
      tahanP: ['Staying still won\'t make you safe.', 'Good. Be a little afraid.'],
    },
    pribadi: [
      ['mulai', (x) => x.kalah >= 2 && `You came back! I fooled you ${x.kalah} times and you still trust me?`], ['besar zonk', (x) => x.buta >= 3 && `${x.buta} shots without checking. Who are you trusting, exactly?`], ['zonk', (x) => x.zonk >= 2 && `Empty again, number ${x.zonk}. You're so consistent!`], ['mulai lama', (x) => x.hewan && `${x.hewan} type, huh? I thought you were the easy-to-fool type. Hehe.`],
      ['mulai kena', (x) => x.nama && `${x.nama}? Lovely name for my victim list. Hehe.`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'It\'s late, you know. Sleepy people are the easiest to convince.'], ['besar kena', (x) => x.hp <= 30 && `You have ${x.hp} HP left. Want to borrow some hope?`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} hits?! You peeked, didn't you? Meanie!`],
      ['mulai', (x) => x.menang >= 2 && `You've beaten me ${x.menang} times. I'm not bitter. I'm not.`], ['mulai', (x) => x.runtun >= 3 && `${x.runtun} wins in a row? So the next one is a sure win too, right? Sure!`], ['tahan', (x) => x.tahan >= 3 && `That's ${x.tahan} times you held. Scared of little old me?`]
    ]},
  // Grit: bangsawan yang haus. Bicaranya halus, penuh perumpamaan minuman, dan selalu membujuk untuk tambah lagi. Aku, kau
  grit: {n: 'Grit', s: 'Greed', g: 'The Red Vampire', w: '#FF4A55', w2: '#D8A23A', mata: [[371, 171], [545, 222]], suara: {f: 142, jenis: 'sawtooth', bentuk: .93, ayun: .16},
    obat: 'The cure for greed: set your profit target before you enter, then stick to it.',
    k: {
      mulai: ['Sit down. Tonight I drink from your account.', 'That\'s all your capital? Let\'s grow it... slowly.', 'I like guests who don\'t know the word enough.', 'A bigger profit is right in front of you. It always is.', 'Pour it. I\'m thirsty, and you look greedy.'],
      besar: ['Delicious. Tastes like a margin call.', 'You were in profit, no? Why did you not leave?', 'Your greed pressed the button. I only drink.', 'Thank you. Your oversized lot was filling.', '"Just a little more," you said. My favorite sentence.', 'You held it until it became a loss. So loyal.', 'Your profit was beautiful. Shame you only got to stare at it.', 'The market didn\'t beat you. "Just add more" did.', 'What was your profit target? Oh. None. Perfect.', 'Thin account, thick dreams. My favorite pairing.', 'Patient people taste bland. You... are very savory.'],
      kena: ['Sweet, like a profit never taken.', 'Keep holding. I am still thirsty.', 'One more sip.', 'Don\'t wipe it off. Red suits you.', 'You call it a loss. I call it dinner.', 'Hmm. A bad year for your account.', 'Slowly. I want to savor your mistake.'],
      kosong: ['An empty glass. No matter, the night is long.', 'Patience. My prey is going nowhere.', 'Bland. Who poured this?', 'Air. Even I pick the wrong bottle sometimes.'],
      zonk: ['Empty. You paid for hope.', 'Missed. This is where you usually add to the lot.', 'You poured from an empty bottle. With such confidence, too.', 'Greed made you shoot. Laziness kept you from checking.', 'Air. Your air is very expensive.', 'You wanted everything and got nothing. Poetic.', 'That\'s how it feels to chase what isn\'t there.'],
      luka: ['Bold. But you will want more.', 'Taking profit? How boring.', 'A scratch. I can always drink again.', 'Relax. That spill is wine. Probably.', 'A clean shot. Who taught you to stop?', 'You memorized it? Discipline stinks.', 'Just a drop. You\'ll owe me more than that.'],
      lukaB: ['You... know when to stop?!', 'My cloak! It costs more than your account!', 'Enough! ...No. I hate that word.', 'You took profit from me?! From ME?!', 'My glass broke. You\'ll be the one refilling it.'],
      skip: ['You rest. Your wounds smell delicious.', 'Skip? I have centuries.', 'Do recover. Healthy prey tastes sweeter.', 'Stepping aside? That is what sane people do.'],
      tahan: ['Waiting? With profit right in front of you?', 'Self-control. How irritating.', 'Fasting? At my dinner party?', 'Come on. One more position won\'t hurt you.', 'You closed the bottle. How cruel.', 'Patience is for people who sleep well.'],
      ungu: ['A surprise. Like wine without a label.', 'Small bets always end up big.', 'Choose. Your greed knows the way.'], untung: ['Even fate takes a sip.', 'Sweet. Pour me another.', 'You opened the door, I walked in.'],
      apes: ['That\'s mine. Give it back.', 'Hmm. A little sour.', 'Enjoy it. Free things always come with a bill.'],
      skill: ['A plan? I prefer appetite.', 'Protection? It ruins the flavor.', 'You peeked into the bottle first? How rude.', 'Memorize it, then. Desire will make you forget.'],
      unik: ['Your profit is mine now.', 'Ah... refreshed.', 'You bleed red, I stay young.'],
      lama: ['I\'m immortal. You\'re not. Hurry up.', 'Counting? Good. Count how much I\'m about to drink.', 'My drink went warm waiting for you.', 'Afraid to choose? Greedy people are usually faster.'],
      menang: ['You were almost rich. Almost.', 'Come back when it never feels like enough.', 'All gone. You didn\'t even save some for tomorrow.', 'Thank you for dinner. Your account was delicious.'],
      kalah: ['Impossible. You walked away with enough?', 'Enough... that word hurts me.', 'You won, then stopped. What kind of monster are you?', 'Keep your profit. I can\'t drink from the disciplined.'],
    },
    pribadi: [
      ['mulai', (x) => x.kalah >= 2 && `You're back. I drank from you ${x.kalah} times and you still stand. Durable.`], ['besar zonk kena', (x) => x.buta >= 3 && `${x.buta} shots without peeking. Greedy, or lazy?`], ['zonk', (x) => x.zonk >= 2 && `Empty bottle number ${x.zonk}. What a wasteful guest.`], ['mulai lama', (x) => x.hewan && `${x.hewan} type. I haven't tasted that one yet.`],
      ['mulai kena', (x) => x.nama && `${x.nama}... a lovely name to say before a margin call.`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'This late and still on the chart. We\'re alike. That\'s not a compliment.'], ['besar kena', (x) => x.hp <= 30 && `${x.hp} left. The last sip is always the sweetest.`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} in a row. Now you feel unbeatable. Good...`],
      ['mulai', (x) => x.menang >= 2 && `You escaped me ${x.menang} times. Tonight I'm adding ice.`], ['mulai besar', (x) => x.runtun >= 3 && `${x.runtun} wins in a row. Smells lovely. The smell of someone about to overdo it.`], ['tahan', (x) => x.tahan >= 3 && `Held back ${x.tahan} times. You're torturing me.`]
    ]},
  // Void: penagih yang mencatat semua kesalahan. Kalimatnya pendek, dingin, dan tidak pernah berteriak
  void: {n: 'Void', s: 'Revenge', g: 'The Black Devil', w: '#FF2A2A', w2: '#8A1020', mata: [[350, 482], [492, 478]], suara: {f: 82, jenis: 'sawtooth', bentuk: .8, ayun: .08},
    obat: 'The cure for revenge: after a loss, stop for a while. The market has nothing personal against you.',
    k: {
      mulai: ['You underestimated the market. Now it\'s the market\'s turn.', 'Every mistake has a bill. I collect it.', 'Your record is thick. Sit.', 'You came because you\'re angry. They all do.', 'I\'m not angry. I\'m taking notes.'],
      besar: ['One loss, then you double the lot. I know the pattern.', 'You are not trading. You are just angry.', 'That\'s the interest on your own grudge.', 'The market does not know you. I do.', 'You want to break even? I want it all.', 'Who are you getting back at? A chart has no face.', 'You moved your stop loss. Then you moved it again. Remember?', 'You call it a second chance. I call it page two.', 'One emotional click. One sleepless night. Fair trade.', 'You always know what went wrong. You do it anyway.', 'Your anger is tidy. Your plan is a mess.'],
      kena: ['One.', 'Noted.', 'Small mistake, small price.', 'I am not finished.', 'That\'s for the entry you forced.', 'Breathe. You forgot again.', 'You felt that. Good. Remember it.'],
      kosong: ['You got lucky. Once.', 'Just wait.', 'Postponed. Not erased.', 'Empty. The bill stays.'],
      zonk: ['Empty. Like your excuses.', 'You fired because you were mad, not because you were sure.', 'Wasted.', 'Anger doesn\'t load a candle.', 'You didn\'t check. You just wanted to break even fast.', 'One shot. Zero plan.', 'Noted: careless.'],
      luka: ['I will remember that.', 'Hit me again. Add to your bill.', 'Good. My turn.', 'You\'re calm. I don\'t like it.', 'That\'s not in my notes.', 'Your memory is good. Your emotions haven\'t been tested yet.', 'One for you.'],
      lukaB: ['That... I will pay back twice.', 'You will regret that number.', 'You hit without anger. Dangerous.', 'I\'m tearing out this page.', 'Who taught you to stop before getting even?!'],
      skip: ['You skip a turn. I never do.', 'Rest. I have forgotten how.', 'You got some life back. The debt stays.', 'You step aside. I should have done that once.'],
      tahan: ['You paused? Few can do that.', 'Silence doesn\'t clear the bill.', 'You hold back. My page stays blank.', 'Just wait. A grudge has plenty of time.', 'You learned to breathe.', 'Calm. It bothers me.'],
      ungu: ['Random. I hate random.', 'Take it. I\'m keeping count.', 'Three choices. One regret.'], untung: ['Finally. Fair.', 'Even fate is collecting from you.', 'Good. One debt paid.'],
      apes: ['Noted. You will pay for it.', 'Enjoy it while you can.', 'Your luck has a limit.'],
      skill: ['Preparation. You finally learn.', 'Tools do not help a hot head.', 'Memorize it. Anger will erase it.', 'You check now. You used to just hit back.'],
      unik: ['Revenge is charged.', 'Now it hurts more.', 'You started this.'],
      lama: ['I have time. You have a bill.', 'Hesitation. Noted.', 'The clock is running. So is the interest.', 'Choose. Or your anger will.'],
      menang: ['Go home. No revenge tonight.', 'Your grudge ends here.', 'Paid in full.', 'Tomorrow you\'ll come back angrier. I\'ll wait.'],
      kalah: ['You didn\'t take the bait. Go.', 'Without your anger, I have no power.', 'I\'m closing this book. Don\'t open it again.', 'You stayed calm. That\'s rare.'],
    },
    pribadi: [
      ['mulai', (x) => x.kalah >= 2 && `You lost to me ${x.kalah} times. Are you here to play, or to get even?`], ['besar zonk kena', (x) => x.buta >= 3 && `${x.buta} shots without looking. That's not a strategy. That's rage.`], ['zonk', (x) => x.zonk >= 2 && `Empty number ${x.zonk}. The pattern is clear.`], ['mulai lama', (x) => x.hewan && `${x.hewan} type. My notes say: easily provoked.`],
      ['mulai kena', (x) => x.nama && `${x.nama}. Page one.`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'It\'s late. At this hour people get even, they don\'t think.'], ['besar kena', (x) => x.hp <= 30 && `${x.hp} left. Now you'll get reckless. They all do.`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} in a row. You're not angry. Why?`],
      ['mulai', (x) => x.menang >= 2 && `${x.menang} pages under your name. All of them my losses.`], ['mulai besar', (x) => x.runtun >= 3 && `${x.runtun} wins in a row. One loss is enough to make you forget everything.`], ['tahan', (x) => x.tahan >= 3 && `Still ${x.tahan} times. Are you counting, or afraid?`]
    ]}
};
// pemilih kalimat: tiap kelompok dikocok seperti kartu dan dihabiskan dulu sebelum ada yang terulang, juga antar duel. Kalimat pribadi hanya keluar kalau kejadiannya nyata, dan sekali saja per sesi
const DT_PAKAI = new Set(), kocokDT = (n, akhir) => { const L = Array.from({length: n}, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (n > 1 && L[0] === akhir) L.push(L.shift()); return L; };
function kataDT(id, jenis, x = null) {
  const D = DT[id], J = jenis.replace(/P$/, ''); if (x && Math.random() < .5) { const L = D.pribadi.map(([j, f], i) => [j.split(' ').includes(J) && !DT_PAKAI.has(`${id}${i}`) && f(x), `${id}${i}`]).filter((q) => q[0]); if (L.length) { const [t, k] = L[Math.floor(Math.random() * L.length)]; DT_PAKAI.add(k); return t; } }
  const L = D.k[jenis] || []; if (!L.length) return ''; const Q = ingat.baca('gx-dt', {}), k = `${id}.${jenis}`; let q = (Q[k] || []).filter((i) => i >= 0 && i < L.length); const akhir = q[0]; q = q.slice(1); if (!q.length) q = kocokDT(L.length, akhir ?? -1); const i = q[0]; Q[k] = q; ingat.tulis('gx-dt', Q); return L[i];
}
// lawan berikutnya: keempatnya bergiliran dalam urutan acak, dan tidak pernah sama dua kali berturut-turut
function lawanBaru() { let L = ingat.baca('gx-duel-antre', []).filter((x) => DT[x]); const akhir = ingat.baca('gx-duel-akhir', null); if (!L.length) { L = DU_TOKOH.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (L[0] === akhir) L.push(L.shift()); } const t = L.shift(); ingat.tulis('gx-duel-antre', L); ingat.tulis('gx-duel-akhir', t); return t; }

// sembilan tempat duel
// id, nama, keterangan, warna cahaya, lalu warna dasar untuk panel dan latar layar depan
const DA = [
  ['forex', 'Forex Room', 'The currency room', '#3BE8A8', '#1FA877'], ['crypto', 'Crypto Core', 'Crypto servers', '#9B6BFF', '#8A5CFF'], ['saham', 'Stock Exchange', 'The stock exchange floor', '#FFD27A', '#C97A34'], ['obligasi', 'Bond Hall', 'The government bond hall', '#8FB4FF', '#5F86D8'], ['uang', 'Cash Vault', 'A vault of cash and gold', '#FFB84A', '#D9791F'],
  ['langit', 'Above the Clouds', 'Above the clouds', '#FF9A6A', '#F0705A'], ['dubai', 'Dubai Nights', 'Dubai at dusk', '#FF7BA8', '#D8508F'], ['gedung', 'Skyscraper Roof', 'On top of a tall building', '#6FB6FF', '#3D8FE0'], ['kantor', 'Corner Office', 'An office on the top floor', '#FFCF8A', '#C2693A']
];
const daCari = (id) => DA.find((a) => a[0] === id) || DA[0];
// gambar dimuat saat dibutuhkan saja, dan disimpan supaya duel berikutnya langsung tampil
const DG = {}, muatDG = (n) => DG[n] || (DG[n] = new Promise((ya) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { DG[n].i = i; ya(i); }; i.onerror = () => { delete DG[n]; ya(null); }; i.src = `img/duel/${n}.webp`; })), gbDG = (n) => { const p = DG[n]; return p && p.i || (muatDG(n), null); };
