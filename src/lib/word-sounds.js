/* word-sounds.js — how each word sounds, for the clues in the reading game (window.WordSounds).
   Two clues a word: what the tricky letters do, then how each part sounds. The parts are written
   the way Bolt should say them ("cean" on its own comes out as "seen"; "shun" is right).

   word | parts, with the tricky letters in [ ] | sounds | clue
   Sounds are one for each part; `lund=lunned` shows the first and says the second. `like tree, rain` is for words of one beat: starts like "tree",
   rhymes with "rain". In a clue, {ph} is letters, so Bolt spells them out; “fun” is a word. */
import { say, plain } from './exact-sounds.js';

const TEXT = `
jump | j-[u]mp | like jam, bump | {u} makes the sound at the start of “up”.
cat | c-[a]t | like cup, hat | {a} makes the sound at the start of “apple”.
dog | d-[o]g | like door, log | {o} makes the sound at the start of “on”.
sun | s-[u]n | like sock, fun | {u} makes the sound at the start of “up”.
hat | h-[a]t | like house, cat | {a} makes the sound at the start of “apple”.
pig | p-[i]g | like pan, big | {i} makes the sound at the start of “in”.
bed | b-[e]d | like ball, red | {e} makes the sound at the start of “egg”.
cup | c-[u]p | like cat, pup | {u} makes the sound at the start of “up”.
map | m-[a]p | like moon, cap | {a} makes the sound at the start of “apple”.
hen | h-[e]n | like house, ten | {e} makes the sound at the start of “egg”.
bug | b-[u]g | like ball, hug | {u} makes the sound at the start of “up”.
cap | c-[a]p | like cup, map | {a} makes the sound at the start of “apple”.
log | l-[o]g | like leg, dog | {o} makes the sound at the start of “on”.
pen | p-[e]n | like pig, hen | {e} makes the sound at the start of “egg”.
bat | b-[a]t | like bed, hat | {a} makes the sound at the start of “apple”.
lip | l-[i]p | like leg, ship | {i} makes the sound at the start of “in”.
red | r-[e]d | like run, bed | {e} makes the sound at the start of “egg”.
pot | p-[o]t | like pig, hot | {o} makes the sound in “hot”.
van | v-[a]n | like vest, can | {a} makes the sound at the start of “apple”.
bus | b-[u]s | like ball, us | {u} makes the sound at the start of “up”.
kid | k-[i]d | like key, lid | {i} makes the sound at the start of “in”.
pet | p-[e]t | like pig, jet | {e} makes the sound at the start of “egg”.
nut | n-[u]t | like net, cut | {u} makes the sound at the start of “up”.
can | c-[a]n | like cup, van | {a} makes the sound at the start of “apple”.
hop | h-[o]p | like hat, mop | {o} makes the sound in “hot”.
leg | l-[e]g | like log, egg | {e} makes the sound at the start of “egg”.
jam | j-[a]m | like jet, ham | {a} makes the sound at the start of “apple”.
tub | t-[u]b | like top, cub | {u} makes the sound at the start of “up”.
sit | s-[i]t | like sun, hit | {i} makes the sound at the start of “in”.
net | n-[e]t | like nut, wet | {e} makes the sound at the start of “egg”.
cob | c-[o]b | like cat, job | {o} makes the sound in “hot”.
cub | c-[u]b | like cat, tub | {u} makes the sound at the start of “up”.
lid | l-[i]d | like log, kid | {i} makes the sound at the start of “in”.
jet | j-[e]t | like jam, net | {e} makes the sound at the start of “egg”.
run | r-[u]n | like red, sun | {u} makes the sound at the start of “up”.
kit | k-[i]t | like key, sit | {i} makes the sound at the start of “in”.
hug | h-[u]g | like hen, bug | {u} makes the sound at the start of “up”.
fin | f-[i]n | like fox, win | {i} makes the sound at the start of “in”.
fox | f-o[x] | like fun, box | {x} makes the sound at the end of “six”.
ball | b-[all] | like bed, tall | {all} sounds just like the word “all”.
box | b-o[x] | like ball, fox | {x} makes the sound at the end of “six”.
wall | w-[all] | like wet, ball | {all} sounds just like the word “all”.
mix | m-i[x] | like map, fix | {x} makes the sound at the end of “fox”.
kiss | k-i[ss] | like kid, miss | {ss} is just one sound, like the end of “bus”.
call | c-[all] | like cat, ball | {all} sounds just like the word “all”.
chin | [ch]-in | like chip, fin | {ch} makes the sound at the start of “chair”.
sock | s-o[ck] | like sun, rock | {ck} makes the sound at the end of “back”.
shell | [sh]-ell | like shoe, bell | {sh} makes the sound at the start of “shoe”.
king | k-i[ng] | like kid, sing | {ng} makes the sound at the end of “song”.
kick | k-i[ck] | like kid, pick | {ck} makes the sound at the end of “back”.
fly | fl-[y] | like flag, my | {y} at the end sounds just like the word “eye”.
thin | [th]-in | like think, win | {th} makes the sound at the start of “thumb”.
sky | sk-[y] | like skip, fly | {y} at the end sounds just like the word “eye”.
chick | [ch]-ick | like chin, kick | {ch} makes the sound at the start of “chair”.
key | k-[ey] | like kid, see | {ey} makes the sound in “see” here.
flag | [fl]-ag | like fly, bag | {fl} makes the sound at the start of “fly”.
fish | f-i[sh] | like fun, dish | {sh} makes the sound at the start of “shoe”.
frog | [fr]-og | like free, log | {fr} makes the sound at the start of “free”.
nest | n-e[st] | like nut, best | {st} makes the sound at the end of “fast”.
duck | d-u[ck] | like dog, truck | {ck} makes the sound at the end of “back”.
ship | [sh]-ip | like shoe, lip | {sh} makes the sound at the start of “shoe”.
crab | [cr]-ab | like cry, grab | {cr} makes the sound at the start of “cry”.
hand | h-[a]nd | like house, sand | {a} makes the sound at the start of “apple”.
snack | sn-a[ck] | like snap, back | {ck} makes the sound at the end of “sock”.
swim | [sw]-im | like sweep, him | {sw} makes the sound at the start of “sweet”.
bell | b-e[ll] | like bat, tell | {ll} makes just one sound, the one at the end of “fill”.
milk | m-[i]lk | like moon, silk | {i} makes the sound at the start of “in”.
drum | [dr]-um | like drop, gum | {dr} makes the sound at the start of “drip”.
brush | br-u[sh] | like brown, crush | {sh} makes the sound at the end of “wish”.
truck | tr-u[ck] | like train, luck | {ck} makes the sound at the end of “pick”.
stop | [st]-op | like stick, hop | {st} makes the sound at the start of “step”.
hill | h-i[ll] | like hat, fill | {ll} makes just one sound, the one at the end of “tell”.
bath | b-a[th] | like boy, math | {th} makes the sound at the start of “thumb”.
tent | t-e[nt] | like top, went | {nt} makes the sound at the end of “ant”.
clock | cl-o[ck] | like clap, rock | {ck} makes the sound at the end of “kick”.
pinch | p-in[ch] | like pot, inch | {ch} makes the sound at the start of “chin”.
black | bl-a[ck] | like blue, pack | {ck} makes the sound at the end of “rock”.
ring | r-i[ng] | like run, king | {ng} makes the sound at the end of “song”.
grass | gr-a[ss] | like green, pass | {ss} makes just one sound, the one at the end of “kiss”.
chop | [ch]-op | like chin, hop | {ch} makes the sound at the start of “cheese”.
skunk | sk-u[nk] | like skip, junk | {nk} makes the sound at the end of “pink”.
dress | dr-e[ss] | like drum, mess | {ss} makes just one sound, the one at the end of “class”.
brick | br-i[ck] | like bread, kick | {ck} makes the sound at the end of “duck”.
shelf | [sh]-elf | like shop, self | {sh} makes the sound at the start of “shoe”.
song | s-o[ng] | like sit, long | {ng} makes the sound at the end of “king”.
cliff | cl-i[ff] | like clean, sniff | {ff} makes just one sound, the one at the end of “off”.
wink | w-i[nk] | like wet, pink | {nk} makes the sound at the end of “bank”.
buzz | b-u[zz] | like big, fuzz | {zz} makes just one sound, the one at the start of “zoo”.
think | [th]-ink | like thumb, drink | {th} makes the sound at the start of “thin”.
sniff | sn-i[ff] | like snap, cliff | {ff} makes just one sound, the one at the start of “fan”.
tree | tr-[ee] | like truck, bee | {ee} makes the sound in “feet”.
cake | c-[a]k[e] | like cup, lake | {e} at the end is silent. It makes {a} say its name.
moon | m-[oo]n | like milk, spoon | {oo} makes the sound in “zoo”.
lake | l-[a]k[e] | like leg, make | {e} at the end is silent. It makes {a} say its name.
star | st-[ar] | like stop, car | {ar} makes the sound at the start of “arm”.
sheep | sh-[ee]p | like shop, keep | {ee} makes the sound at the end of “see”.
kite | k-[i]t[e] | like keep, bite | {e} at the end is silent. It makes {i} say its name.
book | b-[oo]k | like ball, look | {oo} is short here, as in “good”.
corn | c-[or]n | like cat, horn | {or} makes the same sound as the word “or”.
snake | sn-[a]k[e] | like snip, make | {e} at the end is silent. It makes {a} say its name.
hook | h-[oo]k | like hop, cook | {oo} makes a short sound here, the one in “good”.
three | [th]r-ee | like throw, bee | {th} makes the sound at the start of “thin”.
rope | r-[o]p[e] | like run, hope | {e} at the end is silent. It makes {o} say its name.
farm | f-[ar]m | like fish, arm | {ar} makes the sound at the end of “car”.
fork | f-[or]k | like fan, cork | {or} makes the same sound as the word “or”.
bike | b-[i]k[e] | like ball, hike | {e} at the end is silent. It makes {i} say its name.
foot | f-[oo]t | like fun, put | {oo} makes a short sound here, the one in “book”.
wheel | [wh]-eel | like win, feel | {wh} makes the sound at the start of “wet”.
bone | b-[o]n[e] | like bat, cone | {e} at the end is silent. It makes {o} say its name.
roof | r-[oo]f | like red, goof | {oo} makes the sound in the middle of “moon”.
dark | d-[ar]k | like dig, park | {ar} makes the sound at the end of “star”.
cube | c-[u]b[e] | like cute, tube | {e} at the end is silent. It makes {u} say its name.
snow | sn-[ow] | like snack, show | {ow} makes the sound in “go” here.
tooth | t-[oo]th | like ten, booth | {oo} makes the sound at the end of “zoo”.
globe | gl-[o]b[e] | like glad, robe | {e} at the end is silent. It makes {o} say its name.
rain | r-[ai]n | like run, chain | {ai} makes the sound in “day”.
tool | t-[oo]l | like tap, cool | {oo} makes the sound in the middle of “food”.
leaf | l-[ea]f | like lip, beef | {ea} makes the sound at the end of “sea”.
girl | g-[ir]l | like good, curl | {ir} makes the sound in the middle of “bird”.
play | pl-[ay] | like plane, day | {ay} makes the sound at the end of “day”.
green | gr-[ee]n | like grass, queen | {ee} makes the sound in “see”.
train | tr-[ai]n | like tree, rain | {ai} makes the sound in “day”.
dream | dr-[ea]m | like drum, team | {ea} makes the sound in “see”.
smile | sm-[i]l[e] | like small, pile | {e} at the end is silent. It makes {i} say its name.
goat | g-[oa]t | like gum, boat | {oa} makes the sound in “so”.
snail | sn-[ai]l | like snow, mail | {ai} makes the sound in “day”.
mail | m-[ai]l | like moon, pail | {ai} makes the sound in “day”.
beach | b-[ea]ch | like ball, teach | {ea} makes the sound in “see”.
hay | h-[ay] | like hat, day | {ay} makes the sound at the end of “day”.
night | n-[igh]t | like nose, bright | {igh} sounds just like the word “eye”.
sail | s-[ai]l | like sun, pail | {ai} makes the sound in “day”.
peach | p-[ea]ch | like pig, teach | {ea} makes the sound in “see”.
light | l-[igh]t | like leg, night | {igh} sounds just like the word “eye”.
clay | cl-[ay] | like clap, day | {ay} makes the sound at the end of “day”.
house | h-[ou]se | like hat, mouse | {ou} makes the sound in “out”.
paint | p-[ai]nt | like pig, faint | {ai} makes the sound in “day”.
mouse | m-[ou]se | like moon, house | {ou} makes the sound in “out”.
bright | br-[igh]t | like bread, light | {igh} sounds just like the word “eye”.
spray | spr-[ay] | like spring, day | {ay} makes the sound at the end of “day”.
cloud | cl-[ou]d | like clap, loud | {ou} makes the sound in “out”.
rainbow | rain-b[ow] | rain boe | {ow} makes the sound in “go” here.
crown | cr-[ow]n | like cry, down | {ow} makes the sound in “cow” here.
chain | ch-[ai]n | like chin, rain | {ai} makes the sound in “day”.
toy | t-[oy] | like ten, boy | {oy} makes the sound at the end of “boy”.
pouch | p-[ou]ch | like pig, couch | {ou} makes the sound in “out”.
boy | b-[oy] | like bed, toy | {oy} makes the sound at the end of “toy”.
coin | c-[oi]n | like cat, join | {oi} makes the sound at the start of “oil”.
shark | [sh]-ark | like shoe, park | {sh} makes the sound at the start of “shoe”.
soil | s-[oi]l | like sun, oil | {oi} makes the sound in “coin”.
paw | p-[aw] | like pig, saw | {aw} makes the sound at the end of “saw”.
boil | b-[oi]l | like bed, oil | {oi} makes the sound in “coin”.
happy | happ-[y] | hap ee | {y} at the end makes the sound in “see”.
point | p-[oi]nt | like pig, joint | {oi} makes the sound in “coin”.
blue | bl-[ue] | like black, glue | {ue} makes the sound in “zoo”.
cowboy | cow-b[oy] | cow boy | {oy} makes the sound at the end of “toy”.
water | wa-t[er] | wah turr | {er} makes the sound in “her”.
crayon | cr[ay]-on | cray on=ahn | {ay} makes the sound at the end of “day”.
stew | st-[ew] | like stop, new | {ew} makes the sound in “zoo”.
bird | b-[ir]d | like bed, word | {ir} makes the sound in “her”.
flower | fl[ow]-er | flou=flau er | {ow} makes the sound in “cow” here.
enjoy | en-j[oy] | en=in joy | {oy} makes the sound at the end of “boy”.
queen | [qu]-een | like quick, green | {qu} makes the sound at the start of “quick”.
nurse | n-[ur]se | like net, purse | {ur} makes the sound in “her”.
whale | [wh]-ale | like wet, sale | {wh} makes the sound at the start of “wet”.
birthday | b[ir]th-day | birth day | {ir} makes the sound in “her”.
lunch | l-un[ch] | like leg, munch | {ch} makes the sound at the start of “chin”.
noise | n-[oi]se | like net, toys | {oi} makes the sound in “coin”.
school | s[ch]-ool | like skip, pool | {ch} makes the sound at the start of “kite” here.
coach | c-[oa]ch | like cat, roach | {oa} makes the sound in “go”.
voice | v-oi[ce] | like van, choice | {ce} makes the sound at the end of “bus”.
branch | br-an[ch] | like bread, ranch | {ch} makes the sound at the start of “chin”.
apple | ap-p[le] | app ull | {le} makes the sound at the end of “little”.
catch | c-a[tch] | like cat, match | {tch} makes the sound at the start of “chin”.
city | [c]it-y | sit ee | {c} makes the sound at the start of “sun” here.
match | m-a[tch] | like moon, patch | {tch} makes the sound at the start of “chin”.
quiet | [qu]i-et | kwy ut | {qu} makes the sound at the start of “quick”.
royal | r[oy]-al | roy ull | {oy} makes the sound at the end of “toy”.
hatch | h-a[tch] | like hat, match | {tch} makes the sound at the start of “chin”.
magic | ma[g]-ic | madge ick | {g} makes the sound at the start of “jam” here.
patch | p-a[tch] | like pig, scratch | {tch} makes the sound at the start of “chin”.
knee | [k]n-ee | like nose, see | {k} is silent. So the word starts with {n}.
saucer | s[au]-cer | saw sir | {au} makes the sound in “saw”.
fetch | f-e[tch] | like fun, stretch | {tch} makes the sound at the start of “chin”.
oyster | [oy]-ster | oy stir | {oy} makes the sound at the end of “boy”.
write | [w]r-ite | like run, kite | {w} is silent. So the word starts with {r}.
stretch | str-e[tch] | like string, fetch | {tch} makes the sound at the start of “chin”.
thumb | th-um[b] | like think, gum | {b} at the end is silent.
basket | bas-k[e]t | bass kit | {e} makes the sound at the start of “in” here.
rabbit | ra[bb]-it | rab it | {bb} is just one sound, like the start of “bus”.
sunset | sun-s[e]t | sun set | {e} makes the sound at the start of “egg”.
frogs | fr-og[s] | like free, dogs | {s} makes the sound at the start of “zoo” here.
picnic | pic-ni[c] | pick nick | {c} makes the sound at the end of “back”.
foxes | fox-[es] | fox iz | {es} sounds like the word “is” here.
popcorn | pop-c[or]n | pop corn | {or} makes the sound in “for”.
magnet | mag-n[e]t | mag nit | {e} makes the sound at the start of “in” here.
plants | pl-ant[s] | like play, ants | {s} makes the sound at the start of “sun”.
rocket | ro[ck]-et | rock it | {ck} makes the sound at the end of “back”.
winter | win-t[er] | win turr | {er} makes the sound in “her”.
cage | c-a[ge] | like cat, page | {ge} makes the sound at the start of “jam”.
cactus | cac-t[u]s | cack tuss | {u} makes the sound at the start of “up”.
boxes | box-[es] | box iz | {es} sounds like the word “is” here.
candle | can-d[le] | can dull | {le} makes the sound at the end of “little”.
planet | plan-[e]t | plan it | {e} makes the sound at the start of “in” here.
drums | dr-um[s] | like drop, plums | {s} makes the sound at the start of “zoo” here.
spaceship | spa[ce]-ship | space ship | {ce} makes the sound at the start of “sun”.
page | p-a[ge] | like pan, cage | {ge} makes the sound at the start of “jam”.
pencil | pen-[c]il | pen sill | {c} makes the sound at the start of “sun” here.
lobster | lob-st[er] | lob stir | {er} makes the sound in “her”.
dishes | dish-[es] | dish iz | {es} sounds like the word “is” here.
puzzle | pu[zz]-le | puzz ull | {zz} is just one sound, like the start of “zoo”.
bridge | br-i[dge] | like bread, fridge | {dge} makes the sound at the start of “jam”.
garden | g[ar]-den | gar den | {ar} makes the sound at the start of “arm”.
socks | s-o[ck]s | like sun, rocks | {ck} makes the sound at the end of “back”.
moonlight | moon-l[igh]t | moon light | {igh} sounds just like the word “eye”.
fudge | f-u[dge] | like fun, judge | {dge} makes the sound at the start of “jam”.
comet | c[o]m-et | kom it | {o} makes the sound at the start of “on”.
dragon | [dr]ag-on | drag un | {dr} makes the sound at the start of “drum”.
tulip | t[u]-lip | two lip | {u} makes the sound in “zoo” here.
brushes | brush-[es] | brush iz | {es} sounds like the word “is” here.
pickle | pi[ck]-le | pick ull | {ck} makes the sound at the end of “back”.
large | l-ar[ge] | like lamp, charge | {ge} makes the sound at the start of “jam”.
shells | sh-ell[s] | like shoe, bells | {s} makes the sound at the start of “zoo” here.
friend | fr-[ie]nd | like frog, send | {ie} makes the sound at the start of “egg” here.
doctor | doc-t[or] | dock turr | {or} makes the sound in “her” here.
dodge | d-o[dge] | like dog, lodge | {dge} makes the sound at the start of “jam”.
sailboat | s[ai]l-boat | sail boat | {ai} makes the sound in “day”.
jungle | jun-g[le] | jun gull | {le} makes the sound at the end of “little”.
buses | bus-[es] | bus iz | {es} sounds like the word “is” here.
open | [o]-pen | oh pun | {o} says its name here, as in “go”.
stage | st-a[ge] | like stop, page | {ge} makes the sound at the start of “jam”.
monkey | m[o]n-key | mung key | {o} makes the sound at the start of “up” here.
tractor | trac-t[or] | track turr | {or} makes the sound in “her” here.
kitchen | ki[tch]-en | kitch in | {tch} makes the sound at the start of “chin”.
gifts | g-ift[s] | like goat, lifts | {s} makes the sound at the start of “sun”.
sparkle | sp[ar]-kle | spar cull | {ar} makes the sound at the start of “arm”.
hedge | h-e[dge] | like hat, edge | {dge} makes the sound at the start of “jam”.
honey | h[o]n-ey | hun ee | {o} makes the sound at the start of “up” here.
zebra | z[e]-bra | zee bruh | {e} says its name here, as in “me”.
lunches | lunch-[es] | lunch iz | {es} sounds like the word “is” here.
mirror | mi[rr]-or | meer ur | {rr} is just one sound, like the start of “red”.
dolphin | dol-[ph]in | doll fin | {ph} makes the sound at the start of “fun”.
glove | gl-[o]ve | like glad, love | {o} makes the sound at the start of “up” here.
sponge | sp-[o]nge | like spoon, plunge | {o} makes the sound at the start of “up” here.
turtle | t[ur]-tle | turr tull | {ur} makes the sound in “her”.
judge | j-u[dge] | like jump, fudge | {dge} makes the sound at the start of “jam”.
orange | or-an[ge] | or inj | {ge} makes the sound at the start of “jam”.
sugar | [s]ug-ar | shug ur | {s} makes the sound at the start of “shoe” here.
castle | cas-[t]le | cass ull | {t} is silent.
because | be-cau[s]e | bee kuz | {s} makes the sound at the start of “zoo” here.
fridge | fr-i[dge] | like frog, bridge | {dge} makes the sound at the start of “jam”.
station | sta-[tion] | stay shun | {tion} sounds like “shun”.
thought | th-[ough]t | like think, caught | {ough} makes the sound in “saw” here.
lotion | lo-[tion] | low shun | {tion} sounds like “shun”.
jumping | j[u]mp-ing | jump ing | {u} makes the sound at the start of “up”.
running | ru[nn]-ing | run ing | {nn} is just one sound, like the end of “sun”.
toys | t-[oy]s | like top, boys | {oy} makes the sound at the end of “boy”.
unlock | un-lo[ck] | un lock | {ck} makes the sound at the end of “back”.
baking | b[a]k-ing | bake ing | {a} says its name here, as in “cake”.
helping | h[e]lp-ing | help ing | {e} makes the sound at the start of “egg”.
butterfly | but-ter-fl[y] | but turr fly | {y} sounds like the word “eye” here.
puppies | pupp-[ies] | pup ees | {ie} makes the sound in “see” here.
stopped | st-opp[ed] | like star, hopped | {ed} makes the sound at the start of “ten” here.
listen | lis-[t]en | liss un | {t} is silent.
hoping | h[o]p-ing | hope ing | {o} says its name here, as in “rope”.
monkeys | mon-k[ey]s | mung keys | {ey} makes the sound in “see” here.
sleeping | sl[ee]p-ing | sleep ing | {ee} makes the sound in “feet”.
octopus | oc-t[o]-pus | ock tuh puss | {o} in the middle makes the sound at the start of “up”.
swimming | swi[mm]-ing | swim ing | {mm} is just one sound, like the end of “ham”.
careful | c[are]-ful | care full | {are} sounds just like the word “air”.
hiding | h[i]d-ing | hide ing | {i} says its name here, as in “ride”.
babies | ba-b[ies] | bay bees | {ie} makes the sound in “see” here.
raining | r[ai]n-ing | rain ing | {ai} makes the sound in “day”.
wrist | [wr]-ist | like run, list | {w} is silent. So the word starts with {r}.
winner | winn-[er] | win ur | {er} makes the sound in “her”.
princess | prin-[c]ess | prin sess | {c} makes the sound at the start of “sun” here.
smiling | sm[i]l-ing | smile ing | {i} says its name here, as in “pile”.
mistake | mis-t[a]k[e] | miss take | {e} at the end is silent. It makes {a} say its name.
ponies | p[o]-nies | poh knees | {o} says its name here, as in “go”.
unicorn | [u]-ni-corn | yoo nuh corn | {u} says its name here, as in “use”.
clapping | cla[pp]-ing | clap ing | {pp} is just one sound, like the end of “cup”.
hopeful | hope-[ful] | hope full | {ful} sounds almost like the word “full”.
loudest | l[ou]d-est | loud ist | {ou} makes the sound in “out”.
animal | an-[i]-mal | an=ann uh mull | {i} is hard to hear. It makes the sound at the start of “up” here.
turkeys | t[ur]-keys | ter keys | {ur} makes the sound in “her”.
gnome | [gn]-ome | like nose, home | {g} is silent. So the word starts with {n}.
skating | sk[a]t-ing | skate ing | {a} says its name here, as in “gate”.
useless | u[s]e-less | yoose liss | {s} makes the sound at the start of “sun” here.
question | ques-[tion] | kwess chun | {tion} sounds like “chun” here.
cities | [c]it-ies | sit ees | {c} makes the sound at the start of “sun” here.
spinning | spi[nn]-ing | spin ing | {nn} is just one sound, like the end of “fun”.
knight | [k]n-ight | like nose, light | {k} is silent. So the word starts with {n}.
floating | fl[oa]t-ing | float ing | {oa} makes the sound in “boat”.
darkness | d[ar]k-ness | dark niss | {ar} makes the sound at the start of “arm”.
surprise | sur-pri[s]e | sur prize | {s} near the end makes the sound at the start of “zoo”.
stories | st[or]-ies | store ees | {or} sounds just like the word “or”.
dancing | dan-[c]ing | dan sing | {c} makes the sound at the start of “sun” here.
cowboys | c[ow]-boys | cow boys | {ow} makes the sound in “now”.
dinosaur | d[i]-no-saur | dye nuh sore | {i} says its name here, as in “ice”.
movement | m[o]ve-ment | moove ment=munt | {o} makes the sound in “zoo” here.
elephant | el-e-[ph]ant | el uh funt | {ph} makes the sound at the start of “fun”.
rebuild | re-b[ui]ld | ree billed | {ui} makes the sound at the start of “in” here.
collection | col-lec-[tion] | kuh leck shun | {tion} sounds like “shun”.
cherries | [ch]err-ies | chair ees | {ch} makes the sound at the start of “chin”.
island | i[s]-land | eye lund=lunned | {s} is silent. So it starts like the word “eye”.
basement | b[a]se-ment | base ment=munt | {a} says its name here, as in “case”.
weather | w[ea]th-er | weth ur | {ea} makes the sound at the start of “egg” here.
birthdays | b[ir]th-days | birth days | {ir} makes the sound in “her”.
enough | e-n[ough] | ee nuff | {ough} sounds like “uff” here.
peaceful | p[ea]ce-ful | peace full | {ea} makes the sound in “see”.
hospital | hos-pit-[al] | hos=hahss pit ull | {al} makes the sound at the end of “little”.
valleys | vall-[ey]s | val ees | {ey} makes the sound in “see” here.
ocean | o-[ce]an | oh shun | {ce} makes the sound at the start of “shoe” here.
diamond | d[i]-a-mond | dye uh mund | {i} says its name here, as in “ice”.
favorite | fa-vor-[ite] | fay vur it | {ite} sounds like the word “it” here.
disappear | dis-ap-p[ear] | dis uh peer | {ear} sounds just like the word “ear”.
library | l[i]-brar-y | lie brare ee | {i} says its name here, as in “ice”.
mountain | mount-[ain] | mount in | {ain} sounds like the word “in” here.
different | diff[e]-rent | diff runt | {e} in the middle is nearly silent.
believe | be-l[ie]ve | buh leave | {ie} makes the sound in “see”.
treasure | tr[ea]-sure | trezh er | {ea} makes the sound at the start of “egg” here.
straight | str-[aigh]t | like street, late | {aigh} makes the sound in “day” here.
although | al-th[ough] | all though | {ough} makes the sound in “go” here.
vegetable | veg[e]-ta-ble | vedge tuh bul | {e} in the middle is silent.
satellite | sat-e[ll]-ite | sat ull ite=ight | {ll} is just one sound, like the start of “leg”.
beautiful | b[eau]-ti-ful | byoo=bue tuh full | {eau} sounds like the word “you” here.
field | f-[ie]ld | like fish, peeled | {ie} makes the sound in “tree”.
nation | na-[tion] | nay shun | {tion} sounds like the word “shun”.
anchor | an-[ch]or | ang kur | {ch} makes the sound at the start of “kite” here.
vision | vi-[sion] | vih zhun | {si} makes the sound in the middle of “treasure”.
science | [sc]i-ence | sigh unss | {sc} makes the sound at the start of “sun” here.
chief | ch-[ie]f | like chin, leaf | {ie} makes the sound in “tree”.
distance | dis-t[a]nce | diss tunss | {a} makes the sound at the start of “up” here.
trophy | tro-[ph]y | troh fee | {ph} makes the sound at the start of “fun”.
calendar | cal-en-d[ar] | cal un dur | {ar} makes the sound in “her” here.
solution | so-lu-[tion] | suh loo shun | {tion} sounds like the word “shun”.
shield | sh-[ie]ld | like shoe, field | {ie} makes the sound in “tree”.
division | di-vi-[sion] | duh vih zhun | {si} makes the sound in the middle of “treasure”.
neighbor | n[eigh]-bor | nay bur | {eigh} makes the sound in “day”.
receive | re-c[ei]ve | ruh seev | {ei} makes the sound in “tree” here.
entrance | en-tr[a]nce | en trunss | {a} makes the sound at the start of “up” here.
fraction | frac-[tion] | frack shun | {tion} sounds like the word “shun”.
ceiling | c[ei]l-ing | seel ing | {ei} makes the sound in “tree” here.
curious | cu-ri-[ous] | cure ee us | {ous} sounds like the word “us”.
astronaut | ast-ro-n[au]t | ast ruh nawt | {au} makes the sound in “saw” here.
photograph | [ph]o-to-gra[ph] | foh tuh graff | {ph} makes the sound at the start of “fun”, both times.
decision | de-ci-[sion] | duh sih zhun | {si} makes the sound in the middle of “treasure”.
niece | n-[ie]ce | like nose, piece | {ie} makes the sound in “tree”.
telescope | tel-e-sc[o]p[e] | tell uh skope | {e} at the end is silent. It makes {o} say its name.
enormous | e-nor-m[ous] | ee nor muss | {ous} sounds like the word “us”.
direction | di-rec-[tion] | duh reck shun | {tion} sounds like the word “shun”.
submarine | sub-ma-r[i]ne | sub muh reen=rheen | {i} makes the sound in “tree” here.
chocolate | choc[o]-late | chock lit | {o} in the middle is nearly silent.
receipt | re-cei[p]t | ruh seet | {p} is silent. So the end sounds like “seat”.
structure | struc-[ture] | struck chur | {ture} makes the sound at the end of “picture”.
television | tel-e-vi-[sion] | tell uh vih zhun | {si} makes the sound in the middle of “treasure”.
invisible | in-vi[s]-i-ble | in viz uh bul | {s} makes the sound at the start of “zoo” here.
knowledge | [k]nowl-edge | nol edge | {k} is silent. So the word starts with {n}.
invention | in-ven-[tion] | in ven shun | {tion} sounds like the word “shun”.
delicious | de-li-[ci]ous | duh lih shuss | {ci} makes the sound at the start of “shoe” here.
column | col-um[n] | koll um | {n} at the end is silent.
achieve | a-ch[ie]ve | uh cheev | {ie} makes the sound in “tree”.
microscope | m[i]-cro-scope | my kruh skope | {i} says its name here, as in “ice”.
confusion | con-fu-[sion] | kun fyoo=few zhun | {si} makes the sound in the middle of “treasure”.
character | [ch]ar-ac-ter | care ick ter | {ch} makes the sound at the start of “kite” here.
separate | sep-[a]-rate | sep uh rit | {a} in the middle makes the sound at the start of “up”.
transport | trans-p[or]t | tranz=trans port | {or} makes the sound in “corn”.
attention | at-ten-[tion] | uh ten shun | {tion} sounds like the word “shun”.
temperature | tem-per-a-[ture] | tem pur uh chur | {ture} makes the sound at the end of “picture”.
explosion | ex-plo-[sion] | ick sploh zhun | {si} makes the sound in the middle of “treasure”.
audience | [au]-di-ence | aw dee unss | {au} makes the sound in “saw” here.
foreign | for-ei[g]n | for in | {g} is silent. So the end sounds like “in”.
interview | in-ter-v[iew] | in tur=ter vyoo=view | {iew} sounds like the word “you” here.
deceive | de-c[ei]ve | duh seev | {ei} makes the sound in “tree” here.
orchestra | or-[ch]es-tra | or kiss truh | {ch} makes the sound at the start of “kite” here.
incredible | in-cred-i-b[le] | in kred uh bul | {le} makes the sound at the end of “little”.
government | g[o]v-ern-ment | guv urn ment | {o} makes the sound at the start of “up” here.
aquarium | a-[qu]ar-i-um | uh kwair ee um | {qu} makes the sound at the start of “quick”.
occasion | oc-ca-[sion] | uh kay zhun | {si} makes the sound in the middle of “treasure”.
schedule | s[ch]ed-ule | skedge ool | {ch} makes the sound at the start of “kite” here.
definitely | def-i-nite-l[y] | def uh nit lee | {y} at the end makes the sound in “see”.
comfortable | c[o]m-fort-a-ble | kum furt uh bul | The first {o} makes the sound at the start of “up” here.
perceive | per-c[ei]ve | pur seev | {ei} makes the sound in “tree” here.
environment | en-v[i]-ron-ment | en vye run ment | {i} says its name here, as in “ice”.
biography | bi-og-ra-[ph]y | by og ruh fee | {ph} makes the sound at the start of “fun”.
atmosphere | at-mos-[ph]ere | at muh sfeer=sphere | {ph} makes the sound at the start of “fun”.
restaurant | res-t[au]-rant | ress tuh ront | {au} makes the sound at the start of “up” here.
embarrass | em-ba[r]-[r]ass | em bare us | {rr} is just one sound, like the start of “red”.
conceited | con-c[ei]t-ed | kun seet id | {ei} makes the sound in “tree” here.
necessary | ne[c]-es-sar-y | ness uh sair ee | {c} makes the sound at the start of “sun” here.
rhythm | r[hy]th-m | rith um | {h} is silent, and {y} makes the sound at the start of “in”.
accommodate | ac-com-mo-d[a]t[e] | uh kom uh date | {e} at the end is silent. It makes the last {a} say its name.`;

