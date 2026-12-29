/* exact-sounds.js — how things are really said, so no voice has to guess (used by word-sounds.js, lines.js
   and server/voice.js). A voice handed "sta — tion" says "stah tee-on", "A Y" comes out as "a Y", and
   "two L’s" as "two L S". So a line can carry the sound itself: <say as="ʃʌn">shun</say>. A voice that takes
   exact sounds is given those (toKokoro, toIPA); any other reads the word between the tags. */

// Every part of a word, as word-sounds.js writes it, and its sound in the International Phonetic Alphabet.
const PARTS = Object.fromEntries(`
ahn ɑn · all ɔl · ang æŋ · ann æn · app æp · ast æst · at æt · aw ɔ · bake beɪk · bare bɛɹ · base beɪs · bass bæs · bay beɪ · bee bi · bees biz
billed bɪld · birth bɜɹθ · boat boʊt · boe boʊ · bot bɑt · box bɑks · boy bɔɪ · boys bɔɪz · brare bɹɛɹ · bruh bɹʌ · brush bɹʌʃ · bue bju · buh bʌ
bul bʌl · bur bɜɹ · bus bʌs · but bʌt · by baɪ · cack kæk · cal kæl · can kæn · care kɛɹ · cass kæs · chair tʃɛɹ · cheev tʃiv · chock tʃɑk · chun tʃʌn
chur tʃɜɹ · clap klæp · corn kɔɹn · cow kaʊ · cray kɹeɪ · cull kʌl · cure kjʊɹ · dan dæn · dark dɑɹk · date deɪt · day deɪ · days deɪz · dee di
def dɛf · den dɛn · diff dɪf · dis dɪs · dish dɪʃ · din dɪn · diss dɪs · dock dɑk · doll dɑl · drag dɹæɡ · duh dʌ · dull dʌl · dur dɜɹ · dye daɪ · edge ɛdʒ
ee i · ees iz · el ɛl · em ɛm · en ɛn · er ɜɹ · eye aɪ · fay feɪ · fee fi · few fju · fin fɪn · flau flaʊ · float floʊt · fly flaɪ · foh foʊ · for fɔɹ
fox fɑks · frack fɹæk · full fʊl · funt fʌnt · furt fɜɹt · gar ɡɑɹ · geth ɡɛð · graff ɡɹæf · gull ɡʌl · gur ɡɜɹ · guv ɡʌv · hahss hɑs · ham hæm · hap hæp
help hɛlp · hide haɪd · hope hoʊp · hun hʌn · ick ɪk · id ɪd · ight aɪt · in ɪn · ing ɪŋ · inj ɪndʒ · inter ɪntɜɹ · ist ɪst · it ɪt · iz ɪz · joy dʒɔɪ
jump dʒʌmp · jun dʒʌn · kay keɪ · key ki · keys kiz · kiss kɪs · kit kɪt · kitch kɪtʃ · knees niz · koll kɑl · kom kɑm · kred kɹɛd · kruh kɹʌ · kuh kʌ
kum kʌm · kun kʌn · kur kɜɹ · kuz kʌz · kwair kwɛɹ · kwess kwɛs · kwy kwaɪ · lad læd · leave liv · leck lɛk · lee li · lie laɪ · light laɪt · lih lɪ
lip lɪp · liss lɪs · lit lɪt · lob lɑb · lock lɑk · loo lu · loud laʊd · low loʊ · lunch lʌntʃ · lunned lʌnd · lut lʌt · madge mædʒ · mag mæɡ
meer mɪɹ · ment mɛnt · mew mju · miss mɪs · moon mun · moove muv · mount maʊnt · muff mʌf · muh mʌ · mull mʌl · mund mʌnd · mung mʌŋ · munt mʌnt
muss mʌs · my maɪ · nawt nɔt · nay neɪ · nee ni · ness nɛs · nick nɪk · niss nɪs · nit nɪt · no noʊ · nol nɑl · nor nɔɹ · nuff nʌf · nuh nʌ · ock ɑk · og ɑɡ
oh oʊ · ool ul · or ɔɹ · oy ɔɪ · pay peɪ · peace pis · peer pɪɹ · pen pɛn · per pɜɹ · pick pɪk · pie paɪ · pit pɪt · plan plæn · poh poʊ · pop pɑp
port pɔɹt · prin pɹɪn · prize pɹaɪz · pun pʌn · pup pʌp · pur pɜɹ · puss pʌs · puzz pʌz · rab ɹæb · rain ɹeɪn · reck ɹɛk · ree ɹi · ress ɹɛs
rheen ɹin · rit ɹɪt · rith ɹɪð · rock ɹɑk · roh ɹoʊ · ront ɹɑnt · roy ɹɔɪ · ruh ɹʌ · run ɹʌn · runt ɹʌnt · sail seɪl · sair sɛɹ · sat sæt · saw sɔ
seel sil · seet sit · seev siv · sep sɛp · sess sɛs · set sɛt · ship ʃɪp · shug ʃʊɡ · shun ʃʌn · shuss ʃʌs · sigh saɪ · sih sɪ · sill sɪl · sing sɪŋ
sir sɜɹ · sit sɪt · skate skeɪt · skedge skɛdʒ · skope skoʊp · sleep slip · smile smaɪl · sore sɔɹ · space speɪs · spar spɑɹ · sphere sfɪɹ · spin spɪn
sploh sploʊ · spy spaɪ · stay steɪ · stir stɜɹ · store stɔɹ · struck stɹʌk · sub sʌb · suh sʌ · sum sʌm · sun sʌn · sur sɜɹ · swim swɪm · take teɪk
tele tɛlə · tell tɛl · tem tɛm · ten tɛn · ter tɜɹ · though ðoʊ · tie taɪ · track tɹæk · trans tɹæns · trezh tɹɛʒ · troh tɹoʊ · truh tɹʌ
trunss tɹʌns · tuh tʌ · tull tʌl · tunss tʌns · turr tɜɹ · tuss tʌs · two tu · uh ʌ · ull ʌl · um ʌm · un ʌn · unss ʌns · ur ɜɹ · urn ɜɹn · us ʌs
ut ʌt · val væl · vedge vɛdʒ · ven vɛn · view vju · vih vɪ · viz vɪz · vur vɜɹ · vye vaɪ · wah wɑ · weth wɛð · win wɪn · yoo ju · yoose jus · zee zi
zhun ʒʌn · zick zɪk`.trim().split(/ · |\n/).map((s) => s.split(' ')));

