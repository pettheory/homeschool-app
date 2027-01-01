/* words.js — lesson content, attached to window.WORDS.
   Every word has a picture (emoji), syllables, a tip, and a sentence. The spelling
   screen shows the picture and the sentence with the word blanked: never print the
   word itself there, it's the answer. Guest lists also carry reading near-misses for
   the test bar. Level ages are rough guides, not a published scale. */
import { inSteps } from './level-steps.js';

export const WORDS = (function () {
  // word | picture | syllables | tip | sentence. A trailing "say" makes Bolt read the
  // sentence in the spelling prompt, for words that sound like another word. In teaching order: new words
  // come in the order they are here.
  const LEVEL_TEXT = {
    1: `cat | 🐱 | cat | Short “a” in the middle. | The cat is asleep on my bed.
dog | 🐶 | dog | Starts like “door”. | Our dog likes to dig.
sun | ☀️ | sun | Short “u” in the middle. | The sun is hot today.
hat | 🎩 | hat | Rhymes with “cat”. | I put a hat on my head.
pig | 🐷 | pig | Short “i” in the middle. | The pig rolled in the mud.
bed | 🛏️ | bed | Short “e” in the middle. | It is time to go to bed.
cup | ☕ | cup | Starts with C, like “cat”. | Fill the cup with milk.
map | 🗺️ | map | Rhymes with “cap”. | Look at the map to find the way.
hen | 🐔 | hen | Rhymes with “ten”. | The hen sat on an egg.
bug | 🐛 | bug | Rhymes with “hug”. | A bug is on the leaf.
cap | 🧢 | cap | It starts with C, like “cat”. | The baseball player wears a cap.
log | 🪵 | log | Short “o” in the middle, like “dog”. | A frog sat on a log in the pond.
pen | 🖊️ | pen | Short “e” in the middle, like “hen”. | I drew a star with a blue pen.
bat | 🦇 | bat | Short “a” in the middle, like “hat”. | A bat sleeps upside down.
lip | 👄 | lip | Short “i” in the middle, like “pig”. | I have a bit of jam on my lip.
red | 🔴 | red | Short “e” in the middle. | The apple is big and red. | say
pot | 🍲 | pot | Short “o” in the middle, like “fox”. | The soup is in a big pot.
van | 🚐 | van | It starts with V, like “very”. | We all rode to the zoo in a van.
bus | 🚌 | bus | Just one S at the end. | We ride the bus to town.
kid | 🧒 | kid | It starts with K, because I comes next. | The kid went down the slide.
pet | 🐹 | pet | Short “e” in the middle, like “bed”. | Our hamster is a very good pet.
nut | 🌰 | nut | Short “u” in the middle, like “sun”. | The squirrel hid a nut in the tree.
can | 🥫 | can | It starts with C, like “cup”. | Grandma opened a can of beans.
hop | 🐇 | hop | Short “o”, and just one P at the end. | A bunny can hop very fast.
leg | 🦵 | leg | Short “e” in the middle, like “bed”. | I can stand on just one leg.
jam | 🍓 | jam | It starts with J, like “jump”. | I like jam on my toast. | say
tub | 🛁 | tub | Short “u” in the middle, like “cup”. | I splash in the tub at bath time.
sit | 🪑 | sit | Short “i”, and just one T at the end. | Come and sit on this chair.
net | 🥅 | net | Short “e” in the middle, like “hen”. | My sister kicked the ball into the net.
cob | 🌽 | cob | It starts with C, because O comes next. | I ate corn on the cob.
cub | 🐻 | cub | It starts with C, because U comes next. | The bear cub stays close to its mom.
lid | 🫙 | lid | Short “i” in the middle, like “pig”. | Put the lid back on the jar.
jet | ✈️ | jet | It starts with J, like “jam”. | The jet flew high above the clouds.
run | 🏃 | run | Short “u” in the middle, like “bug”. | We like to run and play at the park.
kit | 🧰 | kit | It starts with K, like “kid”. | The hammer is in the tool kit.
hug | 🤗 | hug | Short “u” in the middle, like “cup”. | Grandma gives me a big hug.
fin | 🦈 | fin | Short “i” in the middle, like “pig”. | A shark has a fin on its back.
fox | 🦊 | fox | It ends with X, like “box”. | A red fox ran by.
ball | 🏀 | ball | It rhymes with “tall”, and has two L’s. | Dad can bounce the ball. | say
box | 📦 | box | It ends with X, like “fox”. | The toy is in the box.
wall | 🧱 | wall | There are two L’s at the end. | We painted my bedroom wall blue.
mix | 🥣 | mix | It ends with X, like “fox”. | We mix the pancake batter in a bowl.
kiss | 😘 | kiss | It starts with K, and has two S’s at the end. | Mom gives me a kiss at bedtime.
call | 📞 | call | It starts like “cat”, and ends like “ball”. | I call Grandma on the phone.
chin | 🧔 | chin | The first sound is spelled C-H. | Dad has a beard on his chin.
sock | 🧦 | sock | Short “o”, so it ends with C-K. | My sock has a hole in the toe.
shell | 🐚 | shell | It starts with S-H, and has two L’s. | I found a pretty shell in the sand.
king | 🤴 | king | It starts with K, and ends with “ng”. | The king sat on a gold throne.
kick | ⚽ | kick | Short “i”, so it ends with C-K. | I can kick the ball very far.
fly | 🪰 | fly | It ends with Y, which sounds like “eye”. | A fly landed on my sandwich.
thin | 🍝 | thin | The first sound is spelled T-H. | These noodles are long and thin.
sky | 🌤️ | sky | It has a K, and ends like “fly”. | Look up at the big blue sky.
chick | 🐥 | chick | C-H comes first, and C-K comes last. | A baby chick came out of the egg.
key | 🔑 | key | It starts with K, because E comes next. | This key opens the front door. | say`,
    2: `flag | 🚩 | flag | It starts with F, then L. Then a short “a”. | The flag is waving in the wind.
fish | 🐟 | fish | The last sound is spelled S-H. | A fish can swim fast.
frog | 🐸 | frog | Blend “fr” together. | The frog jumped into the pond.
nest | 🐣 | nest | Short “e”, then S and T at the end. | The bird laid its eggs in a nest.
duck | 🦆 | duck | The K sound at the end is spelled C-K. | The duck swam to us.
ship | 🚢 | ship | The first sound is spelled S-H. | The ship sailed across the sea.
crab | 🦀 | crab | Blend “cr” together. | The crab walked sideways.
hand | ✋ | hand | Hear the N before the D. | Hold my hand.
snack | 🍿 | snack | Short “a”, so the end has a C and a K. | We had popcorn for a snack.
swim | 🏊 | swim | It starts with S, then W. Then a short “i”. | I can swim across the pool.
bell | 🔔 | bell | Short “e”, so the L is doubled. | Our cat has a little bell on its collar. | say
milk | 🥛 | milk | Listen for L before the K. | I like cold milk.
drum | 🥁 | drum | It can sound like J, but it starts with D and R. | I tap the drum with two sticks.
brush | 🖌️ | brush | Short “u”, then S and H make the last sound. | Dip your brush in the blue paint.
truck | 🚚 | truck | T and R first. Short “u”, so C and K at the end. | The big truck is full of sand.
stop | 🛑 | stop | It starts with S, then T. Then a short “o”. | Cars have to stop at a red light.
hill | ⛰️ | hill | Short “i”, so there are two L’s at the end. | We ran to the top of the hill.
bath | 🛁 | bath | Short “a”, then T and H make the last sound. | I play with bubbles in the bath.
tent | ⛺ | tent | Short “e”. Listen for the N before the last T. | We slept in a tent in the yard.
clock | ⏰ | clock | Short “o”, so it ends with C and K. | The clock says it’s time for bed.
pinch | 🤏 | pinch | Listen for the N. Then C and H make the last sound. | Add a pinch of salt to the soup.
black | 🖤 | black | Short “a”, so it ends with C and K. | The sky looks black at night.
ring | 💍 | ring | “ng” is two letters, one sound. | She wore a gold ring. | say
grass | 🌱 | grass | Short “a”, so there are two S’s at the end. | We sat on the grass for a picnic.
chop | 🪓 | chop | C and H make the first sound. Then a short “o”. | Grandpa can chop wood for the fire.
skunk | 🦨 | skunk | It starts with S and K, and ends with N and K. | The skunk has a white stripe on its back.
dress | 👗 | dress | Short “e”, so the S is doubled. | Mom wore a blue dress to the party.
brick | 🧱 | brick | Short “i”, so it ends with C and K. | We put one more brick on the wall.
shelf | 📚 | shelf | S and H first. Listen for the L before the F. | Put the books back on the shelf.
song | 🎶 | song | Short “o”. N and G make the last sound. | Let’s sing a song together.
cliff | 🧗 | cliff | Short “i”, so the F is doubled. | She climbed to the top of the cliff.
wink | 😉 | wink | Short “i”, then an N, and just K at the end. | Grandma gave me a funny little wink.
buzz | 🐝 | buzz | Short “u”, so the Z is doubled. | Bees buzz around the flowers.
think | 🤔 | think | It starts with T and H, and ends with N and K. | Let me think about the answer.
sniff | 👃 | sniff | Short “i”, so there are two F’s at the end. | My dog likes to sniff the flowers.
tree | 🌳 | tree | Double E says “ee”. | We climbed the tall tree.
cake | 🎂 | cake | Magic E makes A say its name. | We ate cake at the party.
moon | 🌙 | moon | Double O says “oo”. | The moon is full tonight.
lake | 🛶 | lake | The A says its name, so there’s an E at the end. | We paddled our boat across the lake.
star | ⭐ | star | It ends with A-R, like “car”. | I can see a bright star.
sheep | 🐑 | sheep | S and H first. Then two E’s. | The sheep has a thick, warm coat.
kite | 🪁 | kite | The I says its name, so there’s an E at the end. | The wind lifted my kite up high.
book | 📖 | book | Double O, but a short sound. | Read me a book, please.
corn | 🌽 | corn | It starts with C, like “cat”. Then O and R. | I like butter on my corn.
snake | 🐍 | snake | The A says its name, so there’s an E at the end. | The snake slid through the leaves.
hook | 🪝 | hook | Two O’s, like in “good”. Then just K. | Hang your coat on the hook.
three | 3️⃣ | three | T, H and R first. Then two E’s. | A triangle has three sides.
rope | 🪢 | rope | The O says its name, so there’s an E at the end. | Can you tie a knot in the rope?
farm | 🚜 | farm | A and R make the middle sound, like in “car”. | The cows and goats live on a farm.
fork | 🍴 | fork | O and R in the middle. Then just K. | I eat my noodles with a fork.
bike | 🚲 | bike | Magic E makes I say its name. | I can ride my bike.
foot | 🦶 | foot | Two O’s in the middle, like in “book”. | I can hop on one foot.
wheel | 🎡 | wheel | W and H first. Then two E’s, and just one L. | The big wheel at the fair goes around.
bone | 🦴 | bone | The O says its name, so there’s an E at the end. | Our dog hid a bone in the yard.
roof | 🏠 | roof | Two O’s, like in “moon”. Then just one F. | I hear the rain on the roof.
dark | 🌑 | dark | A and R in the middle, like in “star”. Then just K. | Turn on a light when it gets dark.
cube | 🧊 | cube | The U says its name, so there’s an E at the end. | Put an ice cube in my water, please.
snow | ❄️ | snow | The long O is spelled O-W. | The snow is white and soft.
tooth | 🦷 | tooth | Two O’s, like in “moon”. Then T and H. | My loose tooth came out today!
globe | 🌍 | globe | The O says its name, so there’s an E at the end. | We found the ocean on the globe.
rain | 🌧️ | rain | The long A is spelled A-I. | The rain made us wet. | say
tool | 🔧 | tool | Two O’s, like in “moon”. Then just one L. | Dad needs a tool to fix the sink.
leaf | 🍃 | leaf | E and A make the long E in the middle. Just one F. | The wind blew a leaf off the tree.
girl | 👧 | girl | I and R in the middle, like in “bird”. Just one L. | The girl in the red coat waved at me.`,
    3: `play | ⚽ | play | It ends with A-Y, like “day”. | We play ball in the yard after school.
green | 🟢 | green | The long E is spelled with two E’s. | The grass is green.
train | 🚂 | train | The long A is spelled A-I, like in “rain”. | The train was very long.
dream | 💤 | dream | The long E is spelled E-A, like in “team”. | I had a dream that I could fly.
smile | 😊 | smile | Magic E makes I say its name. | Your smile makes me happy.
goat | 🐐 | goat | The long O is spelled O-A. | The goat has horns and a little beard.
snail | 🐌 | snail | A-I in the middle, like in “rain”. | A snail carries its shell on its back.
mail | 📬 | mail | Letters and cards come in the kind with A-I. | We got a birthday card in the mail. | say
beach | 🏖️ | beach | The long E is spelled E-A, like in “team”. | We built a castle at the beach. | say
hay | 🌾 | hay | The farm one has an A before the Y. | The horse is eating hay in the barn. | say
night | 🌃 | night | The long I is spelled I-G-H. | Owls fly at night. | say
sail | ⛵ | sail | The one on a boat has A-I in the middle. | The wind pushed the sail on our boat. | say
peach | 🍑 | peach | E-A in the middle, then just C-H. | This peach is sweet and juicy.
light | 💡 | light | The long I is spelled I-G-H. | Turn on the light.
clay | 🏺 | clay | It starts with C-L and ends with A-Y. | I made a little pot out of clay.
house | 🏠 | house | Spelled like “mouse”. | Our house has a blue door.
paint | 🎨 | paint | A-I in the middle, then N and T. | Dip your brush in the red paint.
mouse | 🐭 | mouse | O-U in the middle, like in “out”. The E at the end is silent. | A mouse ran under the door.
bright | 🔆 | bright | It has I-G-H, like “night”. | The sun is too bright to look at.
spray | 💦 | spray | Three letters blend at the start, then A-Y. | Dad let me spray him with the hose.
cloud | ☁️ | cloud | O-U in the middle, like in “out”. | That cloud looks like a sheep.
rainbow | 🌈 | rain-bow | Two words in one. The long O at the end is O-W. | The sun came out and we saw a rainbow.
crown | 👑 | crown | O-W in the middle, like in “cow”. | The king has a gold crown.
chain | ⛓️ | chain | C-H first, then A-I in the middle. | I locked my bike with a chain.
toy | 🧸 | toy | It’s at the end of the word, so it’s O-Y. | My little brother hugged his favorite toy.
pouch | 🦘 | pouch | O-U like in “house”, then just C-H. | The baby kangaroo rides in a pouch.
boy | 👦 | boy | It ends with O-Y, like “toy”. | The boy is tying his shoes.
coin | 🪙 | coin | O-I in the middle, like in “join”. | I put a coin in my piggy bank.
shark | 🦈 | shark | S-H is first, then A-R. | The shark has sharp teeth.
soil | 🌱 | soil | There’s an L after it, so it’s O-I. | Plant the seeds in the soil.
paw | 🐾 | paw | Just three letters. It ends with A-W. | The puppy held out its paw to me.
boil | 🫖 | boil | O-I in the middle, like in “coin”. | The water has to boil before we make tea.
happy | 😀 | hap-py | Double P, then Y. | The puppy looks happy.
point | 👉 | point | O-I in the middle, then N and T. | Can you point to the tallest tree?
blue | 🔵 | blue | The color ends with U-E. | On a clear day, the sky is blue. | say
cowboy | 🤠 | cow-boy | Two words in one. The first is an animal that moos. | The cowboy put on a big hat.
water | 💧 | wa-ter | Ends with E-R. | Please drink some water.
crayon | 🖍️ | cray-on | A-Y in the first part, then “on”. | I colored the sun with a yellow crayon.
stew | 🍲 | stew | It ends with E-W, like “new”. | Grandma made a big pot of stew.
bird | 🐦 | bird | The middle is I-R, not E-R or U-R. | A bird is building a nest in our tree.
flower | 🌸 | flow-er | O-W like in “cow”, and E-R at the end. | The bee landed on a pink flower. | say
enjoy | 😋 | en-joy | It ends with O-Y, like “boy”. | I hope you enjoy your dinner!
queen | 👸 | queen | Q always brings U along. | The queen wore a crown.
nurse | 🧑‍⚕️ | nurse | U-R in the middle, and a silent E at the end. | The nurse checked how tall I am.
whale | 🐳 | whale | W-H is first, and the E at the end is silent. | A whale is bigger than a bus. | say
birthday | 🎈 | birth-day | Two words in one. I-R in the first, A-Y in the second. | I will be eight on my next birthday.
lunch | 🥪 | lunch | Short “u”, then N, then just C-H. | I had a sandwich and grapes for lunch.
noise | 🔊 | noise | O-I in the middle, and S-E at the end. | What was that loud noise?
school | 🏫 | school | The K sound is spelled C-H here. | We learn math at school.
coach | 📣 | coach | The long O is spelled O-A, then just C-H. | Our soccer coach cheers for the whole team.
voice | 🗣️ | voice | The S sound at the end is spelled C-E. | The singer has a beautiful voice.
branch | 🌿 | branch | Listen for the N, then just C-H. | The squirrel sat on a branch in the tree.
apple | 🍎 | ap-ple | Double P, then L-E. | I ate an apple for lunch.
catch | ⚾ | catch | Short “a”, so the end is T-C-H. | Throw the ball and I will catch it.
city | 🏙️ | cit-y | It starts with C, and ends with Y. | There are tall buildings in the city.
match | 🧦 | match | Short “a”, so there’s a T before the C-H. | My socks look silly because they don’t match.
quiet | 🤫 | qui-et | Q-U first, then I, then E-T. | Be very quiet, the baby is asleep.
royal | 🤴 | roy-al | O-Y in the first part, and A-L at the end. | The royal family lives in a palace.
hatch | 🐣 | hatch | Short “a”, so it ends with T-C-H. | The eggs will hatch into fluffy chicks.
magic | 🪄 | mag-ic | Just one G, and it ends with C. | She waved her wand and did a magic trick.
patch | 👖 | patch | There’s a T hiding before the C-H. | Mom sewed a patch over the hole in my jeans.
knee | 🦵 | knee | It starts with a silent K and ends with two E’s. | I fell down and scraped my knee.
saucer | 🛸 | sau-cer | A-U in the first part. Then a C makes the S sound. | We drew a flying saucer from outer space.
fetch | 🐕 | fetch | Short “e”, so there’s a T before the C-H. | My dog runs to fetch the stick.
oyster | 🦪 | oy-ster | It starts with O-Y and ends with E-R. | Sometimes there is a pearl inside an oyster.
write | ✍️ | write | The one you do with a pencil has a silent W. | I can write my whole name. | say
stretch | 🙆 | stretch | Short “e”, so it ends with T-C-H. | I stretch my arms up high when I wake up.
thumb | 👍 | thumb | There’s a silent B at the end. | My thumb is shorter than my fingers.`,
    4: `basket | 🧺 | bas-ket | It ends with E-T, like “rocket”. | We filled the basket with apples.
rabbit | 🐰 | rab-bit | Double B in the middle. | The rabbit ate a carrot.
sunset | 🌇 | sun-set | Two little words in one. The first is “sun”. | The sky turned pink at sunset.
frogs | 🐸 | frogs | More than one, with no extra beat: just add S. | Two green frogs sat on a log.
picnic | 🥪 | pic-nic | Both parts end with C, and there’s no K. | We ate sandwiches at our picnic.
foxes | 🦊 | fox-es | You can hear an extra beat, so add E-S. | The baby foxes played in the grass.
popcorn | 🍿 | pop-corn | It starts with “pop”. The second part has O-R. | We ate popcorn and watched a movie.
magnet | 🧲 | mag-net | The second part has an E, like “net”. | A magnet can pick up paper clips.
plants | 🪴 | plants | There’s no extra beat at the end, so just S. | The plants need some water.
rocket | 🚀 | rock-et | Starts with “rock”. | The rocket flew to space.
winter | ⛄ | win-ter | Starts with “win”. | It snows here in winter.
cage | 🐹 | cage | The A says its name, so it’s just G-E, with no D. | The hamster has a wheel in its cage.
cactus | 🌵 | cac-tus | The first part has two C’s, and no K. | The cactus is green and prickly.
boxes | 📦 | box-es | After X you hear an extra beat, so add E-S. | We packed all the toys in boxes.
candle | 🕯️ | can-dle | It ends with L-E, like “apple”. | Dad lit a candle when the lights went out.
planet | 🪐 | plan-et | Starts with “plan”. | We live on a planet called Earth.
drums | 🥁 | drums | Short “u”. There’s no extra beat, so just S. | My sister plays the drums in a band.
spaceship | 🛸 | space-ship | Two words in one. The first ends with C-E. | The spaceship landed on the moon.
page | 📖 | page | Long “a”, so it ends with just G-E. | Turn the page and keep reading.
pencil | ✏️ | pen-cil | The S sound is spelled with a C here. | Write your name with a pencil.
lobster | 🦞 | lob-ster | It ends with S-T-E-R, like “sister”. | A lobster has two big claws.
dishes | 🥣 | dish-es | After S-H you hear an extra beat, so add E-S. | I helped Mom wash the dishes.
puzzle | 🧩 | puzz-le | Short “u”, so two Z’s. Then L-E. | This puzzle has a hundred pieces.
bridge | 🌉 | bridge | The J sound at the end is spelled D-G-E. | We walked across the bridge.
garden | 🌻 | gar-den | A-R in the first part. | We grow beans in the garden.
socks | 🧦 | socks | Short “o”, so C-K. Then just S. | I put on my socks and shoes. | say
moonlight | 🌕 | moon-light | Two words in one. The second has I-G-H, like “night”. | We took a walk in the moonlight.
fudge | 🍫 | fudge | Short “u”, so it ends with D-G-E. | Grandma makes the best chocolate fudge.
comet | ☄️ | com-et | Just one M. | The comet had a bright tail.
dragon | 🐉 | drag-on | Starts with “drag”. | The dragon breathed fire.
tulip | 🌷 | tu-lip | Long “u” in the first part, so just one L. | A red tulip grew by our front door.
brushes | 🖌️ | brush-es | Short “u”, then S-H. The extra beat is E-S. | We washed the brushes after we painted.
pickle | 🥒 | pick-le | Short “i”, so C-K. Then L-E. | I crunched on a sour green pickle.
large | 🐘 | large | There’s an R before the last sound, so just G-E. | An elephant is a very large animal.
shells | 🐚 | shells | Short “e”, then two L’s, then S. | We found pretty shells on the beach.
friend | 🧑‍🤝‍🧑 | friend | It finishes with “end”. | My best friend is coming over.
doctor | 🩺 | doc-tor | The end sounds like “er”, but it’s O-R. | The doctor listened to my heart.
dodge | 🤾 | dodge | Short “o”, so it ends with D-G-E. | I had to dodge the ball in gym class.
sailboat | ⛵ | sail-boat | Two words in one. One has A-I, the other has O-A. | A sailboat needs wind to move.
jungle | 🌴 | jun-gle | You hear “ull” at the end, but it’s L-E. | Parrots and monkeys live in the jungle.
buses | 🚌 | bus-es | Just one S in the middle, then E-S at the end. | Two yellow buses stopped at the school.
open | 🔓 | o-pen | The O says its name, so there’s just one P. | Please open the door for Grandma.
stage | 🎭 | stage | The A says its name, so there’s no D: just G-E. | Our class sang on the big stage.
monkey | 🐒 | mon-key | It ends with a “key”. | The monkey swung from a branch.
tractor | 🚜 | trac-tor | The first part ends with C. The second has O-R. | The farmer drove a tractor across the field.
kitchen | 🍳 | kitch-en | There’s a T hiding before the C-H. | Dad is cooking in the kitchen.
gifts | 🎁 | gifts | Listen for the F and the T. Then just S. | We wrapped the gifts in shiny paper.
sparkle | ✨ | spar-kle | A-R in the first part, and L-E at the end. | Fresh snow can sparkle in the sun.
hedge | 🌿 | hedge | Short “e”, so it ends with D-G-E. | The hedge around our yard needs a trim.
honey | 🍯 | hon-ey | It has an O, and ends with E-Y, like “monkey”. | Bees make honey in their hive.
zebra | 🦓 | ze-bra | The E says its name. The last letter is A. | The zebra has black and white stripes.
lunches | 🍱 | lunch-es | After C-H you hear an extra beat, so add E-S. | Mom packed our lunches for the trip.
mirror | 🪞 | mirr-or | Two R’s in the middle, and it ends with O-R. | I brush my hair in front of the mirror.
dolphin | 🐬 | dol-phin | The F sound is spelled P-H. | The dolphin jumped over a wave.
glove | 🧤 | glove | It has an O, and a silent E at the end. | I lost one glove in the snow.
sponge | 🧽 | sponge | You hear a short “u”, but it’s an O. It ends with G-E. | Wipe the table with a wet sponge.
turtle | 🐢 | tur-tle | U-R in the first part, and L-E at the end. | The turtle hid in its shell.
judge | 🧑‍⚖️ | judge | J at the start, and D-G-E at the end. | The judge gave our pie first prize.
orange | 🍊 | or-ange | There’s an N before the last sound, so just G-E. | I peeled an orange for my snack.
sugar | 🍬 | sug-ar | It starts with S, not S-H, and ends with A-R. | Candy has a lot of sugar in it.
castle | 🏰 | cas-tle | The T is silent. | The king lives in a castle.
because | 💬 | be-cause | Big Elephants Can Always Understand Small Elephants. | I stayed inside because it was raining.
fridge | 🧊 | fridge | Short “i”, so it ends with D-G-E. | Please put the milk back in the fridge.
station | 🚉 | sta-tion | The end sounds like “shun”, but it’s T-I-O-N. | The train stopped at the station.
thought | 💭 | thought | The vowel sound is spelled O-U-G-H. | I thought it was Friday.
lotion | 🧴 | lo-tion | Long “o”, then T-I-O-N, like “station”. | Rub some lotion on your dry hands.`,
    5: `jumping | 🦘 | jump-ing | M and P are two consonants, so just add the ending. | The kangaroo is jumping over the log.
running | 🏃 | runn-ing | “run” gets one more N before the ending. | Our dog loves running on the grass.
toys | 🧸 | toys | There’s an O before the Y, so just add S. | Please put your toys back in the box.
unlock | 🔓 | un-lock | It starts with “un”, and it ends with C-K. | Use the key to unlock the door.
baking | 🥖 | bak-ing | “bake” loses its E before the ending. | Dad is baking bread in the oven.
helping | 🤝 | help-ing | L and P are two consonants, so just add the ending. | Grandma is helping me plant the seeds.
butterfly | 🦋 | but-ter-fly | Two T’s in the middle. | A butterfly landed on the flower.
puppies | 🐕 | pupp-ies | Two P’s in the middle. Then the Y turns into I-E-S. | Our dog had four little puppies.
stopped | 🛑 | stopped | “stop” gets one more P before the ending. | The car stopped at the red light.
listen | 👂 | lis-ten | There’s a silent T in the middle, after the S. | Sit down and listen to the story.
hoping | 🌠 | hop-ing | “hope” drops its E, and there’s just one P. | I am hoping for snow tomorrow.
monkeys | 🐒 | mon-keys | There’s an E before the Y, so just add S. | The monkeys are eating bananas.
sleeping | 😴 | sleep-ing | “sleep” has two E’s, so there’s just one P. | Shh, the baby is sleeping in her crib.
octopus | 🐙 | oc-to-pus | “octo” means eight, like its arms. | An octopus has eight arms.
swimming | 🏊 | swimm-ing | “swim” gets one more M before the ending. | We go swimming at the lake every summer.
careful | 🥣 | care-ful | “care” keeps its E. There’s just one L at the end. | Be careful with the hot soup.
hiding | 🙈 | hid-ing | “hide” drops its E, and there’s just one D. | The cat is hiding under the bed.
babies | 👶 | ba-bies | There’s a B before the Y, so the Y turns into I-E-S. | Grandpa rocked the two babies to sleep.
raining | ☔ | rain-ing | “rain” has two vowels, so there’s just one N. | It was raining, so we played inside. | say
wrist | ⌚ | wrist | There’s a silent W at the start. | I wear my watch on my wrist.
winner | 🏆 | winn-er | “win” gets one more N before E-R. | The winner of the race got a ribbon.
princess | 👸 | prin-cess | One C in the middle, and two S’s at the end. | The princess climbed the tower.
smiling | 😁 | smil-ing | “smile” loses its E before the ending. | Everyone is smiling in this photo.
mistake | ✏️ | mis-take | There’s just one S, and the E at the end is silent. | I erased my mistake and tried again.
ponies | 🐎 | po-nies | Just one N, and the Y turns into I-E-S. | The ponies love to eat carrots.
unicorn | 🦄 | u-ni-corn | It ends with “corn”. | A unicorn has one horn.
clapping | 👏 | clapp-ing | “clap” gets one more P before the ending. | Everyone was clapping at the end of the show.
hopeful | 🌱 | hope-ful | “hope” keeps its E. There’s just one L at the end. | I am hopeful that my seeds will grow.
loudest | 📣 | loud-est | “loud” has two vowels, so there’s just one D. | The loudest frog lives in our pond.
animal | 🐾 | an-i-mal | The middle vowel is I, and the last one is A. | Which animal has the longest neck?
turkeys | 🦃 | tur-keys | There’s an E before the Y, so just add S. | The turkeys walked across the farm.
gnome | 🧙 | gnome | It starts with a silent G, and the E is silent too. | The little gnome in our garden has a red hat.
skating | ⛸️ | skat-ing | “skate” drops its E, and there’s just one T. | We went skating on the frozen pond.
useless | ☂️ | use-less | “use” keeps its E. There are two S’s at the end. | An umbrella with holes is useless.
question | ❓ | ques-tion | Q brings U along, and the end is T-I-O-N. | Raise your hand if you have a question.
cities | 🏙️ | cit-ies | Starts with C. One T, and the Y turns into I-E-S. | Big cities have tall buildings and busy streets.
spinning | 🌍 | spinn-ing | “spin” gets one more N before the ending. | Earth is always spinning, but we can’t feel it.
knight | 🛡️ | knight | It starts with a silent K, and the long I is spelled I-G-H. | The knight rode a white horse. | say
floating | 🎈 | float-ing | “float” has two vowels, so there’s just one T. | A red balloon was floating up to the sky.
darkness | 🌌 | dark-ness | “dark” comes first, and there are two S’s at the end. | We saw stars shining in the darkness.
surprise | 🎁 | sur-prise | Listen for an R in both parts. | The party was a big surprise.
stories | 📖 | stor-ies | There’s an R before the Y, so the Y turns into I-E-S. | Grandpa tells us funny stories at bedtime.
dancing | 💃 | dan-cing | “dance” drops its E, but keeps its C. | We are dancing to our favorite song.
cowboys | 🤠 | cow-boys | Two small words together. The Y stays, so just add S. | The cowboys rode their horses home.
dinosaur | 🦕 | di-no-saur | The end is S-A-U-R, like the real names. | We saw dinosaur bones.
movement | 🦌 | move-ment | “move” keeps its E before the ending. | The deer heard a tiny movement in the grass.
elephant | 🐘 | el-e-phant | The F sound is spelled P-H. | The elephant has a long trunk.
rebuild | 🏗️ | re-build | It starts with R-E. There’s a silent U after the B. | A wave hit our sandcastle, so we will rebuild it.
collection | 🐚 | col-lec-tion | Two L’s, and the end is T-I-O-N. | I have a collection of seashells in a jar.
cherries | 🍒 | cherr-ies | Two R’s, and then the Y turns into I-E-S. | We picked ripe cherries from the tree.
island | 🏝️ | is-land | There’s a silent S hiding inside. | We took a boat to the island.
basement | 🧺 | base-ment | “base” keeps its E before the ending. | We keep the washing machine in the basement.
weather | 🌦️ | weath-er | The short E is spelled E-A here. | The weather is sunny today. | say
birthdays | 🎂 | birth-days | I-R in the first part. The Y stays, so just add S. | My sister and I both have birthdays in summer.
enough | 🍕 | e-nough | The end sounds like “uff”, but it’s O-U-G-H. | Is there enough pizza for everyone?
peaceful | 🕊️ | peace-ful | “peace” keeps both its E’s. Just one L at the end. | The lake is quiet and peaceful in the morning.
hospital | 🏥 | hos-pit-al | There’s a “pit” in the middle, and it ends with A-L. | Mom is a nurse at the hospital.
valleys | 🏞️ | vall-eys | Two L’s. There’s an E before the Y, so just add S. | Rivers run through the green valleys.
ocean | 🌊 | o-cean | The S-H sound is spelled with a C here. | Whales live in the ocean.
diamond | 💎 | di-a-mond | The I says its name, and then comes an A. | The diamond sparkled in the light.
favorite | 💖 | fa-vor-ite | Starts with “favor”. | Blue is my favorite color.
disappear | 🪄 | dis-ap-pear | “dis” has just one S. After it, there are two P’s. | The magician made the coin disappear.
library | 📚 | li-brary | Don’t skip the first R. | I borrowed two books from the library.
mountain | ⛰️ | moun-tain | The end looks like “tain”, but it sounds like “tin”. | There is snow on the mountain.
different | 🧦 | diffe-rent | Two F’s, and don’t skip the E after them. | My socks are two different colors.
believe | 🤞 | be-lieve | There’s a “lie” in the middle. | I believe you can do it.
treasure | 🪙 | trea-sure | The short E is spelled E-A, and the end is S-U-R-E. | The map led us to the buried treasure.
straight | 📏 | straight | A-I in the middle, and then a silent G and H. | Use a ruler to draw a straight line. | say
although | 🧥 | al-though | Just one L, and the end is O-U-G-H. | I wore my coat, although it was sunny.
vegetable | 🥕 | veg-e-ta-ble | Hear the “e” after “veg”. | A carrot is a vegetable.
satellite | 🛰️ | sat-el-lite | One T, then two L’s. | The satellite goes around Earth.
beautiful | 🌅 | beau-ti-ful | Big Elephants Are Usually… “beau”. | What a beautiful sunset!`,
    6: `field | 🌾 | field | It sounds like “ee”, so I comes before E. | The farmer grew wheat in the field.
nation | 🗽 | na-tion | The A says its name, and “shun” is T-I-O-N. | Our nation has fifty states.
anchor | ⚓ | an-chor | The K sound is spelled C-H here. | The sailor dropped the anchor into the sea.
vision | 🦅 | vi-sion | The end buzzes, so it’s S-I-O-N. | An eagle has very sharp vision.
science | 🔬 | sci-ence | The C after S is silent. | We mixed colors in science class.
chief | 🧑‍🚒 | chief | I before E, and just one F at the end. | The fire chief let us sit in the truck.
distance | 🏃 | dis-tance | An A, not an E, comes after the T. | I can run a long distance without stopping.
trophy | 🏆 | tro-phy | The F sound is spelled P-H, and then there’s a Y. | Our team won a shiny gold trophy.
calendar | 📅 | cal-en-dar | Ends in “dar”. | Mark the date on the calendar.
solution | 🧩 | so-lu-tion | Just one L, and “shun” is T-I-O-N. | We found the solution to the puzzle.
shield | 🛡️ | shield | S-H is first. Then it’s I before E. | The knight held up a strong shield.
division | ➗ | di-vi-sion | All the vowels are I’s, until the O near the end. | Sharing cookies equally is a kind of division.
neighbor | 🏘️ | neigh-bor | The long A is spelled E-I-G-H. | Our neighbor has a big garden.
receive | 📬 | re-ceive | Right after the C, it’s E before I. | I hope to receive a letter from Grandma.
entrance | 🚪 | en-trance | The end is A-N-C-E, with an A. | The castle has guards at the main entrance.
fraction | 🍕 | frac-tion | The K sound is just a C. The end is T-I-O-N. | One half is a bigger fraction than one third.
ceiling | 🎈 | ceil-ing | It starts with C, so E comes before I. | My balloon floated up to the ceiling. | say
curious | 🐈 | cu-ri-ous | The end sounds like “us”, but it’s O-U-S. | The curious kitten looked inside the box.
astronaut | 👩‍🚀 | as-tro-naut | “astro” means star. There’s an A and a U near the end. | The astronaut floated in space.
photograph | 📷 | pho-to-graph | “photo” means light. The end has P-H, like the start. | Grandpa took a photograph of our family.
decision | 🤔 | de-ci-sion | The S sound is spelled with a C. The end is S-I-O-N. | Picking just one flavor is a hard decision.
niece | 👧 | niece | I before E, and the S sound is spelled C-E. | My aunt says I’m her favorite niece.
telescope | 🔭 | tel-e-scope | “tele” means far away. | We saw the moon through a telescope.
enormous | 🐋 | e-nor-mous | Just one N and one M. The end is O-U-S. | The enormous whale came up for air.
direction | 🧭 | di-rec-tion | It starts with D-I, and “shun” is T-I-O-N. | A compass shows you which direction is north.
submarine | 🌊 | sub-ma-rine | “sub” means under. The long E sound is just an I. | The submarine dove deep under the sea.
chocolate | 🍫 | choc-o-late | Don’t skip the middle O. | Hot chocolate warms me up.
receipt | 🧾 | re-ceipt | E before I, and then there’s a silent P. | The store gave us a receipt for the shoes.
structure | 🌉 | struc-ture | “struct” means build. It ends like “picture”. | A bridge has to be a strong structure.
television | 📺 | tel-e-vi-sion | “tele” means far away. The end is S-I-O-N. | We watched a movie on television.
invisible | 🕵️ | in-vis-i-ble | It has three I’s, and no A at all. | The spy wrote a note in invisible ink.
knowledge | 🧠 | knowl-edge | Starts with “know”. | Reading builds your knowledge.
invention | 💡 | in-ven-tion | “ven” is in the middle, and “shun” is T-I-O-N. | The light bulb was a clever invention.
delicious | 🥧 | de-li-cious | The S-H sound is spelled C-I. Then it’s O-U-S. | Grandma’s apple pie is delicious.
column | 📊 | col-umn | There’s a silent N after the M. | Add up the numbers in the first column.
achieve | 🏅 | a-chieve | I before E, and a silent E at the end. | You can achieve a lot if you practice.
microscope | 🦠 | mi-cro-scope | “micro” means very small. The end rhymes with “hope”. | We looked at pond water under a microscope.
confusion | 😕 | con-fu-sion | The U says its name. The end is S-I-O-N. | The twins caused a lot of confusion at school.
character | 🦸 | char-ac-ter | The first K sound is spelled C-H. The second is just C. | Who is your favorite character in the book?
separate | ✂️ | sep-a-rate | There’s “a rat” in the middle. | Keep the red and blue blocks separate.
transport | 🚚 | trans-port | “port” means carry. Listen for the N before the S. | Big trucks transport food to the stores.
attention | 👀 | at-ten-tion | Two T’s near the front, and one more near the end. | Please pay attention to the teacher.
temperature | 🌡️ | tem-per-a-ture | Say all four parts. | The temperature dropped overnight.
explosion | 🎆 | ex-plo-sion | The second letter is X. The end is S-I-O-N. | The fireworks ended in an explosion of color.
audience | 👏 | au-di-ence | “aud” means hear. The ending has E’s, not an A. | The audience clapped after the show.
foreign | 🗣️ | for-eign | E comes before I, and there’s a silent G. | Mom is learning to speak a foreign language.
interview | 🎤 | in-ter-view | “inter” means between. The last letter is a W. | I heard an interview with a famous singer.
deceive | 🦎 | de-ceive | It means to trick. After the C, it’s E before I. | A chameleon’s colors can deceive hungry birds.
orchestra | 🎻 | or-ches-tra | The K sound is spelled C-H, and the last letter is an A. | My cousin plays the violin in an orchestra.
incredible | 🎪 | in-cred-i-ble | “cred” means believe. The end is I-B-L-E. | The acrobat did an incredible flip.
government | 🏛️ | gov-ern-ment | Starts with “govern”. Keep the N. | The government makes laws.
aquarium | 🐠 | a-quar-i-um | It starts with “aqua”, which means water. | We watched the fish at the aquarium.
occasion | 👗 | oc-ca-sion | Two C’s, but only one S. | A royal ball is a very special occasion.
schedule | 🚏 | sched-ule | It starts like “school”: S-C-H. | The schedule says the bus comes at noon.
definitely | ✅ | def-i-nite-ly | It has “finite” inside. | I will definitely be there.
comfortable | 🛋️ | com-fort-a-ble | There’s a “fort” inside, and the end is A-B-L-E. | This big old couch is so comfortable.
perceive | 🦉 | per-ceive | It means to notice. It starts with P-E-R. | Owls can perceive tiny sounds in the dark.
environment | 🌍 | en-vi-ron-ment | “iron” is hiding inside. | Recycling helps the environment.
biography | 📖 | bi-og-ra-phy | “bio” means life. The F sound is spelled P-H. | I read a biography of a famous inventor.
atmosphere | 🌤️ | at-mos-phere | It has “sphere” inside, which means a ball. | The atmosphere is the air all around Earth.
restaurant | 🍽️ | res-tau-rant | T-A-U is in the middle. | We ate dinner at a restaurant.
embarrass | 😳 | em-bar-rass | Two R’s and two S’s. | I didn’t mean to embarrass you.
conceited | 🦚 | con-ceit-ed | It means too proud. After the C, it’s E before I. | The conceited peacock kept showing off.
necessary | ❗ | nec-es-sary | One C, two S’s: one collar, two sleeves. | Sleep is necessary for good health.
rhythm | 🥁 | rhy-thm | No A, E, I, O or U in this one. | Clap to the rhythm of the drum.
accommodate | 🏨 | ac-com-mo-date | It has room for two C’s and two M’s. | This hotel can accommodate fifty guests.`,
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
  const LEVELS = LEVEL_INFO.map((info) => { const words = read(LEVEL_TEXT[info.level], info.level); return { ...info, words, steps: inSteps(words) }; });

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

  return {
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
if (typeof window !== 'undefined') window.WORDS = WORDS; // the server reads the levels too (server/milestones.js)
