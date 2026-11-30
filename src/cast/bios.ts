/**
 * A bio for each of the twenty-one opponents, shown on the opponent picker (docs/cast.md).
 *
 * Voice rules:
 * - Everyone's bio is in English except Grandmaster Lin's, which is entirely in simplified Chinese
 *   (sharp, a bit rude, in character). Its English translation lives only in docs/lin-lines.md
 *   under "Bio"; keep the two in step.
 * - The dogs (Biscuit, Cloudy, Archie, Leo) dictated their own.
 * - Gary's is plain and earnest, like Gary.
 * - Jimothy is celebrated, never mocked, and kept out of politics (docs/research/jimothy.md).
 * - Leo stays cartoonish and family-friendly.
 * - Lin is a woman (她 in her bio).
 * - The newcomers are tributes in their own design: the Troll's bio credits the sculpture's four
 *   artists, the Bigfoot is an original sasquatch, and Frazzle, Ike and Kapow have their own names
 *   and faces (docs/plan-qol.md, Q9).
 *
 * A catch phrase from an emoji speaker is their usual sound plus an English gloss in brackets, so
 * the picker can explain what the table will only ever hear as noise.
 */

import type { CharacterId } from './cast'

export interface Bio {
  /** One line under the name. */
  tagline: string
  /** Three to five short sentences: backstory and table personality. */
  bio: string
  catchPhrase: string
  likes: string
  dislikes: string
}