export const known = (part) => PARTS[part.toLowerCase()];
export const tag = (sound, text) => `<say as="${sound}">${text}</say>`;
// A part of a word. One that isn't in the list (a school book's) is read as it is written.
export const say = (part) => (known(part) ? tag(known(part), part) : part);
// The line without its tags, for whatever can't use them.
export const plain = (text) => String(text).replace(/<say as="[^"]*">(.*?)<\/say>/g, '$1');

const LETTERS = Object.fromEntries('A eɪ,B bi,C si,D di,E i,F ɛf,G dʒi,H eɪtʃ,I aɪ,J dʒeɪ,K keɪ,L ɛl,M ɛm,N ɛn,O oʊ,P pi,Q kju,R ɑɹ,S ɛs,T ti,U ju,V vi,W ˈdʌbəlju,X ɛks,Y waɪ,Z zi'.split(',').map((s) => s.split(' ')));
const many = (l) => LETTERS[l] + ('SXH'.includes(l) ? 'ɪz' : 'z');
// The letters named in a line. Voices know every letter's name but A, which they take for the word "a".
// It is that word only at the start of a sentence, with a word after it: "A few words…".
export function exact(line) {
  return String(line).split(/(<[^>]*>)/).map((bit, i, all) => {
    if (i % 2 || all[i - 1]?.startsWith('<say')) return bit;
    return bit
      .replace(/\b[A-Z](?:-[A-Z]\b)+/g, (s) => s.replace(/-/g, ' ')) // "P-H" is the letters, one by one
      .replace(/“(\w+)”/g, (s, w) => (SAID_WRONG.has(w) ? say(w) : s))
      .replace(/\bno(?=\.(?:\s|$))/g, (s) => say(s)) // read as "number"
      .replace(/\b([A-Z])[’']s\b/g, (s, l) => tag(many(l), s))
      .replace(/(^|[^\w>])A(?![\w’'])/g, (s, before, at) => (/(^|[.!?:…])\s*[“"]?$/.test(bit.slice(0, at) + before) && /^ [a-z]/.test(bit.slice(at + s.length)) ? s : before + tag(LETTERS.A, 'A')));
  }).join('');
}
const SAID_WRONG = new Set(['tele', 'inter']);

const stressed = (ipa, at) => (ipa.includes('ˈ') ? ipa : at(ipa));
export const toIPA = (text) => String(text).replace(/<say as="([^"]*)">.*?<\/say>/g, (_, ipa) => `/${stressed(ipa, (s) => `ˈ${s}`)}/`);
// Kokoro writes some sounds with letters of its own, and the stress right before the vowel.
const OWN = [['eɪ', 'A'], ['aɪ', 'I'], ['aʊ', 'W'], ['ɔɪ', 'Y'], ['oʊ', 'O'], ['dʒ', 'ʤ'], ['tʃ', 'ʧ']];
export const toKokoro = (text) => String(text).replace(/<say as="([^"]*)">(.*?)<\/say>/g, (_, ipa, word) => {
  const own = OWN.reduce((s, [a, b]) => s.replaceAll(a, b), ipa);
  return `[${word === 'A' ? 'ay' : word.replace(/\W/g, '').toLowerCase()}](/${stressed(own.replace(/ˈ([^AIWYOæɑɛɪiɔʊuʌəɜ]+)/, '$1ˈ'), (s) => s.replace(/[AIWYOæɑɛɪiɔʊuʌəɜ]/, 'ˈ$&'))}/)`;
});
