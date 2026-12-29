/* words.js — lesson content, attached to window.WORDS.
   Every word has a picture (emoji), syllables, a tip, and a sentence. The spelling
   screen shows the picture and the sentence with the word blanked: never print the
   word itself there, it's the answer. Guest lists also carry reading near-misses for
   the test bar. Level ages are rough guides, not a published scale. */
(function () {
  // word | picture | syllables | tip | sentence. A trailing "say" makes Bolt read the
  // sentence in the spelling prompt, for words that sound like another word.
  const LEVEL_TEXT = {
    1: `cat | 🐱 | cat | Short “a” in the middle. | The cat is asleep on my bed.
dog | 🐶 | dog | Starts like “door”. | Our dog likes to dig.
sun | ☀️ | sun | Short “u” in the middle. | The sun is hot today.
hat | 🎩 | hat | Rhymes with “cat”. | I put a hat on my head.
bed | 🛏️ | bed | Short “e” in the middle. | It is time to go to bed.
pig | 🐷 | pig | Short “i” in the middle. | The pig rolled in the mud.
bus | 🚌 | bus | Just one S at the end. | We ride the bus to town.
cup | ☕ | cup | Starts with C, like “cat”. | Fill the cup with milk.
fox | 🦊 | fox | X says “ks”. | A red fox ran by.
bug | 🐛 | bug | Rhymes with “hug”. | A bug is on the leaf.
hen | 🐔 | hen | Rhymes with “ten”. | The hen sat on an egg.
map | 🗺️ | map | Rhymes with “cap”. | Look at the map to find the way.
red | 🔴 | red | Short “e” in the middle. | The apple is big and red. | say
box | 📦 | box | X says “ks”. | The toy is in the box.`,
    2: `fish | 🐟 | fish | “sh” is two letters, one sound. | A fish can swim fast.
ship | 🚢 | ship | “sh” starts this one. | The ship sailed across the sea.
frog | 🐸 | frog | Blend “fr” together. | The frog jumped into the pond.
duck | 🦆 | duck | “ck” makes one “k” sound. | The duck swam to us.
milk | 🥛 | milk | Listen for L before the K. | I like cold milk.
tree | 🌳 | tree | Double E says “ee”. | We climbed the tall tree.
star | ⭐ | star | “ar” says “are”. | I can see a bright star.
moon | 🌙 | moon | Double O says “oo”. | The moon is full tonight.
cake | 🎂 | cake | Magic E makes A say its name. | We ate cake at the party.
bike | 🚲 | bike | Magic E makes I say its name. | I can ride my bike.
rain | 🌧️ | rain | “ai” says “ay”. | The rain made us wet. | say
book | 📖 | book | Double O, but a short sound. | Read me a book, please.
snow | ❄️ | snow | “ow” says “oh” here. | The snow is white and soft.
hand | ✋ | hand | Hear the N before the D. | Hold my hand.
ring | 💍 | ring | “ng” is two letters, one sound. | She wore a gold ring. | say
crab | 🦀 | crab | Blend “cr” together. | The crab walked sideways.`,
    3: `train | 🚂 | train | “ai” says “ay”. | The train was very long.
cloud | ☁️ | cloud | “ou” says “ow”. | That cloud looks like a sheep.
smile | 😊 | smile | Magic E makes I say its name. | Your smile makes me happy.
night | 🌃 | night | “igh” says “eye”. | Owls fly at night. | say
apple | 🍎 | ap-ple | Double P, then L-E. | I ate an apple for lunch.
water | 💧 | wa-ter | Ends with E-R. | Please drink some water.
beach | 🏖️ | beach | “ea” says “ee”. | We built a castle at the beach. | say
light | 💡 | light | “igh” says “eye”. | Turn on the light.
queen | 👸 | queen | Q always brings U along. | The queen wore a crown.
mouse | 🐭 | mouse | “ou” says “ow”, silent E. | A mouse ran under the door.
school | 🏫 | school | “ch” says “k” here. | We learn math at school.
house | 🏠 | house | Spelled like “mouse”. | Our house has a blue door.
happy | 😀 | hap-py | Double P, then Y. | The puppy looks happy.
green | 🟢 | green | Double E says “ee”. | The grass is green.
crown | 👑 | crown | “ow” sounds like it does in “cow”. | The king has a gold crown.
shark | 🦈 | shark | “sh” is first, then “ar”. | The shark has sharp teeth.
whale | 🐳 | whale | “wh” is first, and the E is silent. | A whale is bigger than a bus. | say`,
    4: `friend | 🧑‍🤝‍🧑 | friend | It finishes with “end”. | My best friend is coming over.
because | 💬 | be-cause | Big Elephants Can Always Understand Small Elephants. | I stayed inside because it was raining.
kitchen | 🍳 | kitch-en | There’s a T hiding before “ch”. | Dad is cooking in the kitchen.
rabbit | 🐰 | rab-bit | Double B in the middle. | The rabbit ate a carrot.
dragon | 🐉 | drag-on | Starts with “drag”. | The dragon breathed fire.
castle | 🏰 | cas-tle | The T is silent. | The king lives in a castle.
pencil | ✏️ | pen-cil | C says “s” here. | Write your name with a pencil.
monkey | 🐒 | mon-key | It ends with a “key”. | The monkey swung from a branch.
rocket | 🚀 | rock-et | Starts with “rock”. | The rocket flew to space.
garden | 🌻 | gar-den | “ar” in the first part. | We grow beans in the garden.
winter | ⛄ | win-ter | Starts with “win”. | It snows here in winter.
bridge | 🌉 | bridge | “dge” makes a “j” sound. | We walked across the bridge.
thought | 💭 | thought | “ough” says “aw” here. | I thought it was Friday.
turtle | 🐢 | tur-tle | “ur” in the first part. | The turtle hid in its shell.
planet | 🪐 | plan-et | Starts with “plan”. | We live on a planet called Earth.
comet | ☄️ | com-et | Just one M. | The comet had a bright tail.
dolphin | 🐬 | dol-phin | “ph” says “f”. | The dolphin jumped over a wave.`,
    5: `butterfly | 🦋 | but-ter-fly | Two T’s in the middle. | A butterfly landed on the flower.
knight | 🛡️ | knight | Silent K, and “igh” says “eye”. | The knight rode a white horse. | say
island | 🏝️ | is-land | There’s a silent S hiding inside. | We took a boat to the island.
ocean | 🌊 | o-cean | The “c” makes a “sh” sound here. | Whales live in the ocean.
beautiful | 🌅 | beau-ti-ful | Big Elephants Are Usually… “beau”. | What a beautiful sunset!
elephant | 🐘 | el-e-phant | “ph” says “f”. | The elephant has a long trunk.
dinosaur | 🦕 | di-no-saur | Ends in “saur”, like the real names. | We saw dinosaur bones.
mountain | ⛰️ | moun-tain | The end looks like “tain”. | There is snow on the mountain.
favorite | 💖 | fa-vor-ite | Starts with “favor”. | Blue is my favorite color.
library | 📚 | li-brary | Don’t skip the first R. | I borrowed two books from the library.
surprise | 🎁 | sur-prise | Listen for an R in both parts. | The party was a big surprise.
vegetable | 🥕 | veg-e-ta-ble | Hear the “e” after “veg”. | A carrot is a vegetable.
believe | 🤞 | be-lieve | There’s a “lie” in the middle. | I believe you can do it.
weather | 🌦️ | weath-er | “ea” says a short “e” here. | The weather is sunny today. | say
princess | 👸 | prin-cess | One C in the middle, and two S’s at the end. | The princess climbed the tower.
unicorn | 🦄 | u-ni-corn | It ends with “corn”. | A unicorn has one horn.
octopus | 🐙 | oc-to-pus | “octo” means eight, like its arms. | An octopus has eight arms.
diamond | 💎 | di-a-mond | The I says its name, and then comes an A. | The diamond sparkled in the light.
satellite | 🛰️ | sat-el-lite | One T, then two L’s. | The satellite goes around Earth.`,
    6: `rhythm | 🥁 | rhy-thm | No A, E, I, O or U in this one. | Clap to the rhythm of the drum.
necessary | ❗ | nec-es-sary | One C, two S’s: one collar, two sleeves. | Sleep is necessary for good health.
separate | ✂️ | sep-a-rate | There’s “a rat” in the middle. | Keep the red and blue blocks separate.
definitely | ✅ | def-i-nite-ly | It has “finite” inside. | I will definitely be there.
science | 🔬 | sci-ence | The C after S is silent. | We mixed colors in science class.
chocolate | 🍫 | choc-o-late | Don’t skip the middle O. | Hot chocolate warms me up.
temperature | 🌡️ | tem-per-a-ture | Say all four parts. | The temperature dropped overnight.
restaurant | 🍽️ | res-tau-rant | “tau” in the middle. | We ate dinner at a restaurant.
environment | 🌍 | en-vi-ron-ment | “iron” is hiding inside. | Recycling helps the environment.
knowledge | 🧠 | knowl-edge | Starts with “know”. | Reading builds your knowledge.
government | 🏛️ | gov-ern-ment | Starts with “govern”. Keep the N. | The government makes laws.
embarrass | 😳 | em-bar-rass | Two R’s and two S’s. | I didn’t mean to embarrass you.
calendar | 📅 | cal-en-dar | Ends in “dar”. | Mark the date on the calendar.
neighbor | 🏘️ | neigh-bor | “eigh” says “ay”. | Our neighbor has a big garden.
astronaut | 👩‍🚀 | as-tro-naut | “astro” means star. There’s an A and a U near the end. | The astronaut floated in space.
telescope | 🔭 | tel-e-scope | “tele” means far away. | We saw the moon through a telescope.`,
  };

  const LEVEL_INFO = [
    { level: 1, name: 'First words', ages: '5–6' },
    { level: 2, name: 'Blends & teams', ages: '6–7' },
    { level: 3, name: 'Vowel teams', ages: '7–8' },
    { level: 4, name: 'Two parts', ages: '8–9' },
    { level: 5, name: 'Tricky ones', ages: '9–10' },
    { level: 6, name: 'Big words', ages: '10–12' },
  ];

  const byWord = {};
  const read = (text, level) => text.trim().split('\n').map((line) => {
    const [word, emoji, syl, tip, sentence, say] = line.split('|').map((s) => s.trim());
    return byWord[word] = { word, emoji, syllables: syl.split('-'), tip, sentence, level, saySentence: say === 'say' };
  });
  const LEVELS = LEVEL_INFO.map((info) => ({ ...info, words: read(LEVEL_TEXT[info.level], info.level) }));

  byWord.jump = { word: 'jump', emoji: '🤸', syllables: ['jump'], tip: 'Short “u” near the front.', sentence: 'How high can you jump?', level: 3 };

  const guest = (rows) => rows.map(([word, readClose, readWrong]) => ({ ...byWord[word], readClose, readWrong }));
  const LISTS = {
    pictures: {
      id: 'pictures', name: 'Picture words', level: 'All levels · every word has a drawing',
      // Short words have no "nearly right" version: one sound off is a different word.
      words: guest([
        ['cat', '', 'dog'], ['dog', '', 'sun'], ['sun', '', 'moon'], ['pig', '', 'frog'], ['bus', '', 'train'],
        ['fish', '', 'duck'], ['ship', '', 'bike'], ['frog', '', 'dog'], ['duck', '', 'hen'], ['tree', '', 'house'],
        ['moon', '', 'star'], ['cake', '', 'milk'], ['train', '', 'bus'], ['apple', 'apples', 'water'], ['house', 'houses', 'tree'],
        ['rocket', 'rockets', 'garden'], ['castle', 'castles', 'dragon'], ['turtle', 'turtles', 'rabbit'],
        ['butterfly', 'budderfly', 'helicopter'], ['island', 'iland', 'elephant'],
        ['princess', 'princes', 'dragon'], ['planet', 'planets', 'rocket'],
      ]),
    },
    starter: {
      id: 'starter', name: 'Tricky Everyday Words', level: 'Age 9–10 · mixed',
      words: guest([
        ['butterfly', 'budderfly', 'helicopter'], ['because', 'becuz', 'birthday'],
        ['friend', 'frend', 'frog'], ['knight', 'night', 'kitchen'],
        ['island', 'iland', 'elephant'], ['ocean', 'oshun', 'orange'],
        ['beautiful', 'bootiful', 'dinosaur'], ['rhythm', 'rithum', 'rocket'],
      ]),
    },
    short: {
      id: 'short', name: 'Confidence Boosters', level: 'Age 9–10 · easier',
      words: guest([
        ['jump', 'jumped', 'zebra'], ['green', 'grean', 'dragon'], ['happy', 'happi', 'monkey'],
        ['cloud', 'clowd', 'planet'], ['train', 'trane', 'tiger'], ['smile', 'smiles', 'dragon'],
      ]),
    },
  };

  // The sentence with its word replaced by a blank, safe to show while spelling.
  function blanked(w) {
    if (!w || !w.sentence) return '';
    return w.sentence.replace(new RegExp(`\\b${w.word}\\b`, 'i'), '_____');
  }

  window.WORDS = {
    lists: LISTS,
    list: (id) => LISTS[id] || LISTS.pictures,
    all: () => Object.values(LISTS),
    levels: LEVELS,
    level: (n) => LEVELS[Math.max(1, Math.min(LEVELS.length, Math.round(n) || 1)) - 1],
    find: (word) => byWord[word] || null,
    add: (text) => read(text), // a lesson's own words: in no level, but reviewed like any other once spelled
    blanked,
  };
})();