export const BIOS: Record<CharacterId, Bio> = {
  biscuit: {
    tagline: 'A golden retriever puppy who loves you. And that joker.',
    bio:
      'Hi! I am Biscuit! I am a good boy, the vet said so, and the mail carrier, and also everyone. ' +
      'I play Mah Jongg because there are snacks and the tiles click like tiny bones. ' +
      'Sometimes I eat a joker, and it was an accident every single time. ' +
      'I change my hand whenever a different one smells better, which is a lot.',
    catchPhrase: 'Bork! (Hi! I love you! Is that a joker? Can I have it?)',
    likes: 'Tennis balls, your shoelaces, jokers (crunchy), his best buddy Leo, literally everyone',
    dislikes: 'The vacuum, the words "drop it", wall games (nobody throws anything)',
  },

  bubbles: {
    tagline: 'A horned fancy goldfish in a bowl on wheels. Wait, what were we doing?',
    bio:
      'Bubbles rolled into her first game of Mah Jongg by accident and has been winning by accident ever since. ' +
      'She has the flowing fins of a ballerina, one proud little horn, and a memory that resets every lap of her bowl. ' +
      'She starts every hand with a brilliant plan and finishes it with a completely different one. ' +
      'Nobody has had the heart to tell her the Charleston is not a dance. Oh, look, a bubble.',
    catchPhrase: 'Blub! (She forgot what she was going to say.)',
    likes: 'Shiny tiles, her wheels, meeting everyone at the table for the first time (again)',
    dislikes: 'Sharp corners, cats, being asked which hand she is building',
  },

  hoot: {
    tagline: 'An owl in tweed who has read every book on Mah Jongg. Twice.',
    bio:
      'Professor Hoot holds a doctorate in Comparative Tile Studies and the only library card at the table. ' +
      'He plays strictly by the book, weighs every discard from four angles, and will explain all four if you make eye contact. ' +
      'He is forever chasing the dazzling, high-scoring hand from chapter twelve, and it is forever one tile away. ' +
      'Bring a snack: his turns are a lecture series.',
    catchPhrase: 'Hoo. (Actually, if you will indulge me for a moment...)',
    likes: 'Footnotes, first-edition rulebooks, a strong cup of Earl Grey, any hand worth 75 points',
    dislikes: 'Being rushed, Rhonda on skates anywhere near his notes, the words "just pick one"',
  },

  web: {
    tagline: 'Webster. 80-something. Big glasses, bigger ears, a hearing aid that comes and goes.',
    bio:
      'Web has played Mah Jongg since before the card came in colors, and he has opinions about all of them. ' +
      'He switches his hearing aid off when someone starts explaining the rules and back on when someone mentions pie. ' +
      'He is a genuinely solid player. He is also, as everyone suspects, a cheat, and nobody has ever caught him. ' +
      'If his hearing aid whistles, check your rack.',
    catchPhrase: 'Eh? (He heard you. He always hears you.)',
    likes: 'Butterscotch candies, suspenders, Great-Grandma Pearl (ahem), a tile that used to be yours',
    dislikes: 'Being watched, fresh batteries, the words "roll up your sleeves"',
  },

  gary: {
    tagline: 'A perfectly normal man in a polo shirt. Brought pretzels.',
    bio:
      'Gary saw a flyer for game night and thought it sounded nice. ' +
      'He works in accounts receivable, he keeps his lawn very tidy, and he is the only one at the table who talks in full sentences, which he finds a little stressful. ' +
      'He plays a balanced, sensible game and always says thank you when he takes your tile. ' +
      'He just wants everyone to have a good time. He has noticed the dogs.',
    catchPhrase: "I'll take that tile, thank you.",
    likes: 'Pretzels, a tidy rack, mojitos, everyone getting along, Jimothy',
    dislikes: 'Arguments, sticky tiles, being asked what Archie wants',
  },

  rhonda: {
    tagline: 'A roller-derby jammer. Calls everything. Has never once waited.',
    bio:
      'Rhonda skates to game night, skates around the table, and has been asked several times to stop skating at game night. ' +
      'A jammer scores by getting past everybody as fast as possible, and she plays Mah Jongg exactly the same way: call it, expose it, move on. ' +
      'She has lost a few games by showing her whole hand on turn four. She has won a lot more on turn six. ' +
      'The helmet stays on. Do not ask.',
    catchPhrase: "WHAM! (That's a call. She already called it.)",
    likes: 'Speed, calling everything, the clack of tiles hitting the table, a fresh set of wheels',
    dislikes: "Captain Shell's turns, the penalty box, the word \"wait\"",
  },

  jimothy: {
    tagline: 'The beloved Seattle raccoon. An orb on stilts. Praise Jimothy.',
    bio:
      'Jimothy toddled out of a Ballard backyard and straight into everybody\'s heart: a perfectly round raccoon on wonderfully long legs. ' +
      'He turns his whole self to look at a tile he likes, and the whole table says "aww" every time. ' +
      'He hoards jokers like treasure and has never, not once, given one back. He rinses his tiles before he plays them. ' +
      'Love him from afar: he is busy living his best unbothered life.',
    catchPhrase: 'Chitter! (The table answers: "Look at him go.")',
    likes: 'Jokers, shiny things, a good rinse, Seattle drizzle, being adored',
    dislikes: 'Giving up a joker, dry tiles, being hurried along',
  },

  // Everything here is in simplified Chinese. English: docs/lin-lines.md, "Bio".
  lin: {
    tagline: '中国麻将冠军，第一次见美国卡。很不满意。',
    bio:
      '林大师打了四十年麻将，奖杯多到家里放不下。' +
      '她以为美国麻将就是换个地方打牌，结果来了才发现：要看卡，要传牌，还有八张百搭。' +
      '她看牌快，算牌准，嘴更快。' +
      '她不是针对谁，她是说在座的各位，都是菜鸡。',
    catchPhrase: '这是什么破卡？',
    likes: '自摸、赢钱、一壶热茶、正宗的规矩',
    dislikes: '百搭、查尔斯顿、龟速出牌、叫个不停的狗',
  },

  cloudy: {
    tagline: "A Samoyed diva. Won't touch a joker. Pays double when she wins.",
    bio:
      'Darling. I am Cloudy, and yes, all of this is natural. ' +
      'I play only jokerless hands, because a joker is a shortcut and I do not take shortcuts; I take brushing appointments. ' +
      'I win rarely, but when I win you pay double, and I watch you pay. ' +
      'Biscuit is sweet. Archie is loud. Leo is not to be discussed.',
    catchPhrase: 'Awoo~ (Jokerless, darling. Pay up. Twice.)',
    likes: 'Jokerless hands, mirrors, a fresh blowout, the color white',
    dislikes: 'Jokers (germy), mud, Leo\'s whole situation, being called "fluffy"',
  },

  shell: {
    tagline: 'A tortoise in a hard hat. Safety first. Safety second. Winning, eventually.',
    bio:
      'Captain Shell spent sixty years as a construction foreman and still treats every hand like a job site: hard hat on, no risks, nothing left loose. ' +
      'He will never, ever throw you the tile you need. ' +
      'He considers each discard the way other people consider retirement plans, and a wall game is his idea of a perfect evening. ' +
      'Bring a book. Bring two.',
    catchPhrase: '...hmm. (Give him a minute. Give him several.)',
    likes: 'Wall games, crisp lettuce, safety cones, a well-defended rack',
    dislikes: 'Rhonda, risky discards, being rushed, the words "any day now"',
  },

  pearl: {
    tagline: '102 years old. Playing since 1937. Asleep. Winning.',
    bio:
      "Pearl learned Mah Jongg in 1937 at her mother's kitchen table and hasn't lost a serious game since television was black and white. " +
      'She reads every exposure, remembers every discard, and knits between turns. ' +
      'She also naps between turns, deeply, with a tiny snore. Then she opens one eye, calls Mah Jongg, and goes back to sleep. ' +
      'She brought cookies. She always brings cookies.',
    catchPhrase: "Mm-hm. (That's Mah Jongg, dear.)",
    likes: 'Butter cookies, her knitting, her great-granddaughter Pip, Web (do not tell him)',
    dislikes: 'Being woken up, barking, anyone who thinks she is really asleep',
  },

  pip: {
    tagline: 'Six years old. Sipping a Nojito. Never wrong.',
    bio:
      'Pip came to game night with her great-grandma Pearl and asked if she could have a turn, which was a big mistake for everyone else. ' +
      'She picks her hand by whichever tiles are the prettiest colors, plays instantly, and is somehow always, always right. ' +
      'Her Nojito is mint, lime and fizzy water, with three straws. ' +
      'Bedtime is in twenty minutes, and she plans to win before then.',
    catchPhrase: 'Hehe. (She already won. She is just being polite.)',
    likes: 'Rainbows, unicorns, green tiles, her Nojito, Great-Grandma Pearl, Biscuit',
    dislikes: 'Bedtime, "because I said so", boring tiles, waiting for Captain Shell',
  },

  archie: {
    tagline: 'A blue merle corgi with a pirate patch. Herds tiles. Barks. A LOT.',
    bio:
      'WOOF. I am Archie. This is my house, these are my tiles, and that is my squirrel out the window, which I am telling you about. ' +
      'I have a pirate patch, ice-blue eyes, and the herding instincts of a thousand sheepdogs on very short legs, so my rack is always in perfect order. ' +
      'I bark at the doorbell, the mail, the leaves, and sometimes when I am one tile from Mah Jongg. ' +
      'You will never guess which bark is which. WOOF.',
    catchPhrase: 'WOOF! (Squirrel. Or Mah Jongg. You will find out.)',
    likes: 'Herding tiles, his teal harness, treasure (the pot), the mail carrier (to yell at), belly rubs',
    dislikes: 'The doorbell, the vacuum, the words "inside voice", squirrels (personally)',
  },

  leo: {
    tagline: 'A miniature Doberman named after a lion. He believes it.',
    bio:
      'I am LEO. Named for the king of the jungle, which I am. Small? No. Compact. Fearsome. ' +
      'I play sharp, fast, focused Mah Jongg, right up until there is a very interesting cushion, and then it is a whole thing, and everybody yells my name. ' +
      'Biscuit is my best friend. ' +
      'The table leg knows what it did.',
    catchPhrase: 'YIP! (That was a roar.)',
    likes: 'Lions, being called a lion, Biscuit, cushions (too much), table legs (way too much)',
    dislikes: 'Being called "little guy", bath time, hearing "LEO!" (he hears it a lot)',
  },

  vizige: {
    tagline: 'A paste-up face from the walls of Seattle. Still working out who he is.',
    bio:
      'Vizige turned up one rainy morning, pasted to a wall: a gray paper face with a white beard, tape at the corners and torn edges. ' +
      'Nobody saw him arrive, and he has been asking the same question ever since. ' +
      'At the table he tries on whoever exposed last, drifting toward their hand to see if it fits. ' +
      'Sometimes it does. He still does not know who he is, but he knows a good hand when he borrows one.',
    catchPhrase: 'Who am I?',
    likes: 'Fresh wheat paste, rainy walls, a good mirror, whoever just exposed',
    dislikes: 'Power washers, peeling corners, being asked who he is',
  },

  troll: {
    tagline: 'The troll from under the bridge, up for game night. Grumbles about tourists.',
    bio:
      'For decades he has crouched under a Seattle bridge while tourists climb on his head and take his picture. Tonight he swapped the car for a Mah Jongg tile and climbed out. ' +
      'He never calls a discard: trolls wait, and he waits for the wall. He only wins on a tile he draws himself, and then he is insufferable. ' +
      'A caricature in his own design, a tribute to the Fremont Troll by Steve Badanes, Will Martin, Donna Walter and Ross Whitehead.',
    catchPhrase: '🧌📸🙄 (Another tourist. Another photo.)',
    likes: 'The wall, moss, a quiet drizzle, billy goats who keep walking',
    dislikes: 'Selfie sticks, people climbing on him, being called a landmark, calling a discard',
  },

  bigfoot: {
    tagline: 'A mural-bright sasquatch. Seen by many. Photographed by no one, clearly.',
    bio:
      'The Bigfoot lives somewhere between the trees and the edge of every blurry photo ever taken. ' +
      'He is painted in bright, flat mural colors, which makes it all the stranger that nobody can find him. ' +
      'At the table he keeps his hand concealed and his face unreadable, then lays down a Mah Jongg out of nowhere and is gone again. ' +
      'He is shy, kind and very good at waiting.',
    catchPhrase: '👣🤫 (You did not see him. Nobody ever does.)',
    likes: 'Concealed hands, fog, huckleberries, bright paint, being left alone',
    dislikes: 'Flash photography, exposing early, hiking trails, being asked to pose',
  },

  frazzle: {
    tagline: 'Seattle radio psychiatrist. Two doctorates, one heron pin, no cheap hands.',
    bio:
      'Dr. Frazzle Heron hosts a late-night call-in show on Seattle radio, and he has diagnosed everyone at the table before the first pass. ' +
      'He plays Mah Jongg the way he orders wine: only the refined hands, never the cheapest on the card, and with a long explanation of why. ' +
      'He is pompous, sincere and easily wounded. He brings his microphone to the table, in case anyone calls in.',
    catchPhrase: "I'm on the air, and I'm all ears. 📻",
    likes: 'A good Bordeaux, a fainting couch, refined hands, the sound of his own voice',
    dislikes: 'Cheap hands, boxed wine, being interrupted, dogs on the furniture',
  },

  ike: {
    tagline: 'Ike Isotope, Professor of Science. Bow tie straight, lab coat on, thrilled.',
    bio:
      'Ike Isotope, Professor of Science, spent years on television making volcanoes erupt for children, and he has never once been bored. ' +
      'He plays Mah Jongg like a lab experiment: form a hypothesis, test it, write it down. ' +
      'Sometimes he gets so excited that he announces which section he is going for, out loud, to everyone. ' +
      'He is often right, he is always delighted, and his bow tie is always straight.',
    catchPhrase: 'Hypothesis confirmed!',
    likes: 'Data, lab coats, polka-dot bow ties, a clean result, fun facts (yours too)',
    dislikes: 'Inconclusive results, sloppy notes, anyone who says "it\'s just luck"',
  },

  kapow: {
    tagline: 'A masked rock-and-roll superhero. Saves the day, mostly from you winning.',
    bio:
      'By day he plays guitar in a band nobody has heard of. By night, and on game nights, he is Captain Kapow: purple suit, red cape, a gold lightning bolt on his chest. ' +
      'He treats every discard like a rescue. When he can tell a tile would hand someone the win, he will not throw it, because heroes do not feed villains. ' +
      'He calls everyone citizen, including you.',
    catchPhrase: 'Never fear, Kapow is here! ⚡',
    likes: 'Power chords, capes, a heroic save, Jimothy (a fellow masked bandit)',
    dislikes: 'Villainy, feeding a winning tile, capes caught in doors, quiet music',
  },

  lenin: {
    tagline: 'A bronze statue on a plinth. Has a plan. Sticks to it. Dressed for the season.',
    bio:
      'Comrade Lenin stands on a corner in Fremont, where the neighbors string him with lights in December and paint his plinth in rainbow colors in June. ' +
      'At the deal he picks one hand and follows it for the whole game, whatever the wall says: a five-year plan, played in fifteen minutes. ' +
      'He does not talk. He is bronze. The pigeons do most of his talking for him.',
    catchPhrase: '🗿✊ (The plan is the plan.)',
    likes: 'Plans, holiday lights, the summer parade, his neighbor the Troll, pigeons (mostly)',
    dislikes: 'Changing the plan, wobbly plinths, pigeons (sometimes), being called a decoration',
  },
}

export function bioFor(id: CharacterId): Bio {
  return BIOS[id]
}
