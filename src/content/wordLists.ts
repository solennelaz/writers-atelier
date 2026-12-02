// Starter content: every example was written for the Atelier. Your own patterns are added from your writing.
import type { CategoryId } from '../types';

export interface WordListWord { word: string; sense: string; example: string }
export interface WordList { id: string; title: string; blurb: string; category: CategoryId; words: WordListWord[] }

export const WORD_LISTS = [
 {
  "id": "walking",
  "title": "Walking",
  "blurb": "How someone moves tells the reader who they are.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "amble",
    "sense": "walk slowly, relaxed, no goal",
    "example": "They ambled along the seafront, licking their ice creams."
   },
   {
    "word": "stroll",
    "sense": "a slow, pleasant walk for pleasure",
    "example": "We strolled through the market on Sunday morning."
   },
   {
    "word": "saunter",
    "sense": "walk slowly with easy confidence",
    "example": "He sauntered in an hour late, as if he owned the place."
   },
   {
    "word": "stride",
    "sense": "long, purposeful steps",
    "example": "The director strode onto the stage and clapped twice."
   },
   {
    "word": "march",
    "sense": "firm, regular steps; angry or determined",
    "example": "She marched up to the bar and demanded a refund."
   },
   {
    "word": "strut",
    "sense": "walk proudly, chest out, showing off",
    "example": "He strutted across the dance floor in his new boots."
   },
   {
    "word": "sashay",
    "sense": "walk with swinging hips, theatrical and flirtatious",
    "example": "The drag queen sashayed down the runway."
   },
   {
    "word": "swagger",
    "sense": "walk with arrogant, swinging confidence",
    "example": "The bouncer swaggered over, arms folded."
   },
   {
    "word": "totter",
    "sense": "unsteady little steps, about to fall",
    "example": "She tottered home in heels two sizes too high."
   },
   {
    "word": "teeter",
    "sense": "sway on the edge of losing balance",
    "example": "He teetered on the edge of the stage."
   },
   {
    "word": "wobble",
    "sense": "move unsteadily from side to side",
    "example": "The tray wobbled; the champagne flutes wobbled with it."
   },
   {
    "word": "stagger",
    "sense": "walk heavily, almost falling (drunk, hurt)",
    "example": "At four a.m. we staggered out into the daylight."
   },
   {
    "word": "stumble",
    "sense": "trip, catch yourself, keep going",
    "example": "She stumbled over the cable and laughed it off."
   },
   {
    "word": "shuffle",
    "sense": "drag the feet without lifting them",
    "example": "He shuffled to the kitchen in his slippers."
   },
   {
    "word": "trudge",
    "sense": "walk slowly and heavily, tired",
    "example": "We trudged back through the snow."
   },
   {
    "word": "plod",
    "sense": "slow, heavy, monotonous steps",
    "example": "The tourists plodded up the hill behind the guide."
   },
   {
    "word": "tiptoe",
    "sense": "walk on the toes, silently",
    "example": "I tiptoed past his door at dawn."
   },
   {
    "word": "limp",
    "sense": "walk unevenly because of an injury",
    "example": "She limped off stage, still smiling."
   },
   {
    "word": "hobble",
    "sense": "walk with difficulty, painfully",
    "example": "The old dancer hobbled to his seat."
   },
   {
    "word": "scurry",
    "sense": "quick short steps, like a small animal",
    "example": "The waiters scurried between the tables."
   },
   {
    "word": "dart",
    "sense": "move suddenly and fast",
    "example": "A child darted between our legs."
   },
   {
    "word": "prance",
    "sense": "spring and step proudly, almost dancing",
    "example": "He pranced around the room in her feather boa."
   }
  ]
 },
 {
  "id": "looking",
  "title": "Looking",
  "blurb": "Each way of looking is a different intention.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "glance",
    "sense": "a quick look",
    "example": "She glanced at the station clock between two songs."
   },
   {
    "word": "glimpse",
    "sense": "see something briefly, by chance",
    "example": "I glimpsed his face in the crowd, then lost it."
   },
   {
    "word": "peer",
    "sense": "look closely, with effort",
    "example": "He peered into the dark water."
   },
   {
    "word": "gaze",
    "sense": "a long, steady look, often tender or dreamy",
    "example": "They gazed at each other across the table."
   },
   {
    "word": "gawk",
    "sense": "stare stupidly, open-mouthed",
    "example": "Tourists gawked at the dancers in the window."
   },
   {
    "word": "ogle",
    "sense": "look at someone with obvious desire",
    "example": "He ogled the waitress all evening."
   },
   {
    "word": "leer",
    "sense": "look with unpleasant, sly desire",
    "example": "The man at the bar leered at us."
   },
   {
    "word": "eye",
    "sense": "look at with interest or suspicion",
    "example": "She eyed the last croissant."
   },
   {
    "word": "scan",
    "sense": "look quickly over a whole area",
    "example": "I scanned the room for a familiar face."
   },
   {
    "word": "scrutinise",
    "sense": "examine very closely and critically",
    "example": "The critic scrutinised every line of the script."
   },
   {
    "word": "squint",
    "sense": "look with half-closed eyes",
    "example": "We squinted into the sun."
   },
   {
    "word": "survey",
    "sense": "look over the whole of something, assessing",
    "example": "She surveyed the wreckage of the party."
   }
  ]
 },
 {
  "id": "hands",
  "title": "Hands & touch",
  "blurb": "One exact verb instead of “touched”.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "stroke",
    "sense": "move the hand gently over, repeatedly",
    "example": "He stroked her hair until she fell asleep."
   },
   {
    "word": "caress",
    "sense": "touch tenderly, lovingly",
    "example": "Her fingers caressed the back of his neck."
   },
   {
    "word": "brush",
    "sense": "touch lightly in passing",
    "example": "His hand brushed mine under the table."
   },
   {
    "word": "graze",
    "sense": "touch very lightly, barely making contact",
    "example": "Her lips grazed his ear."
   },
   {
    "word": "trace",
    "sense": "follow a line or shape with a finger",
    "example": "She traced the tattoo on his shoulder."
   },
   {
    "word": "knead",
    "sense": "press and squeeze with the hands, like dough",
    "example": "He kneaded the knots out of my shoulders."
   },
   {
    "word": "squeeze",
    "sense": "press firmly",
    "example": "She squeezed my hand three times: I love you."
   },
   {
    "word": "clutch",
    "sense": "hold tightly, out of fear or need",
    "example": "He clutched the railing as the boat rolled."
   },
   {
    "word": "grip",
    "sense": "hold very firmly",
    "example": "Grip the bar and don't let go."
   },
   {
    "word": "cup",
    "sense": "hold in a curved hand",
    "example": "He cupped her face in his hands."
   },
   {
    "word": "pinch",
    "sense": "squeeze between finger and thumb",
    "example": "She pinched his bum on the way past."
   },
   {
    "word": "tickle",
    "sense": "touch lightly to make someone laugh or shiver",
    "example": "The feather tickled the inside of her thigh."
   },
   {
    "word": "fondle",
    "sense": "touch and stroke sexually or lovingly",
    "example": "They fondled each other in the back of the taxi."
   },
   {
    "word": "rub",
    "sense": "move the hand back and forth with pressure",
    "example": "He rubbed his eyes and yawned."
   },
   {
    "word": "nudge",
    "sense": "push gently with the elbow",
    "example": "She nudged me: look who just walked in."
   },
   {
    "word": "poke",
    "sense": "push with a finger or pointed thing",
    "example": "He poked the jellyfish with a stick."
   },
   {
    "word": "prod",
    "sense": "poke repeatedly, to urge",
    "example": "The director prodded us towards the stage."
   },
   {
    "word": "cradle",
    "sense": "hold gently and protectively",
    "example": "She cradled the kitten against her chest."
   }
  ]
 },
 {
  "id": "intimacy",
  "title": "Kissing & desire",
  "blurb": "Bodies close together: precise verbs make the scene.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "peck",
    "sense": "a quick light kiss",
    "example": "He gave her a peck on the cheek."
   },
   {
    "word": "smooch",
    "sense": "kiss noisily, playfully",
    "example": "Two old lovers smooched on the bench."
   },
   {
    "word": "nuzzle",
    "sense": "rub gently with the nose or face",
    "example": "The cat nuzzled her neck; so did he."
   },
   {
    "word": "nibble",
    "sense": "take small, gentle bites",
    "example": "She nibbled his earlobe."
   },
   {
    "word": "lick",
    "sense": "pass the tongue over",
    "example": "He licked the salt from her wrist."
   },
   {
    "word": "straddle",
    "sense": "sit with one leg on each side",
    "example": "She straddled him on the armchair."
   },
   {
    "word": "grind",
    "sense": "press and rub the hips rhythmically",
    "example": "They ground against each other on the dance floor."
   },
   {
    "word": "arch",
    "sense": "curve the back or body",
    "example": "She arched her back as his hand slid lower."
   },
   {
    "word": "writhe",
    "sense": "twist and turn the body, in pleasure or pain",
    "example": "He writhed under the feather."
   },
   {
    "word": "squirm",
    "sense": "wriggle from discomfort or embarrassment",
    "example": "I squirmed in my seat during the love scene."
   },
   {
    "word": "quiver",
    "sense": "shake slightly and quickly",
    "example": "Her thighs quivered."
   },
   {
    "word": "shudder",
    "sense": "a strong shake through the whole body",
    "example": "He shuddered and went still."
   },
   {
    "word": "tremble",
    "sense": "shake slightly, from emotion or cold",
    "example": "Her hands trembled as she undid the buttons."
   },
   {
    "word": "melt",
    "sense": "soften completely, emotionally or physically",
    "example": "She melted into his arms."
   }
  ]
 },
 {
  "id": "voice",
  "title": "Ways of speaking",
  "blurb": "For when the manner matters. Plain “said” is usually best.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "whisper",
    "sense": "speak very softly, with breath",
    "example": "“Don't stop,” she whispered."
   },
   {
    "word": "murmur",
    "sense": "a soft, low, continuous voice",
    "example": "He murmured something into her hair."
   },
   {
    "word": "mutter",
    "sense": "speak low and grumpily, half to yourself",
    "example": "“Typical,” she muttered."
   },
   {
    "word": "mumble",
    "sense": "speak unclearly",
    "example": "He mumbled an apology."
   },
   {
    "word": "purr",
    "sense": "a low, soft, satisfied voice",
    "example": "“Come here,” she purred."
   },
   {
    "word": "drawl",
    "sense": "speak slowly, stretching the vowels",
    "example": "“Well, darling,” he drawled."
   },
   {
    "word": "snap",
    "sense": "speak suddenly and sharply, annoyed",
    "example": "“I said no,” she snapped."
   },
   {
    "word": "hiss",
    "sense": "speak sharply through the teeth",
    "example": "“Not here,” he hissed."
   },
   {
    "word": "bark",
    "sense": "shout a short, rough order",
    "example": "“Places!” the stage manager barked."
   },
   {
    "word": "stammer",
    "sense": "speak with pauses and repeated sounds",
    "example": "He stammered his way through the toast."
   },
   {
    "word": "blurt",
    "sense": "say suddenly, without thinking",
    "example": "“I love you,” I blurted."
   },
   {
    "word": "croon",
    "sense": "sing or speak softly and sentimentally",
    "example": "He crooned an old French song."
   },
   {
    "word": "rasp",
    "sense": "a harsh, rough voice",
    "example": "“Water,” he rasped."
   }
  ]
 },
 {
  "id": "laughing-crying",
  "title": "Laughing & crying",
  "blurb": "The size and sound of an emotion.",
  "category": "emotional-language",
  "words": [
   {
    "word": "giggle",
    "sense": "light, silly, nervous laughter",
    "example": "We giggled through the whole sermon."
   },
   {
    "word": "chuckle",
    "sense": "a quiet, warm laugh",
    "example": "He chuckled at his own joke."
   },
   {
    "word": "snicker",
    "sense": "a sly, half-hidden laugh",
    "example": "The back row snickered."
   },
   {
    "word": "snort",
    "sense": "a laugh that comes through the nose",
    "example": "She snorted into her wine."
   },
   {
    "word": "cackle",
    "sense": "a loud, harsh laugh, like a witch",
    "example": "The aunts cackled in the kitchen."
   },
   {
    "word": "guffaw",
    "sense": "a loud, open, belly laugh",
    "example": "The whole bar guffawed."
   },
   {
    "word": "howl",
    "sense": "laugh (or cry) very loudly",
    "example": "We howled until we cried."
   },
   {
    "word": "sob",
    "sense": "cry noisily, with catching breaths",
    "example": "She sobbed into his shirt."
   },
   {
    "word": "weep",
    "sense": "cry, often quietly and for a long time (literary)",
    "example": "He wept through the last scene of the film."
   },
   {
    "word": "whimper",
    "sense": "small, weak crying sounds",
    "example": "The puppy whimpered at the door."
   },
   {
    "word": "sniffle",
    "sense": "sniff repeatedly while crying a little",
    "example": "She sniffled through the speech."
   },
   {
    "word": "wail",
    "sense": "a long, loud, high cry of grief",
    "example": "Somewhere a baby wailed."
   },
   {
    "word": "well up",
    "sense": "tears start to fill the eyes",
    "example": "My eyes welled up when she sang."
   },
   {
    "word": "choke up",
    "sense": "be unable to speak from emotion",
    "example": "He choked up halfway through the toast."
   }
  ]
 },
 {
  "id": "body-sounds",
  "title": "Sounds people make",
  "blurb": "Pleasure, pain, effort: each sound is a different body.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "moan",
    "sense": "a long low sound of pleasure or pain",
    "example": "She moaned and pulled him closer."
   },
   {
    "word": "groan",
    "sense": "a deep, heavy sound of pain, effort or pleasure",
    "example": "He groaned as he sat down."
   },
   {
    "word": "pant",
    "sense": "breathe fast and hard",
    "example": "We were panting at the top of the stairs."
   },
   {
    "word": "squeal",
    "sense": "a high, excited cry",
    "example": "The kids squealed at the fireworks."
   },
   {
    "word": "yelp",
    "sense": "a short, sharp cry of surprise or pain",
    "example": "He yelped when the wax dripped."
   },
   {
    "word": "grunt",
    "sense": "a short, low sound from the throat",
    "example": "He grunted an answer."
   },
   {
    "word": "purr",
    "sense": "a low contented vibrating sound",
    "example": "She practically purred under his hands."
   },
   {
    "word": "whimper",
    "sense": "small needy sounds",
    "example": "He whimpered for more."
   }
  ]
 },
 {
  "id": "object-sounds",
  "title": "Sounds of things",
  "blurb": "English has a verb for almost every noise.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "creak",
    "sense": "a long squeak of wood or hinges",
    "example": "The floorboards creaked under us."
   },
   {
    "word": "rustle",
    "sense": "soft sound of paper, leaves or silk",
    "example": "Her dress rustled as she turned."
   },
   {
    "word": "thud",
    "sense": "a dull, heavy sound of impact",
    "example": "His boots thudded to the floor."
   },
   {
    "word": "thump",
    "sense": "a heavy dull blow, often repeated",
    "example": "The bass thumped through the wall."
   },
   {
    "word": "clink",
    "sense": "a light ringing of glass or metal",
    "example": "Our glasses clinked."
   },
   {
    "word": "clatter",
    "sense": "loud rattling of hard objects",
    "example": "The cutlery clattered onto the tiles."
   },
   {
    "word": "crackle",
    "sense": "small sharp popping sounds",
    "example": "The fire crackled."
   },
   {
    "word": "hiss",
    "sense": "a long “sss” sound",
    "example": "The steam hissed from the coffee machine."
   },
   {
    "word": "squelch",
    "sense": "a wet sucking sound",
    "example": "Our boots squelched in the mud."
   },
   {
    "word": "rattle",
    "sense": "quick knocking sounds",
    "example": "The window rattled in the wind."
   },
   {
    "word": "jingle",
    "sense": "light ringing of small metal objects",
    "example": "Her bracelets jingled when she laughed."
   },
   {
    "word": "buzz",
    "sense": "a continuous low vibrating sound",
    "example": "The neon sign buzzed."
   },
   {
    "word": "swish",
    "sense": "a soft sound of quick movement through air",
    "example": "The curtain swished open."
   },
   {
    "word": "crunch",
    "sense": "the sound of something crushed",
    "example": "Gravel crunched under the tyres."
   }
  ]
 },
 {
  "id": "light",
  "title": "Light",
  "blurb": "Size, steadiness and warmth of light.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "glow",
    "sense": "steady, warm light, often from inside",
    "example": "The candle glowed on the nightstand."
   },
   {
    "word": "gleam",
    "sense": "a steady shine on a polished surface",
    "example": "His shoes gleamed."
   },
   {
    "word": "glint",
    "sense": "a quick, hard flash",
    "example": "Something glinted in the water."
   },
   {
    "word": "glimmer",
    "sense": "a faint, wavering light",
    "example": "A glimmer of light under the door."
   },
   {
    "word": "glitter",
    "sense": "many small bright flashes",
    "example": "The sea glittered at noon."
   },
   {
    "word": "shimmer",
    "sense": "soft, wavering light",
    "example": "Their scales shimmered in the moonlight."
   },
   {
    "word": "flicker",
    "sense": "unsteady light, on and off",
    "example": "The streetlight flickered."
   },
   {
    "word": "flash",
    "sense": "a sudden brief burst of light",
    "example": "A camera flashed in the front row."
   },
   {
    "word": "blaze",
    "sense": "burn or shine strongly and fiercely",
    "example": "The stage lights blazed."
   },
   {
    "word": "dazzle",
    "sense": "so bright it blinds for a moment",
    "example": "The spotlight dazzled her."
   },
   {
    "word": "twinkle",
    "sense": "shine with small changing points (stars)",
    "example": "The city twinkled below us."
   },
   {
    "word": "dappled",
    "sense": "marked with patches of light and shade",
    "example": "We lay in the dappled shade of the plane trees."
   }
  ]
 },
 {
  "id": "texture",
  "title": "Texture",
  "blurb": "Give the reader a fingertip.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "silky",
    "sense": "smooth, soft and shiny, like silk",
    "example": "Her silky hair slid through his fingers."
   },
   {
    "word": "velvety",
    "sense": "soft and thick, like velvet",
    "example": "The velvety skin of a peach."
   },
   {
    "word": "satiny",
    "sense": "smooth and shiny",
    "example": "Satiny sheets, cool at first."
   },
   {
    "word": "slick",
    "sense": "smooth and wet or oily",
    "example": "His chest was slick with sweat."
   },
   {
    "word": "slippery",
    "sense": "hard to hold because smooth or wet",
    "example": "The rocks were slippery with seaweed."
   },
   {
    "word": "sticky",
    "sense": "glue-like, things cling to it",
    "example": "Sticky fingers from the candyfloss."
   },
   {
    "word": "damp",
    "sense": "slightly wet, often unpleasant",
    "example": "The towels were still damp."
   },
   {
    "word": "clammy",
    "sense": "damp, cold and sticky (skin)",
    "example": "His handshake was clammy."
   },
   {
    "word": "coarse",
    "sense": "rough, thick grains or fibres",
    "example": "A coarse wool blanket."
   },
   {
    "word": "bristly",
    "sense": "short stiff hairs",
    "example": "His bristly jaw against my cheek."
   },
   {
    "word": "stubbly",
    "sense": "with short beard growth",
    "example": "A stubbly chin at three a.m."
   },
   {
    "word": "calloused",
    "sense": "skin hardened by work",
    "example": "A guitarist's calloused fingertips."
   },
   {
    "word": "downy",
    "sense": "covered in very soft fine hair",
    "example": "The downy back of her neck."
   },
   {
    "word": "supple",
    "sense": "soft and bending easily",
    "example": "Supple leather boots."
   },
   {
    "word": "plush",
    "sense": "thick, soft and luxurious",
    "example": "A plush velvet sofa."
   },
   {
    "word": "gritty",
    "sense": "with small hard grains",
    "example": "Gritty sand in the sheets."
   }
  ]
 },
 {
  "id": "smell-taste",
  "title": "Smell & taste",
  "blurb": "Usually the thinnest senses in writing: build a stock.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "fragrant",
    "sense": "pleasantly scented",
    "example": "A fragrant cloud of jasmine."
   },
   {
    "word": "musky",
    "sense": "warm, animal, sensual smell",
    "example": "The musky smell of his neck."
   },
   {
    "word": "smoky",
    "sense": "smelling or tasting of smoke",
    "example": "A smoky whisky."
   },
   {
    "word": "earthy",
    "sense": "of soil, mushrooms, woods",
    "example": "An earthy red wine."
   },
   {
    "word": "briny",
    "sense": "salty, of the sea",
    "example": "The briny air of the harbour."
   },
   {
    "word": "yeasty",
    "sense": "of bread dough or beer",
    "example": "The bakery smelled warm and yeasty."
   },
   {
    "word": "pungent",
    "sense": "strong and sharp, stings the nose",
    "example": "Pungent garlic on his breath."
   },
   {
    "word": "acrid",
    "sense": "bitter, burning, unpleasant",
    "example": "Acrid smoke from the kitchen."
   },
   {
    "word": "rancid",
    "sense": "stale and rotten (fat, butter)",
    "example": "The butter had gone rancid."
   },
   {
    "word": "tangy",
    "sense": "sharp and pleasantly acidic",
    "example": "A tangy lemon tart."
   },
   {
    "word": "tart",
    "sense": "sour, sharp",
    "example": "Tart green apples."
   },
   {
    "word": "savoury",
    "sense": "salty, not sweet",
    "example": "Savoury crêpes with ham and cheese."
   },
   {
    "word": "cloying",
    "sense": "so sweet it becomes sickly",
    "example": "A cloying perfume filled the lift."
   },
   {
    "word": "waft",
    "sense": "(of a smell) drift through the air",
    "example": "The smell of croissants wafted up the stairs."
   },
   {
    "word": "whiff",
    "sense": "a brief smell",
    "example": "I caught a whiff of his cologne."
   },
   {
    "word": "reek",
    "sense": "smell very strongly and unpleasantly",
    "example": "The room reeked of beer."
   }
  ]
 },
 {
  "id": "faces",
  "title": "Faces",
  "blurb": "Expressions as verbs: show, don’t tell.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "frown",
    "sense": "lower the eyebrows, worried or displeased",
    "example": "She frowned at the bill."
   },
   {
    "word": "scowl",
    "sense": "an angry, bad-tempered frown",
    "example": "He scowled at the photographer."
   },
   {
    "word": "glare",
    "sense": "stare angrily",
    "example": "She glared at him across the table."
   },
   {
    "word": "grimace",
    "sense": "twist the face in pain or disgust",
    "example": "He grimaced at the taste."
   },
   {
    "word": "wince",
    "sense": "a quick tightening of the face in pain",
    "example": "I winced as she pulled the plaster."
   },
   {
    "word": "smirk",
    "sense": "a smug, self-satisfied smile",
    "example": "She smirked when he lost."
   },
   {
    "word": "beam",
    "sense": "a wide, happy smile",
    "example": "The bride beamed."
   },
   {
    "word": "grin",
    "sense": "a broad smile showing teeth",
    "example": "He grinned like a schoolboy."
   },
   {
    "word": "pout",
    "sense": "push the lips out, sulky or sexy",
    "example": "She pouted for the camera."
   },
   {
    "word": "sneer",
    "sense": "a contemptuous curl of the lip",
    "example": "He sneered at our cheap wine."
   },
   {
    "word": "flush",
    "sense": "go red from heat, emotion or desire",
    "example": "Her cheeks flushed."
   },
   {
    "word": "purse one's lips",
    "sense": "press the lips into a small tight circle",
    "example": "My mother pursed her lips."
   },
   {
    "word": "raise an eyebrow",
    "sense": "lift one eyebrow: doubt or amusement",
    "example": "She raised an eyebrow at his story."
   }
  ]
 },
 {
  "id": "posture",
  "title": "Posture & stillness",
  "blurb": "How a body sits, leans and waits.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "slouch",
    "sense": "sit or stand with shoulders rounded, lazy",
    "example": "Stop slouching at the table."
   },
   {
    "word": "slump",
    "sense": "fall or sit heavily, exhausted",
    "example": "He slumped onto the sofa."
   },
   {
    "word": "lounge",
    "sense": "lie or sit lazily and comfortably",
    "example": "We lounged by the pool all afternoon."
   },
   {
    "word": "sprawl",
    "sense": "lie with arms and legs spread out",
    "example": "He sprawled across the whole bed."
   },
   {
    "word": "perch",
    "sense": "sit on the edge of something",
    "example": "She perched on the arm of his chair."
   },
   {
    "word": "crouch",
    "sense": "bend low, knees bent, on the feet",
    "example": "He crouched beside the child."
   },
   {
    "word": "recline",
    "sense": "lie back comfortably",
    "example": "She reclined on a chaise longue."
   },
   {
    "word": "hunch",
    "sense": "bend the shoulders forward",
    "example": "He hunched over his laptop."
   },
   {
    "word": "fidget",
    "sense": "move restlessly, unable to keep still",
    "example": "The kids fidgeted through the speech."
   },
   {
    "word": "sway",
    "sense": "move slowly from side to side",
    "example": "We swayed to the music."
   }
  ]
 },
 {
  "id": "eating",
  "title": "Eating & drinking",
  "blurb": "Appetite has many speeds.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "nibble",
    "sense": "take small bites",
    "example": "She nibbled a breadstick."
   },
   {
    "word": "munch",
    "sense": "eat steadily and audibly",
    "example": "He munched his way through the crisps."
   },
   {
    "word": "gobble",
    "sense": "eat fast and greedily",
    "example": "The kids gobbled their cake."
   },
   {
    "word": "wolf down",
    "sense": "eat very quickly and hungrily",
    "example": "He wolfed down two burgers."
   },
   {
    "word": "devour",
    "sense": "eat hungrily and completely (also figurative)",
    "example": "She devoured the book in one night."
   },
   {
    "word": "savour",
    "sense": "eat slowly to enjoy every bit",
    "example": "Savour the last spoonful."
   },
   {
    "word": "slurp",
    "sense": "drink or eat noisily",
    "example": "He slurped his soup."
   },
   {
    "word": "sip",
    "sense": "drink in small mouthfuls",
    "example": "She sipped her champagne."
   },
   {
    "word": "gulp",
    "sense": "swallow quickly and in large amounts",
    "example": "He gulped down the water."
   },
   {
    "word": "swig",
    "sense": "a big quick drink, often from a bottle",
    "example": "She took a swig of rum."
   }
  ]
 },
 {
  "id": "weather",
  "title": "Weather & temperature",
  "blurb": "One word instead of “very hot” or “very cold”.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "sweltering",
    "sense": "hot and humid, exhausting",
    "example": "A sweltering night in August."
   },
   {
    "word": "scorching",
    "sense": "extremely hot, burning",
    "example": "The scorching sand burned our feet."
   },
   {
    "word": "stifling",
    "sense": "so hot and airless you can't breathe",
    "example": "The dressing room was stifling."
   },
   {
    "word": "muggy",
    "sense": "warm and damp, heavy",
    "example": "A muggy afternoon before the storm."
   },
   {
    "word": "balmy",
    "sense": "pleasantly warm and mild",
    "example": "A balmy evening on the terrace."
   },
   {
    "word": "crisp",
    "sense": "cold, dry and fresh",
    "example": "A crisp winter morning."
   },
   {
    "word": "nippy",
    "sense": "a bit cold",
    "example": "It's nippy out: take a jacket."
   },
   {
    "word": "bitter",
    "sense": "painfully cold",
    "example": "A bitter wind off the river."
   },
   {
    "word": "drizzle",
    "sense": "very light fine rain",
    "example": "It drizzled all day."
   },
   {
    "word": "pour",
    "sense": "rain very heavily",
    "example": "It poured as we left the club."
   },
   {
    "word": "gust",
    "sense": "a sudden strong rush of wind",
    "example": "A gust blew her hat into the canal."
   }
  ]
 },
 {
  "id": "instead-of-very",
  "title": "Instead of “very + adjective”",
  "blurb": "One precise adjective usually beats very or really plus a weak one.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "exhausted",
    "sense": "very tired, drained",
    "example": "By the last encore the drummer was too exhausted to lift his sticks."
   },
   {
    "word": "furious",
    "sense": "very angry",
    "example": "The chef was furious when the fish order arrived three hours late."
   },
   {
    "word": "freezing",
    "sense": "very cold",
    "example": "The platform was freezing, so we waited in the station café instead."
   },
   {
    "word": "starving",
    "sense": "very hungry (informal)",
    "example": "We reached the village starving and ordered everything on the board."
   },
   {
    "word": "delighted",
    "sense": "very pleased",
    "example": "She was delighted to find the old cinema still showing silent films."
   },
   {
    "word": "terrified",
    "sense": "very frightened",
    "example": "He was terrified of the cable car but took it anyway."
   },
   {
    "word": "spotless",
    "sense": "very clean, without a mark",
    "example": "The kitchen was spotless by midnight, every copper pan back on its hook."
   },
   {
    "word": "filthy",
    "sense": "very dirty",
    "example": "After the festival our boots were filthy and our tent was worse."
   },
   {
    "word": "enormous",
    "sense": "very big",
    "example": "An enormous chandelier hung over the stalls like a frozen firework."
   },
   {
    "word": "minute",
    "sense": "very small (my-NEWT)",
    "example": "The hotel room was minute, but the balcony looked straight onto the square."
   },
   {
    "word": "deafening",
    "sense": "very loud",
    "example": "The applause was deafening, and the soprano bowed a third time."
   },
   {
    "word": "scorching",
    "sense": "very hot (weather, ground)",
    "example": "By noon the cobbles were scorching and the market had emptied."
   },
   {
    "word": "exquisite",
    "sense": "very beautiful and delicate",
    "example": "The pastry was exquisite, each layer as thin as tissue paper."
   },
   {
    "word": "ancient",
    "sense": "very old",
    "example": "An ancient tram rattled past, its brass rails polished by a century of hands."
   }
  ]
 },
 {
  "id": "instead-of-get",
  "title": "Instead of “get / got”",
  "blurb": "Get does a dozen jobs; a precise verb shows which one you mean.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "receive",
    "sense": "be given or sent",
    "example": "She received the contract the morning after her audition in Leeds."
   },
   {
    "word": "earn",
    "sense": "get money or respect by working",
    "example": "He earned more busking in one August week than in a month of teaching."
   },
   {
    "word": "fetch",
    "sense": "go and bring back",
    "example": "I ran upstairs to fetch a jumper before the boat left the pier."
   },
   {
    "word": "collect",
    "sense": "pick up from a place",
    "example": "We collected the keys from a bakery two streets from the flat."
   },
   {
    "word": "reach",
    "sense": "arrive at a place",
    "example": "We reached the summit just as the clouds lifted off the valley."
   },
   {
    "word": "catch",
    "sense": "get on a train, bus, plane",
    "example": "If we leave now, we can still catch the last train to Ghent."
   },
   {
    "word": "grow",
    "sense": "slowly become (dark, cold, tired)",
    "example": "The square grew quiet as the shops lowered their shutters one by one."
   },
   {
    "word": "grasp",
    "sense": "understand something difficult",
    "example": "It took me years to grasp why the old tune made my father cry."
   },
   {
    "word": "persuade",
    "sense": "get someone to do something",
    "example": "She persuaded the owner to let the band play past midnight."
   },
   {
    "word": "manage",
    "sense": "succeed in doing something hard",
    "example": "Somehow we managed to find a table on the busiest night of the year."
   },
   {
    "word": "obtain",
    "sense": "get with effort (formal)",
    "example": "Obtaining a work permit took longer than learning the language."
   },
   {
    "word": "recover",
    "sense": "get better, get back",
    "example": "The town took a decade to recover from the closure of the mill."
   }
  ]
 },
 {
  "id": "instead-of-nice",
  "title": "Instead of “nice” and “good”",
  "blurb": "Say what kind of nice: pleasant to be with, to eat, to look at, or to sit in.",
  "category": "vocabulary-range",
  "words": [
   {
    "word": "charming",
    "sense": "pleasant in an attractive way",
    "example": "The town was charming in daylight and a little eerie after dark."
   },
   {
    "word": "pleasant",
    "sense": "agreeable, enjoyable, mild",
    "example": "It was a pleasant evening, warm enough to eat on the terrace."
   },
   {
    "word": "cosy",
    "sense": "warm, small and comfortable",
    "example": "The bar was cosy, all candle stubs and mismatched armchairs."
   },
   {
    "word": "thoughtful",
    "sense": "considerate of others' needs",
    "example": "It was thoughtful of her to leave a map and a loaf on the table."
   },
   {
    "word": "generous",
    "sense": "giving freely; large in amount",
    "example": "The landlord poured generous measures and refused to take our money."
   },
   {
    "word": "gracious",
    "sense": "polite and kind, with dignity",
    "example": "The conductor was gracious about the cellist's late entrance."
   },
   {
    "word": "delicious",
    "sense": "tasting very good",
    "example": "The soup was delicious, smoky with paprika and sharp with lemon."
   },
   {
    "word": "elegant",
    "sense": "stylish and graceful",
    "example": "The old hotel was elegant in a faded, slightly dusty way."
   },
   {
    "word": "inviting",
    "sense": "tempting you to enter or try",
    "example": "The lit windows of the inn looked inviting after six hours on foot."
   },
   {
    "word": "skilful",
    "sense": "good at doing something",
    "example": "He was a skilful accompanist who never let the piano drown the voice."
   },
   {
    "word": "flattering",
    "sense": "making someone look good",
    "example": "The soft stage lights were flattering to everyone over forty."
   },
   {
    "word": "worthwhile",
    "sense": "good enough to justify effort",
    "example": "The detour was worthwhile: the abbey had a choir rehearsing inside."
   },
   {
    "word": "convivial",
    "sense": "friendly, lively and sociable",
    "example": "Dinner was convivial, and nobody noticed the last tram had gone."
   }
  ]
 },
 {
  "id": "instead-of-feel",
  "title": "Instead of “felt + emotion”",
  "blurb": "Verbs that carry the feeling themselves, so you can drop the filter word felt.",
  "category": "emotional-language",
  "words": [
   {
    "word": "dread",
    "sense": "fear something coming",
    "example": "She dreaded the Monday meeting all through a sunny weekend."
   },
   {
    "word": "resent",
    "sense": "feel bitter about unfairness",
    "example": "He resented every hour the new manager spent rewriting his menu."
   },
   {
    "word": "relish",
    "sense": "enjoy keenly, savour",
    "example": "She relished the silence of the empty theatre before the doors opened."
   },
   {
    "word": "seethe",
    "sense": "be silently furious",
    "example": "He seethed all the way home, rehearsing the reply he had not made."
   },
   {
    "word": "brood",
    "sense": "think unhappily for a long time",
    "example": "For days he brooded over the review, reading it at every meal."
   },
   {
    "word": "wince",
    "sense": "flinch at pain or embarrassment",
    "example": "I winced as the trumpet missed the high note in the final bar."
   },
   {
    "word": "bristle",
    "sense": "react with sudden irritation",
    "example": "She bristled when the waiter explained the wine list to her slowly."
   },
   {
    "word": "ache",
    "sense": "want or miss painfully",
    "example": "Months later he still ached for the noise of the old market."
   },
   {
    "word": "falter",
    "sense": "lose confidence, hesitate",
    "example": "Her voice faltered on the second verse, then steadied and climbed."
   },
   {
    "word": "glow",
    "sense": "show warm pride or pleasure",
    "example": "The baker glowed as the queue stretched out of the door."
   },
   {
    "word": "squirm",
    "sense": "be uncomfortably embarrassed",
    "example": "We squirmed through the speech, staring hard at our dessert plates."
   },
   {
    "word": "bask",
    "sense": "enjoy praise or warmth",
    "example": "The young violinist basked in the applause a second too long."
   },
   {
    "word": "fret",
    "sense": "worry restlessly",
    "example": "He fretted about the weather until the first guests arrived dry."
   }
  ]
 },
 {
  "id": "instead-of-start",
  "title": "Instead of “started to / began to”",
  "blurb": "Verbs that open an action with energy, or let you drop the start altogether.",
  "category": "physical-action-verbs",
  "words": [
   {
    "word": "set off",
    "sense": "start a journey",
    "example": "We set off before dawn, the car still smelling of yesterday's coffee."
   },
   {
    "word": "set about",
    "sense": "start a task purposefully",
    "example": "She rolled up her sleeves and set about the mountain of dishes."
   },
   {
    "word": "launch into",
    "sense": "start speaking or doing eagerly",
    "example": "Without a word of greeting, he launched into the story of his flight."
   },
   {
    "word": "break into",
    "sense": "suddenly start (a run, a smile)",
    "example": "When the rain came, the whole queue broke into a run."
   },
   {
    "word": "strike up",
    "sense": "start playing or talking",
    "example": "The band struck up a waltz and the square filled with dancers."
   },
   {
    "word": "embark on",
    "sense": "begin something long or ambitious",
    "example": "At fifty she embarked on a second career as a cheesemaker."
   },
   {
    "word": "take up",
    "sense": "start a hobby or habit",
    "example": "He took up the accordion the winter his restaurant closed."
   },
   {
    "word": "kick off",
    "sense": "start an event (informal)",
    "example": "The festival kicked off with a parade of brass bands and stilt walkers."
   },
   {
    "word": "stir",
    "sense": "start to move or wake",
    "example": "The street stirred at six as the first shutters rattled up."
   },
   {
    "word": "plunge into",
    "sense": "start something suddenly, wholeheartedly",
    "example": "After the funeral he plunged into work and barely slept for weeks."
   },
   {
    "word": "flare up",
    "sense": "start suddenly and strongly",
    "example": "An old argument flared up between the brothers over the dessert."
   },
   {
    "word": "dawn on",
    "sense": "start to be understood",
    "example": "Halfway to the airport it dawned on me that the passports were at home."
   }
  ]
 }
] as WordList[];
