/* lesson-text.js — what each spelling lesson says (used by lessons.js, and by page-tools.js for the ids).
   In teaching order. The exercise asks which of two ways a word is spelled:

     ask     its question                think   asked when a spelling is wrong in just this way
     ways    the two ways. label: on its button. why: said after a right answer. hint: after a wrong
             one; never the answer. words: "du[ck/k]" is right with ck, and wrong with k.
     pages   words to show, and what Bolt says. "d(u=short U)[ck=C K] 🦆": ( ) is yellow and [ ] blue,
             with what to write underneath, and a picture for a word that isn't in the app.

   Every word needs a line in words.js. "double" is worked out from its words instead (see lessons.js). */
export const LESSON_TEXT = [{
  id: 'c-k', level: 1, name: 'C or K at the start', about: 'Why does cat start with C, and kid with K?', art: ['cat', 'king'],
  ask: 'C or K?', think: 'Look at the second letter. Does C or K go before it?',
  ways: [
    { label: 'C', why: 'The next letter is A, O or U, so it’s C.', hint: 'Look at the letter right after the gap.',
      words: '[c/k]at [c/k]up [c/k]an [c/k]ap [c/k]ub [c/k]ob [c/k]all' },
    { label: 'K', why: 'The next letter is I or E, so it’s K.', hint: 'Look at the letter right after the gap.',
      words: '[k/c]id [k/c]ing [k/c]iss [k/c]it [k/c]ick [k/c]ey' },
  ],
  pages: [
    { words: ['[c=C]at', '[k=K]id'], says: 'Cat and kid start with the same sound. But cat has C, and kid has K. Let’s find out why.' },
    { words: ['[c=C](a)t', '[c=C](u)p'], says: 'This sound can be C or K. Look at the next letter. Before A, O or U, it’s C.' },
    { words: ['[k=K](i)d', 's[k=K](y)'], says: 'Before E, I or Y, it’s K. Look at kid and sky.' },
    { words: ['[c=C](l)ap 👏'], says: 'Before any other letter, it’s C. In clap, the next letter is L.' },
    { words: ['[k=K](o)ala 🐨'], says: 'Most words do this. A few, like koala, don’t. We just remember those.' },
    { words: ['[c=C](u)b', '[k=K](e)y'], says: 'So look at the next letter. It tells you C or K. Now you try!' },
  ],
}, {
  id: 'e-i', level: 1, name: 'Short E or short I', about: 'Is it pen or pin? Your mouth can tell you.', art: ['bed', 'pig'],
  ask: 'Short E, or short I?', think: 'Say it slowly. Does your mouth drop open, or stay almost shut?',
  ways: [
    { label: 'short E', why: 'Your mouth drops open a little, so it’s short E.', hint: 'Say it slowly. Does your mouth drop open, or stay almost shut?',
      words: 'b[e/i]d r[e/i]d l[e/i]g n[e/i]t p[e/i]t j[e/i]t' },
    { label: 'short I', why: 'Your mouth stays almost shut, so it’s short I.', hint: 'Say it slowly. Does your mouth drop open, or stay almost shut?',
      words: 'p[i/e]g l[i/e]p l[i/e]d k[i/e]d k[i/e]t k[i/e]ss' },
  ],
  pages: [
    { words: ['p(e)n 🖊️', 'p(i)n 📌'], says: 'Pen. Pin. They sound almost the same! Your mouth can help you tell.' },
    { words: ['b(e=short E)d'], says: 'Say bed, nice and slow. Your mouth drops open a little. That’s short E.' },
    { words: ['p(i=short I)g'], says: 'Now say pig, nice and slow. Your mouth stays almost shut. That’s short I.' },
    { words: ['p(e=short E)n 🖊️', 'p(i=short I)n 📌'], says: 'Try pen, then pin. Your mouth opens more for pen. Some people say them just the same, and that’s okay.' },
    { words: ['l(e=short E)g', 'l(i=short I)p'], says: 'Now try leg, then lip. Leg has short E. Lip has short I.' },
    { words: ['n(e)t', 'k(i)d'], says: 'Not sure? Say the word slowly, and feel your mouth. Let’s try some!' },
  ],
}, {
  id: 'silent-e', level: 2, name: 'Silent E', about: 'What does the E in cake do?', art: ['cake', 'kite'],
  ask: 'Silent E, or no E?', think: 'Is the vowel short, or does it say its name?',
  ways: [
    { label: 'silent E', why: 'The vowel says its name, so there’s a silent E at the end.', hint: 'Listen to the vowel. It says its own name.',
      words: 'cak[e/] lak[e/] snak[e/] bik[e/] rop[e/] bon[e/] glob[e/]' },
    { label: 'no E', why: 'The vowel is short, so there’s no E at the end.', hint: 'Listen to the vowel. It’s short.',
      words: 'flag[/e] crab[/e] swim[/e] ship[/e] frog[/e] stop[/e] chop[/e] drum[/e]' },
  ],
  pages: [
    { words: ['cak[e=silent E]'], says: 'Cake has an E at the end, but you can’t hear it. So what is it doing there? Let’s find out.' },
    { words: ['c(a=short A)p 🧢', 'c(a=long A)p[e=silent] 🦸'], says: 'Listen: cap, cape. The E makes no sound, but it changes the vowel. In cape, the A says its own name.' },
    { words: ['k(i=long I)t[e=silent]', 'r(o=long O)p[e=silent]'], says: 'Here’s the rule. A silent E at the end makes the vowel before it say its name. Listen: kite, rope.' },
    { words: ['fl(a=short A)g', 'sw(i=short I)m'], says: 'Flag and swim have short vowels. They don’t say their names, so there’s no E at the end.' },
    { words: ['gl(o)v[e=silent] 🧤'], says: 'Most words follow the rule. A few, like glove and have, end with an E, but the vowel doesn’t say its name. We just remember those.' },
    { words: ['c(u=short U)b 🐻', 'c(u=long U)b[e=silent]'], says: 'So in words like these, listen to the vowel. If it says its name, add a silent E. If it’s short, don’t. Now you try!' },
  ],
}, {
  id: 'ck', level: 2, name: 'CK or K', about: 'Why does duck end in CK?', art: ['duck', 'milk'],
  ask: 'C K, or just K?', think: 'Does the K sound come right after one short vowel?',
  ways: [
    { label: 'C K', why: 'It comes right after one short vowel, so it’s C K.', hint: 'Listen to the vowel right before the K sound. It’s short.',
      words: 'du[ck/k] clo[ck/k] tru[ck/k] bri[ck/k] sna[ck/k] bla[ck/k]' },
    { label: 'just K', why: 'It doesn’t come right after one short vowel, so it’s just K.', hint: 'What comes right before the K sound? Is it one short vowel?',
      words: 'mil[k/ck] win[k/ck] skun[k/ck] for[k/ck] boo[k/ck] hoo[k/ck] la[k/ck]e ca[k/ck]e bi[k/ck]e' },
  ],
  pages: [
    { words: ['du[ck=C K]'], says: 'Duck ends with two letters, C and K, but you only hear one sound. Let’s find out when that happens.' },
    { words: ['d(u=short U)[ck=C K]', 'br(i=short I)[ck=C K]'], says: 'Listen to the vowels in duck and brick. They’re both short, and the K sound comes right after them.' },
    { words: ['cl(o=short O)[ck=C K]'], says: 'Here’s the rule for words with one beat. When the K sound comes right after one short vowel, we write C and K.' },
    { words: ['mi(l=L first)[k=just K]', 'b(oo=two O’s)[k=just K]'], says: 'Milk has an L before the K. Book has two O’s, not just one vowel. So they both end with just K.' },
    { words: ['l(a=long A)[k=just K]e'], says: 'Lake has a silent E, and its vowel says its own name. It isn’t short, so there’s just K.' },
    { words: ['y(a=short A)[k=just K] 🐂'], says: 'A few words, like yak, have just K anyway. For the rest, ask: is there one short vowel right before the K sound? Now you try!' },
  ],
}, {
  id: 'floss', level: 2, name: 'Double F, L or S', about: 'Why does bell have two L’s?', art: ['bell', 'wheel'],
  ask: 'Double, or just one?', think: 'Does the last sound come right after one short vowel?',
  ways: [
    { label: 'double', why: 'It comes right after one short vowel, so it’s doubled.', hint: 'Listen to the vowel right before the last sound. It’s short.',
      words: 'be[ll/l] hi[ll/l] cli[ff/f] sni[ff/f] gra[ss/s] dre[ss/s] bu[zz/z]' },
    { label: 'just one', why: 'It doesn’t come right after one short vowel, so there’s just one.', hint: 'What comes right before the last sound? Is it one short vowel?',
      words: 'whee[l/ll] too[l/ll] lea[f/ff] gir[l/ll] roo[f/ff] shel[f/ff]' },
  ],
  pages: [
    { words: ['be[ll=two L’s]'], says: 'Bell has two L’s at the end, but you only hear one. Let’s find out why.' },
    { words: ['cl(i=short I)[ff=two F’s]', 'gr(a=short A)[ss=two S’s]'], says: 'Cliff has two F’s, and grass has two S’s. Now listen to their vowels. They’re both short.' },
    { words: ['h(i=short I)[ll=two L’s]'], says: 'Here’s the rule for words with one beat. When F, L or S is at the end, right after one short vowel, we double it.' },
    { words: ['wh(ee=long E)[l=one L]', 'she(l=L first)[f=one F]'], says: 'Wheel has a long E, not a short one. Shelf has an L before the F. So they both end with just one.' },
    { words: ['b(u=short U)[s=one S]', 'y(e=short E)[s=one S] 👍'], says: 'A few little words don’t follow the rule. Bus, yes and if have a short vowel, but just one letter after it.' },
    { words: ['b(u=short U)[zz=two Z’s]'], says: 'We often double Z too, like in buzz. So ask: is it at the end, right after one short vowel? Then double it. Now you try!' },
  ],
}, {
  id: 'ai-ay', level: 3, name: 'AI or AY', about: 'Same sound, so why is it spelled two ways?', art: ['train', 'play'],
  ask: 'A I, or A Y?', think: 'Is that sound in the middle of its beat, or at the end?',
  ways: [
    { label: 'A I', why: 'Another sound comes after it in the same beat, so it’s A I.', hint: 'Say it slowly. Do you hear another sound right after the vowel?',
      words: 'tr[ai/ay]n r[ai/ay]n sn[ai/ay]l m[ai/ay]l s[ai/ay]l p[ai/ay]nt ch[ai/ay]n' },
    { label: 'A Y', why: 'It’s the last sound in its beat, so it’s A Y.', hint: 'Clap the beats. Does anything come after that vowel in its beat?',
      words: 'pl[ay/ai] h[ay/ai] cl[ay/ai] spr[ay/ai] cr[ay/ai]on birthd[ay/ai]' },
  ],
  pages: [
    { words: ['tr[ai=A I]n', 'pl[ay=A Y]'], says: 'Train and play have the same vowel sound, a long A. But it’s spelled two ways! Let’s find out why.' },
    { words: ['tr[ai=middle]n', 'pl[ay=end]'], says: 'Say train slowly. After the vowel, you still hear an N. Now say play. The vowel comes last, and nothing is after it.' },
    { words: ['sn[ai=A I]l', 'cl[ay=A Y]'], says: 'Here’s the rule. In the middle, we write the letters A and I, like in snail. At the end, we write A and Y, like in clay.' },
    { words: ['cr[ay=A Y]on'], says: 'What about crayon? Clap the beats: cray, on. The long A comes at the end of the first beat, so it’s A and Y.' },
    { words: ['pl[ay=A Y]s 🏀', 'c(a)k(e)'], says: 'When play gets an ending, like in plays, it keeps its Y. And some words, like cake, spell a long A in another way.' },
    { words: ['r[ai=A I]n', 'h[ay=A Y]'], says: 'So listen for what comes after the vowel. If there’s another sound in that beat, use an I. If it’s the end, use a Y. Now you try!' },
  ],
}, {
  id: 'oi-oy', level: 3, name: 'OI or OY', about: 'Why does coin have an I, and toy a Y?', art: ['coin', 'toy'],
  ask: 'O I, or O Y?', think: 'Does another sound come after it in that beat?',
  ways: [
    { label: 'O I', why: 'Another sound comes after it in the same beat, so it’s O I.', hint: 'Say it slowly. Do you hear another sound right after the vowel?',
      words: 'c[oi/oy]n s[oi/oy]l b[oi/oy]l p[oi/oy]nt n[oi/oy]se v[oi/oy]ce' },
    { label: 'O Y', why: 'It’s the last sound in its beat, so it’s O Y.', hint: 'Clap the beats. Does anything come after that vowel in its beat?',
      words: 't[oy/oi] b[oy/oi] enj[oy/oi] cowb[oy/oi] r[oy/oi]al [oy/oi]ster' },
  ],
  pages: [
    { words: ['c[oi=O I]n', 't[oy=O Y]'], says: 'Coin and toy have the same vowel sound. But one has an I, and the other has a Y. How do you know which to use?' },
    { words: ['b[oi=middle]l', 'b[oy=end]'], says: 'Listen: boil, boy. In boil, there’s an L after the vowel. In boy, the vowel is the very last sound.' },
    { words: ['p[oi=O I]nt', 'enj[oy=O Y]'], says: 'Here’s the rule. In the middle of a beat, it’s O and I, like in point. At the end of a beat, it’s O and Y, like in enjoy.' },
    { words: ['r[oy=O Y]al'], says: 'Royal has two beats: roy, al. The vowel comes at the end of the first beat, so it’s O and Y.' },
    { words: ['t[oy=O Y]s 🪀', 't[oi=O I]let 🚽'], says: 'Toys keeps the Y from toy. And a few words, like toilet, break the rule, so we just remember those.' },
    { words: ['s[oi=O I]l', 'j[oy=O Y] 🥳'], says: 'So listen for what comes after the vowel. If there’s another sound in that beat, use an I. If it’s the end, use a Y. Let’s practice!' },
  ],
}, {
  id: 'tch', level: 3, name: 'TCH or CH', about: 'Why does catch have a T in it?', art: ['catch', 'lunch'],
  ask: 'T C H, or just C H?', think: 'What comes right before the last sound?',
  ways: [
    { label: 'T C H', why: 'It comes right after a short vowel, so it’s T C H.', hint: 'Listen to the vowel. Is it short? Does anything come between it and the last sound?',
      words: 'ca[tch/ch] ma[tch/ch] pa[tch/ch] ha[tch/ch] fe[tch/ch] stre[tch/ch]' },
    { label: 'just C H', why: 'There’s another consonant or a vowel team before it, so it’s just C H.', hint: 'Look right before the gap. Is it a short vowel all by itself?',
      words: 'lun[ch/tch] bran[ch/tch] pin[ch/tch] pea[ch/tch] coa[ch/tch] pou[ch/tch]' },
  ],
  pages: [
    { words: ['ca[tch=T C H]', 'lun[ch=C H]'], says: 'Catch and lunch end with the same sound. But catch has an extra letter, a T. Let’s find out when we need it.' },
    { words: ['m(a=short A)[tch=T C H]'], says: 'Listen to the vowel in match. It’s short, and the last sound comes right after it. That’s when we need the T.' },
    { words: ['lu(n=N)[ch=C H]', 'b(ea=team)[ch=C H]'], says: 'Lunch has an N before the last sound. Beach has a vowel team, E and A. So they don’t need a T. It’s just C and H.' },
    { words: ['h(a=short)[tch=T C H]', 'c(oa=team)[ch=C H]'], says: 'Here’s the rule for words with one beat. Right after a short vowel, end with T, C, H. After a consonant or a vowel team, just C and H.' },
    { words: ['fe[tch=T C H]', 'whi[ch=C H] 🤔'], says: 'A few words break the rule: much, such, rich, and the asking word, which. They have a short vowel but no T. Just remember those.' },
    { words: ['stre[tch=T C H]', 'bran[ch=C H]'], says: 'So check what comes right before the last sound. If it’s a short vowel, put in a T. Ready to try some?' },
  ],
}, {
  id: 'double', level: 4, name: 'Double letters', about: 'Why does rabbit have two B’s?', art: ['rabbit', 'paper'],
  two: ['rabbit', 'happy', 'apple', 'kitten', 'puppy', 'dinner', 'hammer', 'button', 'summer', 'ladder', 'muffin', 'penny'],
  one: ['paper', 'tiger', 'baby', 'robot', 'music', 'pilot', 'spider', 'pony'],
  also: ['butterfly'],
  pages: [
    { words: [{ word: 'rabbit', mark: 'letters' }], says: 'Rabbit has two B’s, but you only hear one. Let’s find out why.' },
    { words: [{ word: 'rabbit', mark: 'vowel' }], says: 'Listen to the A in rabbit. It’s a short A, like the one in cat.' },
    { words: [{ word: 'paper', mark: 'vowel' }], says: 'Now listen to the A in paper. This one says its own name. That’s a long A.' },
    { words: [{ word: 'rabbit', mark: 'both' }, { word: 'paper', mark: 'both' }], says: 'Here’s the rule for the middle of a word. After a short vowel, two letters. After a long vowel, just one.' },
    { words: [{ word: 'dinner', mark: 'both' }, { word: 'diner', emoji: '🍔', at: 2, long: true, mark: 'both' }], says: 'It really matters! With two N’s, it’s dinner. With just one, it’s diner.' },
    { words: [{ word: 'lemon', emoji: '🍋', at: 2, long: false, mark: 'both' }], says: 'Most words follow the rule. A few, like lemon, don’t, so we just remember those.' },
  ],
}, {
  id: 's-es', level: 4, name: 'S or ES', about: 'Why does “foxes” end in ES?', art: ['foxes', 'frogs'],
  ask: 'E S, or just S?', think: 'Can you hear an extra beat at the end?',
  ways: [
    { label: 'E S', why: 'You can hear an extra beat at the end, so it’s E S.', hint: 'Say it for just one, then for more than one. Count the beats.',
      words: 'fox[es/s] box[es/s] bus[es/s] dish[es/s] brush[es/s] lunch[es/s]' },
    { label: 'just S', why: 'There’s no extra beat, so it’s just S.', hint: 'Say it for just one, then for more than one. Is there a new beat?',
      words: 'frog[s/es] plant[s/es] drum[s/es] sock[s/es] shell[s/es] gift[s/es]' },
  ],
  pages: [
    { words: ['frog[s=just S]', 'fox[es=E S]'], says: 'One frog, two frogs. One fox, two foxes. Why do the foxes need an E? Let’s find out.' },
    { words: ['fox[es=new beat]'], says: 'Clap for fox. That’s one beat. Now clap for foxes. That’s two! You can hear the E S, because it makes a new beat.' },
    { words: ['bus[es=E S]', 'lunch[es=E S]'], says: 'So here’s the rule. Most words that end with S, X, Z, S H or C H need E S. Buses. Lunches. Hear the new beat?' },
    { words: ['plant[s=just S]', 'drum[s=just S]'], says: 'Most other words just get an S. Plants. Drums. They still have only one beat.' },
    { words: ['bab[ies] 👶', 'm[ice] 🐁'], says: 'Some words change in their own way. One baby, two babies. One mouse, two mice. We just remember those.' },
    { words: ['dish[es=E S]', 'sock[s=just S]'], says: 'So listen to the end of the word. Is there a new beat? Then it’s E S. If not, it’s just S. Now you try some!' },
  ],
}, {
  id: 'dge', level: 4, name: 'DGE or GE', about: 'Why is there a D in bridge?', art: ['bridge', 'cage'],
  ask: 'D G E, or just G E?', think: 'Does it come right after a short vowel?',
  ways: [
    { label: 'D G E', why: 'It comes right after a short vowel, so it’s D G E.', hint: 'Listen to the vowel. Is it short, and is it right before the last sound?',
      words: 'bri[dge/ge] fu[dge/ge] ju[dge/ge] he[dge/ge] do[dge/ge] fri[dge/ge]' },
    { label: 'just G E', why: 'It doesn’t come right after a short vowel, so it’s just G E.', hint: 'Listen to what comes right before the last sound. Is it a short vowel?',
      words: 'ca[ge/dge] pa[ge/dge] sta[ge/dge] lar[ge/dge] spon[ge/dge] oran[ge/dge]' },
  ],
  pages: [
    { words: ['bri[dge=D G E]'], says: 'Bridge ends with the sound that starts jam, but there’s no J! It’s D, G, E. Let’s find out when that happens.' },
    { words: ['br(i=short I)[dge]', 'c(a=long A)[ge]'], says: 'Cage ends with the same sound, but it has no D. Listen to the vowels. Bridge has a short I. Cage has a long A.' },
    { words: ['f(u=short U)[dge=D G E]', 'p(a=long A)[ge=G E]'], says: 'Here’s the rule. Right after a short vowel, it’s D G E. After a long vowel, it’s just G E.' },
    { words: ['la(r)[ge=G E]', 'ora(n)[ge=G E]'], says: 'What if another letter gets in between? Then it’s just G E too. Large has an R there, and orange has an N.' },
    { words: ['cabb(a)[ge=no D] 🥬'], says: 'Some longer words break the rule. In cabbage, the last vowel sounds short, but there’s no D. We just remember those.' },
    { words: ['h(e)[dge=D G E]', 'st(a)[ge=G E]'], says: 'So listen to what comes right before the last sound. Is it a short vowel? Then it’s D G E. If not, just G E. Your turn!' },
  ],
}, {
  id: 'drop-e', level: 5, name: 'Drop the E', about: 'Where does the E in hope go?', art: ['baking', 'hopeful'],
  ask: 'Does the E go, or stay?', think: 'Does the ending start with a vowel?',
  ways: [
    { label: 'E goes', why: 'The ending starts with a vowel, so the E goes.', hint: 'Look at the ending. What letter does it start with?',
      words: 'bak[/e]ing hop[/e]ing smil[/e]ing danc[/e]ing skat[/e]ing hid[/e]ing' },
    { label: 'E stays', why: 'The ending starts with a consonant, so the E stays.', hint: 'Look at the ending. What letter does it start with?',
      words: 'hop[e/]ful car[e/]ful us[e/]less peac[e/]ful mov[e/]ment bas[e/]ment' },
  ],
  pages: [
    { words: ['hop[e=silent E] 🌠', 'hop(ing=no E)'], says: 'Hope ends with a silent E. But look at hoping. The E is gone! Let’s find out where it went.' },
    { words: ['hop(i=vowel)ng'], says: 'It’s because of the ending. ING starts with I, and I is a vowel. When an ending starts with a vowel, the silent E goes.' },
    { words: ['bak(i)ng', 'bak(e)r 🧑‍🍳'], says: 'Bake loses its E in baking, and in baker too. The E you see in baker belongs to the ending, E R.' },
    { words: ['hop[e=E stays]ful', 'us[e=E stays]less'], says: 'These endings start with F and L. Those are consonants, so the E stays. You can still see hope and use.' },
    { words: ['tru[ly=no E] ✅'], says: 'Most words follow the rule. A few don’t, like truly. True loses its E there, even before an L. We just remember those.' },
    { words: ['hop(i=vowel)ng', 'hop[e=E stays]ful'], says: 'So look at how the ending starts. With a vowel, the E goes. With a consonant, the E stays. Now you try!' },
  ],
}, {
  id: 'one-one-one', level: 5, name: 'Double it before ING', about: 'Why does running have two N’s?', art: ['running', 'jumping'],
  ask: 'Double it, or just one?', think: 'In the short word, is there one vowel, and only one consonant after it?',
  ways: [
    { label: 'double it', why: 'There’s one vowel, then one consonant, so the consonant is doubled.', hint: 'Take the ending off. Count the vowels, and then the consonants after them.',
      words: 'ru[nn/n]ing sto[pp/p]ed swi[mm/m]ing cla[pp/p]ing wi[nn/n]er spi[nn/n]ing' },
    { label: 'just one', why: 'There are two vowels, or two consonants at the end, so nothing is doubled.', hint: 'Take the ending off. Count the vowels, and then the consonants after them.',
      words: 'jum[p/pp]ing rai[n/nn]ing hel[p/pp]ing slee[p/pp]ing floa[t/tt]ing lou[d/dd]est' },
  ],
  pages: [
    { words: ['ru[nn=two N’s]ing'], says: 'Run has just one N. But in running, there are two! Let’s find out where the other one came from.' },
    { words: ['r(u=vowel)[n=one N] 🏃'], says: 'Look at run. It has one beat, one vowel, and one consonant after the vowel. One, one, one!' },
    { words: ['ru[nn]ing', 'sto[pp]ed'], says: 'When a word is one, one, one, we nearly always double its last letter before an ending that starts with a vowel, like ING or ED.' },
    { words: ['ju[mp=M and P]ing', 'r(ai=A and I)ning'], says: 'Jump ends with two consonants. Rain has two vowels. They aren’t one, one, one, so we don’t double anything.' },
    { words: ['ho[pp=two P’s]ing 🐇', 'ho[p=one P]ing'], says: 'It really matters! With two P’s, it’s hopping, like a bunny. With just one, it’s hoping, from the word hope.' },
    { words: ['fi[x=one X]ing 🔧', 'sno[w=one W]ing 🌨️'], says: 'One last thing. We never double W, X or Y. For other letters, count first. Is it one, one, one? Now you try!' },
  ],
}, {
  id: 'y-ies', level: 5, name: 'Y to IES', about: 'Why is it puppies, but monkeys?', art: ['puppies', 'monkeys'],
  ask: 'I E S, or Y S?', think: 'Think of just one. What letter comes right before the Y?',
  ways: [
    { label: 'I E S', why: 'There’s a consonant before the Y, so the Y turns into I E S.', hint: 'Think of just one of them. What letter comes right before the Y?',
      words: 'pupp[ies/ys] cit[ies/ys] bab[ies/ys] pon[ies/ys] stor[ies/ys] cherr[ies/ys]' },
    { label: 'Y S', why: 'There’s a vowel before the Y, so we just add S.', hint: 'Think of just one of them. What letter comes right before the Y?',
      words: 'monke[ys/ies] to[ys/ies] turke[ys/ies] valle[ys/ies] cowbo[ys/ies] birthda[ys/ies]' },
  ],
  pages: [
    { words: ['pupp[ies=I E S]', 'monke[ys=Y S]'], says: 'One puppy, two puppies. One monkey, two monkeys. Why don’t they end the same way? Let’s find out.' },
    { words: ['pup(p=consonant)[y]'], says: 'Look right before the Y in puppy. There’s a P, and P is a consonant. That’s what changes the Y.' },
    { words: ['bab[ies=I E S]', 'pon[ies=I E S]'], says: 'Here’s the rule. When you add S, and a consonant comes before the Y, the Y turns into I E S. One baby, two babies.' },
    { words: ['monk(e=vowel)[ys]', 't(o=vowel)[ys]'], says: 'But in monkey and toy, a vowel comes before the Y. So the Y stays, and we just add S.' },
    { words: ['fl[ies=I E S] 🐦', 'pl(a=vowel)[ys] 🎮'], says: 'It works for things we do, too. I fly, and a bird flies. I play, and my sister plays.' },
    { words: ['fl[y=Y stays]ing 🐦'], says: 'Before ING, the Y stays, so there aren’t two I’s together. When you add S, look right before the Y. Now you try!' },
  ],
}, {
  id: 'ie-ei', level: 6, name: 'IE or EI', about: 'Which comes first, the I or the E?', art: ['field', 'ceiling'],
  ask: 'I E, or E I?', think: 'Is there a C right before those two letters?',
  ways: [
    { label: 'I E', why: 'It has the sound in “tree”, and there’s no C right before it, so it’s I E.', hint: 'Look at the letter right before the gap. Is it a C?',
      words: 'f[ie/ei]ld sh[ie/ei]ld ch[ie/ei]f n[ie/ei]ce bel[ie/ei]ve ach[ie/ei]ve' },
    { label: 'E I', why: 'It comes right after a C, so it’s E I.', hint: 'Look right before the gap. Which letter do you see?',
      words: 'c[ei/ie]ling rec[ei/ie]ve rec[ei/ie]pt dec[ei/ie]ve perc[ei/ie]ve conc[ei/ie]ted' },
  ],
  pages: [
    { words: ['f[ie=I E]ld', 'c[ei=E I]ling'], says: 'Field and ceiling both have an I and an E, side by side. But look! They’re the other way around. Let’s find out why.' },
    { words: ['f[ie=I E]ld', 'n[ie=I E]ce'], says: 'In field and niece, I and E team up to make the sound in tree. When they do that, I usually comes first.' },
    { words: ['re(c=C)[ei=E I]ve'], says: 'But look at receive. Right after a C, they swap places, and E comes first. I before E, except after C!' },
    { words: ['n[eigh=like day]bor'], says: 'The rule is only for the sound in tree. You don’t hear that sound in neighbor, so the rule doesn’t work there.' },
    { words: ['w[ei=E I]rd 👽', 's[ei=E I]ze ✊'], says: 'And a few words break the rule, such as weird and seize. We just have to remember those.' },
    { words: ['bel[ie=I E]ve', '(c=C)[ei=E I]ling'], says: 'So when you hear the sound in tree, check for a C right before it. Then you’ll know which letter goes first. Let’s try some!' },
  ],
}, {
  id: 'tion-sion', level: 6, name: 'TION or SION', about: 'Why does vision end in SION?', art: ['nation', 'vision'],
  ask: 'T I O N, or S I O N?', think: 'Does the end sound like “shun”, or does it buzz, like “zhun”?',
  ways: [
    { label: 'T I O N', why: 'The end sounds like “shun”, so it’s T I O N.', hint: 'Listen to the end again. Is it “shun”, or “zhun”?',
      words: 'na[tion/sion] sta[tion/sion] frac[tion/sion] solu[tion/sion] direc[tion/sion] inven[tion/sion] atten[tion/sion]' },
    { label: 'S I O N', why: 'The end buzzes, like “zhun”, so it’s S I O N.', hint: 'Say the end slowly. Is it “shun”, or “zhun”?',
      words: 'vi[sion/tion] divi[sion/tion] deci[sion/tion] confu[sion/tion] explo[sion/tion] occa[sion/tion]' },
  ],
  pages: [
    { words: ['na[tion=T I O N]', 'vi[sion=S I O N]'], says: 'Nation and vision both end in I, O, N. But one has a T before that, and the other has an S. Listen, and you’ll hear why!' },
    { words: ['na[tion=shun]'], says: 'Say nation. The end sounds like shun. That sound is usually spelled T I O N, as in direction and invention.' },
    { words: ['vi[sion=zhun]'], says: 'Now say vision. This ending has a buzz in it, like the middle of treasure. It sounds like zhun.' },
    { words: ['na[tion=shun]', 'vi[sion=zhun]'], says: 'Here’s the rule for most words. If the end sounds like shun, it’s T I O N. If it sounds like zhun, it’s S I O N.' },
    { words: ['man[sion=shun] 🏡', 'mi[ssion=shun] 🚀'], says: 'Sometimes shun is spelled with an S or two, as in mansion and mission. We just have to remember those.' },
    { words: ['televi[sion=zhun]'], says: 'Now listen to the end of television. Does it buzz? Yes! So it’s S I O N. Ready to try some?' },
  ],
}];
