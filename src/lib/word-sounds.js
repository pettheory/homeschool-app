/* word-sounds.js — how each word sounds, for the clues in the reading game (window.WordSounds).
   Two clues a word: what the tricky letters do, then how each part sounds. The parts are written
   the way Bolt should say them ("cean" on its own comes out as "seen"; "shun" is right).

   word | parts, with the tricky letters in [ ] | sounds | clue
   Sounds are one for each part; `lund=lunned` shows the first and says the second. `like tree, rain` is for words of one beat: starts like "tree",
   rhymes with "rain". In a clue, {ph} is letters, so Bolt spells them out; “fun” is a word. */
const TEXT = `
cat | c-[a]t | like cup, hat | {a} makes the sound at the start of “apple”.
dog | d-[o]g | like door, log | {o} makes the sound at the start of “on”.
sun | s-[u]n | like sock, fun | {u} makes the sound at the start of “up”.
hat | h-[a]t | like house, cat | {a} makes the sound at the start of “apple”.
bed | b-[e]d | like ball, red | {e} makes the sound at the start of “egg”.
pig | p-[i]g | like pan, big | {i} makes the sound at the start of “in”.
bus | b-[u]s | like ball, us | {u} makes the sound at the start of “up”.
cup | c-[u]p | like cat, pup | {u} makes the sound at the start of “up”.
fox | f-o[x] | like fun, box | {x} makes the sound at the end of “six”.
bug | b-[u]g | like ball, hug | {u} makes the sound at the start of “up”.
hen | h-[e]n | like house, ten | {e} makes the sound at the start of “egg”.
map | m-[a]p | like moon, cap | {a} makes the sound at the start of “apple”.
red | r-[e]d | like run, bed | {e} makes the sound at the start of “egg”.
box | b-o[x] | like ball, fox | {x} makes the sound at the end of “six”.
fish | f-i[sh] | like fun, dish | {sh} makes the sound at the start of “shoe”.
ship | [sh]-ip | like shoe, lip | {sh} makes the sound at the start of “shoe”.
frog | [fr]-og | like free, log | {fr} makes the sound at the start of “free”.
duck | d-u[ck] | like dog, truck | {ck} makes the sound at the end of “back”.
milk | m-[i]lk | like moon, silk | {i} makes the sound at the start of “in”.
tree | tr-[ee] | like truck, bee | {ee} makes the sound in “feet”.
star | st-[ar] | like stop, car | {ar} makes the sound at the start of “arm”.
moon | m-[oo]n | like milk, spoon | {oo} makes the sound in “zoo”.
cake | c-[a]k[e] | like cup, lake | {e} at the end is silent. It makes {a} say its name.
bike | b-[i]k[e] | like ball, hike | {e} at the end is silent. It makes {i} say its name.
rain | r-[ai]n | like run, chain | {ai} makes the sound in “day”.
book | b-[oo]k | like ball, look | {oo} is short here, as in “good”.
snow | sn-[ow] | like snack, show | {ow} makes the sound in “go” here.
hand | h-[a]nd | like house, sand | {a} makes the sound at the start of “apple”.
train | tr-[ai]n | like tree, rain | {ai} makes the sound in “day”.
cloud | cl-[ou]d | like clap, loud | {ou} makes the sound in “out”.
smile | sm-[i]l[e] | like small, pile | {e} at the end is silent. It makes {i} say its name.
night | n-[igh]t | like nose, bright | {igh} sounds just like the word “eye”.
apple | ap-p[le] | app ull | {le} makes the sound at the end of “little”.
water | wa-t[er] | wah turr | {er} makes the sound in “her”.
beach | b-[ea]ch | like ball, teach | {ea} makes the sound in “see”.
light | l-[igh]t | like leg, night | {igh} sounds just like the word “eye”.
queen | [qu]-een | like quick, green | {qu} makes the sound at the start of “quick”.
mouse | m-[ou]se | like moon, house | {ou} makes the sound in “out”.
school | s[ch]-ool | like skip, pool | {ch} makes the sound at the start of “kite” here.
house | h-[ou]se | like hat, mouse | {ou} makes the sound in “out”.
happy | happ-[y] | hap ee | {y} at the end makes the sound in “see”.
green | gr-[ee]n | like grass, queen | {ee} makes the sound in “see”.
jump | j-[u]mp | like jam, bump | {u} makes the sound at the start of “up”.
friend | fr-[ie]nd | like frog, send | {ie} makes the sound at the start of “egg” here.
because | be-cau[s]e | bee kuz | {s} makes the sound at the start of “zoo” here.
kitchen | ki[tch]-en | kitch in | {tch} makes the sound at the start of “chin”.
rabbit | ra[bb]-it | rab it | {bb} is just one sound, like the start of “bus”.
dragon | [dr]ag-on | drag un | {dr} makes the sound at the start of “drum”.
castle | cas-[t]le | cass ull | {t} is silent.
pencil | pen-[c]il | pen sill | {c} makes the sound at the start of “sun” here.
monkey | m[o]n-key | mung key | {o} makes the sound at the start of “up” here.
rocket | ro[ck]-et | rock it | {ck} makes the sound at the end of “back”.
garden | g[ar]-den | gar den | {ar} makes the sound at the start of “arm”.
winter | win-t[er] | win turr | {er} makes the sound in “her”.
bridge | br-i[dge] | like bread, fridge | {dge} makes the sound at the start of “jam”.
thought | th-[ough]t | like think, caught | {ough} makes the sound in “saw” here.
turtle | t[ur]-tle | turr tull | {ur} makes the sound in “her”.
butterfly | but-ter-fl[y] | but turr fly | {y} sounds like the word “eye” here.
knight | [k]n-ight | like nose, light | {k} is silent. So the word starts with {n}.
island | i[s]-land | eye lund=lunned | {s} is silent. So it starts like the word “eye”.
ocean | o-[ce]an | oh shun | {ce} makes the sound at the start of “shoe” here.
beautiful | b[eau]-ti-ful | byoo=bue tuh full | {eau} sounds like the word “you” here.
elephant | el-e-[ph]ant | el uh funt | {ph} makes the sound at the start of “fun”.
dinosaur | d[i]-no-saur | dye nuh sore | {i} says its name here, as in “ice”.
mountain | mount-[ain] | mount in | {ain} sounds like the word “in” here.
favorite | fa-vor-[ite] | fay vur it | {ite} sounds like the word “it” here.
library | l[i]-brar-y | lie brare ee | {i} says its name here, as in “ice”.
surprise | sur-pri[s]e | sur prize | {s} near the end makes the sound at the start of “zoo”.
vegetable | veg[e]-ta-ble | vedge tuh bul | {e} in the middle is silent.
believe | be-l[ie]ve | buh leave | {ie} makes the sound in “see”.
weather | w[ea]th-er | weth ur | {ea} makes the sound at the start of “egg” here.
rhythm | r[hy]th-m | rith um | {h} is silent, and {y} makes the sound at the start of “in”.
necessary | ne[c]-es-sar-y | ness uh sair ee | {c} makes the sound at the start of “sun” here.
separate | sep-[a]-rate | sep uh rit | {a} in the middle makes the sound at the start of “up”.
definitely | def-i-nite-l[y] | def uh nit lee | {y} at the end makes the sound in “see”.
science | [sc]i-ence | sigh unss | {sc} makes the sound at the start of “sun” here.
chocolate | choc[o]-late | chock lit | {o} in the middle is nearly silent.
temperature | tem-per-a-[ture] | tem pur uh chur | {ture} makes the sound at the end of “picture”.
restaurant | res-t[au]-rant | ress tuh ront | {au} makes the sound at the start of “up” here.
environment | en-v[i]-ron-ment | en vye run ment | {i} says its name here, as in “ice”.
knowledge | [k]nowl-edge | nol edge | {k} is silent. So the word starts with {n}.
government | g[o]v-ern-ment | guv urn ment | {o} makes the sound at the start of “up” here.
embarrass | em-ba[r]-[r]ass | em bare us | {rr} is just one sound, like the start of “red”.
calendar | cal-en-d[ar] | cal un dur | {ar} makes the sound in “her” here.
neighbor | n[eigh]-bor | nay bur | {eigh} makes the sound in “day”.
ring | r-i[ng] | like run, king | {ng} makes the sound at the end of “song”.
crab | [cr]-ab | like cry, grab | {cr} makes the sound at the start of “cry”.
crown | cr-[ow]n | like cry, down | {ow} makes the sound in “cow” here.
shark | [sh]-ark | like shoe, park | {sh} makes the sound at the start of “shoe”.
whale | [wh]-ale | like wet, sale | {wh} makes the sound at the start of “wet”.
planet | plan-[e]t | plan it | {e} makes the sound at the start of “in” here.
comet | c[o]m-et | kom it | {o} makes the sound at the start of “on”.
dolphin | dol-[ph]in | doll fin | {ph} makes the sound at the start of “fun”.
princess | prin-[c]ess | prin sess | {c} makes the sound at the start of “sun” here.
unicorn | [u]-ni-corn | yoo nuh corn | {u} says its name here, as in “use”.
octopus | oc-t[o]-pus | ock tuh puss | {o} in the middle makes the sound at the start of “up”.
diamond | d[i]-a-mond | dye uh mund | {i} says its name here, as in “ice”.
astronaut | ast-ro-n[au]t | ast ruh nawt | {au} makes the sound in “saw” here.
telescope | tel-e-sc[o]p[e] | tell uh skope | {e} at the end is silent. It makes {o} say its name.
satellite | sat-e[ll]-ite | sat ull ite=ight | {ll} is just one sound, like the start of “leg”.`;