const letters = (s) => s.toUpperCase().split('').join(', ');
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
    clueAloud: sentence(clue.replace(/(\b(?:first|last) )?\{(\w+)\}/g, (_, which, t) => (which || 'the ') + letters(t)).replace(/[“”]/g, '')),
    // Without the tags, for whatever isn’t a voice.
    get aloud() { return plain(this.exact); },
    exact: like ? `It starts like ${like[0]}, and it rhymes with ${like[1]}.` : `${says.map((t) => say(t.at(-1))).join('… ')}.`,
  };
});
add(TEXT);
// The double letters lesson's own words, which are in no level.
add(`
kitten | ki[tt]-en | kit un | {tt} is just one sound, like the end of “cat”.
puppy | pu[pp]-y | pup ee | {pp} is just one sound, like the end of “cup”.
dinner | di[nn]-er | din ur | {nn} is just one sound, like the end of “fun”.
hammer | ha[mm]-er | ham ur | {mm} is just one sound, like the end of “jam”.
button | bu[tt]-on | but un | {tt} is just one sound, like the end of “cat”.
summer | su[mm]-er | sum ur | {mm} is just one sound, like the end of “ham”.
ladder | la[dd]-er | lad ur | {dd} is just one sound, like the end of “bed”.
muffin | mu[ff]-in | muff in | {ff} is just one sound, like the end of “off”.
penny | pe[nn]-y | pen ee | {nn} is just one sound, like the end of “ten”.
paper | p[a]-per | pay pur | {a} says its name here, as in “cake”.
tiger | t[i]-ger | tie gur | {i} says its name here, as in “ice”.
baby | b[a]-by | bay bee | {a} says its name here, as in “cake”.
robot | r[o]-bot | roh bot | {o} says its name here, as in “go”.
music | m[u]-sic | mew zick | {u} says its name here, as in “cube”.
pilot | p[i]-lot | pie lut | {i} says its name here, as in “ice”.
spider | sp[i]-der | spy dur | {i} says its name here, as in “ice”.
pony | p[o]-ny | poh nee | {o} says its name here, as in “go”.`);

export const WordSounds = { of: (word) => all[word], words: Object.keys(all), add }; // add: words from a school book
if (typeof window !== 'undefined') window.WordSounds = WordSounds;