// "The" keeps a voice from reading the letter A as the word "a".
const letters = (s) => `the ${s.toUpperCase().split('').join(', ')}`;
const sentence = (s) => s.replace(/(^|\. )[a-z]/g, (c) => c.toUpperCase());
const all = {};
const add = (text) => text.trim().split('\n').forEach((line) => {
  const [word, parts, sounds, clue] = line.split('|').map((s) => s.trim());
  const like = sounds.startsWith('like ') && sounds.slice(5).split(', ');
  const says = (like || sounds.split(' ')).map((t) => t.split('='));
  all[word] = {
    // Each part as runs of letters: [{ runs: [{ text, tricky }], says, like }]
    parts: parts.split('-').map((p, i) => ({
      runs: p.split(/[[\]]/).map((text, n) => ({ text, tricky: n % 2 === 1 })).filter((r) => r.text),
      says: says[i][0], aloud: says[i].at(-1), like: !!like,
    })),
    clue: clue.replace(/\{(\w+)\}/g, '“$1”'),
    clueAloud: sentence(clue.replace(/\{(\w+)\}/g, (_, t) => letters(t)).replace(/[“”]/g, '')),
    aloud: like ? `It starts like ${like[0]}, and it rhymes with ${like[1]}.` : `${says.map((t) => t.at(-1)).join('... ')}.`,
  };
});
add(TEXT);

export const WordSounds = { of: (word) => all[word], words: Object.keys(all), add }; // add: words from a school book
if (typeof window !== 'undefined') window.WordSounds = WordSounds;
