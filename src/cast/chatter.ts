/**
 * What the twenty-one opponents say in their speech bubbles (docs/cast.md; docs/plan-qol.md Q8 and Q9).
 *
 * Language rules (each character's `speaks` in src/cast/cast.ts):
 * - The humans speak English, each in their own voice: Gary (polite, deadpan), Web (80-something,
 *   mishears everything, cheats), Rhonda (roller-derby trash talk), Pearl (102, sweet, sharp, asleep),
 *   Pip (six, with a Nojito), Ike Isotope (an excitable TV scientist), Dr. Frazzle Heron (pompous;
 *   mixes in 🥗🍳🛋️🍷📻🧠) and Captain Kapow (a rock-and-roll superhero; mixes in 🦇⚡🎸).
 * - Grandmaster Lin, a woman, speaks only Mandarin in simplified characters, with no translation on
 *   screen. Every Lin line, with pinyin and English, is in docs/lin-lines.md; keep the two in step.
 * - The animals and other non-humans speak emoji: Biscuit, Bubbles, Hoot, Jimothy, Cloudy, Shell,
 *   Archie, Leo, the Troll, the Bigfoot and Comrade Lenin. The older eight keep their short sounds
 *   ("Bork!", "hoo", "zzz") in these everyday lines; the newcomers and every line in
 *   src/cast/moments.ts use no letters at all.
 * - Vizige says variations of "Who am I?" plus a few emoji.
 * - Archie's and Leo's dog sounds count as sounds ("WOOF!", "yip!", "grrr"). Leo's distractions
 *   stay cartoonish and family-friendly: the joke is everyone else's awkwardness, no explicit
 *   words or emoji.
 * - Discards are never named aloud, and no line is shared across the cast.
 *
 * Bubbles are small: emoji lines stay around 6 symbols, English around 44 characters, Lin 16.
 *
 * The everyday events live here; reactions to other players and the real-table moments (claims,
 * blind passes, joker swaps, Mah Jongg declarations, paying up, "Cheers!" for the 1 Bam) live in
 * src/cast/moments.ts and merge into CHATTER.
 *
 * Besides the per-event lines, this file holds:
 * - BANTER: two-or-three-bubble exchanges between whoever is seated together (picked by
 *   pickBanter in src/game/chatterPicker.ts), plus the template pieces that let Gary be polite
 *   to anyone, Lin needle anyone, and the whole table adore Jimothy.
 * - DOG_REACTIONS: everyone's reaction to Archie barking and Leo getting distracted, in three
 *   tiers that escalate over a game (picked by dogReaction).
 */

import type { CharacterId } from './cast'
import { MOMENTS, MOMENT_EVENTS, type MomentEvent } from './moments'

export type { CharacterId, MomentEvent }

/** The events in this file. The moments (src/cast/moments.ts) join them in ChatEvent. */
export type EverydayEvent =
  | 'greeting' // game night starts
  | 'charleston' // passing tiles
  | 'call' // they call a discard
  | 'exposed' // they lay down an exposure
  | 'jokerExchange' // they take a joker from someone's exposure
  | 'jokerTaken' // someone took a joker from THEIR exposure
  | 'discardJoker' // someone threw away a joker
  | 'nearWin' // they're one tile away (said rarely)
  | 'win' // they win
  | 'selfPick' // they win by picking the tile themselves
  | 'otherWins' // someone else wins
  | 'youWin' // the human wins
  | 'wallGame' // no one wins
  | 'deadHand' // their own hand goes dead
  | 'calledDead' // they call someone else's hand dead
  | 'webSwap' // Web just swapped a tile (reaction; for Web himself: his smug line)
  | 'idle' // waiting, occasionally
  | 'bark' // Archie only: he barks far too often, and always when he's one tile away (his tell)
  | 'barkReaction' // Gary and Lin only: reacting to Archie's barking
  | 'distracted' // Leo starts a distraction spell (for Leo: his shameless line; for the rest: their reaction)

export type ChatEvent = EverydayEvent | MomentEvent

/** Every chat event, everyday ones first. */
export const CHAT_EVENTS: readonly ChatEvent[] = [
  'greeting',
  'charleston',
  'call',
  'exposed',
  'jokerExchange',
  'jokerTaken',
  'discardJoker',
  'nearWin',
  'win',
  'selfPick',
  'otherWins',
  'youWin',
  'wallGame',
  'deadHand',
  'calledDead',
  'webSwap',
  'idle',
  'bark',
  'barkReaction',
  'distracted',
  ...MOMENT_EVENTS,
]

const EVERYDAY: Record<CharacterId, Partial<Record<EverydayEvent, string[]>>> = {
  // Golden retriever puppy. Chews jokers, changes his mind about his hand every few turns.
  biscuit: {
    greeting: ['Bork! 🐶✨', '🐾🐾 Arf!', 'wag wag 💛', '🎾❓🦴❓'],
    charleston: ['sniff sniff 👃🀄', '🦴➡️ Arf!', '🎾🔄🎾', '🐶❓➡️'],
    call: ['BORK! 🐾', 'Arf! 🦴❗', '🐶💨🀄'],
    exposed: ['🦴🦴🦴 Arf!', '🐾🀄🀄🀄', '🐶✨ wag wag'],
    jokerExchange: ['🃏😋', 'chomp 🃏', '🐶🃏🦷✨'],
    jokerTaken: ['awoo 😢', '🐶💔🃏', '🃏💨🥺'],
    discardJoker: ['🃏🤤', 'nom? 🃏👀', '🃏💦😋'],
    nearWin: ['wag wag wag 🌀', '🐶💓🎾', '🥺🐾✨'],
    win: ['BORK BORK! 🏆', 'Awooo! 🎉', '🐶🥣💧🎉', '🦴🦴🦴🎊'],
    selfPick: ['🐾✨ Arf!', '🎾🎯 BORK!', '🐶🤯🎉'],
    otherWins: ['🐶👏 Arf!', 'wag wag 💛', '🥺🦴'],
    youWin: ['BORK! 🎉🫵', '👅💦🫵', '🐶💛👏'],
    wallGame: ['🐶❓🧱', 'awoo? 🤷', '🐾💤'],
    deadHand: ['🐶😵🃏', '🥺 awoo...', '🦴💀'],
    calledDead: ['BORK! 🚨', '🐾⚠️ Arf Arf!', '👃❌🀄'],
    webSwap: ['👃🤨', 'grrr 🐶👀', '🐾❓👴'],
    idle: ['🐕🌀🌀', '🎾👀', '🦋👀🐾', 'scratch scratch 🐾', '🐶💤', '🃏👀🤤'],
    distracted: ['🐶❓🛋️', 'arf? 🐾👀', '🎾➡️🐕 arf!'],
  },

  // Horned goldfish in a bowl on wheels. Forgets her hand, passes at random.
  bubbles: {
    greeting: ['🫧 blub!', '🐠👋🫧', 'bloop? 💭', '🛞🐠🛞'],
    charleston: ['🎲🐠🫧', '❓➡️❓', 'blub 🔀', '🫧🀄🫧'],
    call: ['BLUB! 🫧', '🐠❗❗', 'glub! 🀄'],
    exposed: ['🀄🀄🀄🫧', '🐠✨ bloop', '...❓🀄'],
    jokerExchange: ['🃏🫧 blub!', '✨🃏🐠', '🐠🤲🃏'],
    jokerTaken: ['🃏❓🐠', '💭... 🫧', 'blub? 🤔'],
    discardJoker: ['🫧😮🫧', '🃏🌊', 'glub 😲'],
    nearWin: ['🐠💭❓', '🫧...🫧...', 'blub 🤔🀄'],
    win: ['🐠🎉🫧', 'BLUB BLUB! 🏆', '🍸🐠🫧', '❓...🎉!'],
    selfPick: ['🫧✨🐠✨', 'bloop!! 🎯', '😮🀄🎉'],
    otherWins: ['🫧👏', '🐠❓🎉', 'blub 🌀'],
    youWin: ['🫧🫵🎉', 'glub glub 👏', '🐠💛🫧'],
    wallGame: ['🫧🧱🫧', '🐠🌀', 'blub... 💭'],
    deadHand: ['🐠💀🫧', '💭❓❓❓', 'blub... 😶'],
    calledDead: ['🐠🚨🫧', '❗bloop❗', '🫧❌🀄'],
    webSwap: ['🐠👀❓', '🫧🤨🫧', '💭...🫧'],
    idle: ['🫧🫧🫧', '🐠🌀🛞', 'blub', '💭🐟💭', '🐠👋 bloop?', '🐠...❓'],
    distracted: ['🐠👀🫧', '🫧😶🫧', 'blub...? 🙈'],
  },

  // Owl in tweed. By the book, slow, always chasing a dazzling high-value hand.
  hoot: {
    greeting: ['hoo-hoo 🎓', '🦉☕📖', '📚🧐 ahem', '🦉🧥 hoo.'],
    charleston: ['🧐📜➡️', 'hmm 🔍🀄', '📚⚖️📚', '🦉🤔⏳'],
    call: ['HOO! ☝️', '☝️📜✔️', '🦉✒️❗'],
    exposed: ['📜✨🦉', '☝️🀄🀄🀄', 'hoo 📐'],
    jokerExchange: ['🔍🃏✔️', '☝️🃏📜', '🦉🧐🃏'],
    jokerTaken: ['🦉😤📜', 'hoo?! 📚💥', '🧐❌🃏'],
    discardJoker: ['🦉😱📚', 'hoo!? 🃏🗑️', '🧐🤦📖'],
    nearWin: ['🦉💎⏳', 'hoo... 🕯️', '📜💎🤞'],
    win: ['HOO HOO! 💎', '🦉🎓🏆', '📚✨🍸', '☝️💎🎉'],
    selfPick: ['🦉🌙✨', 'hoo! 🔍🎯', '📜✔️💎'],
    otherWins: ['🦉👏📚', 'hmm 📝', '🧐👏'],
    youWin: ['🦉🎓🫵', 'hoo! 👏👏', '📜⭐🫵'],
    wallGame: ['🦉📚⏳', 'hoo... 🧱', '📉🧐'],
    deadHand: ['🦉📚💥', 'hoo... 😔', '📜❌🦉'],
    calledDead: ['☝️📜❌', '🦉🔍⚠️', 'ahem 📖❌'],
    webSwap: ['🦉🔍👴', '🧐📝❓', 'hoo...? 🤨'],
    idle: ['🦉📖', 'hoo', '☕🧐', '🦉💤📚', '🕯️📜🔍', '🧮💎🦉'],
    distracted: ['🦉😳📚', 'ahem. 🧐', '📖⬆️🦉 hoo...'],
  },

  // Webster, in his 80s. Big glasses, a hearing aid that comes and goes, mishears everything, and he cheats.
  web: {
    greeting: ['Evening! Eh? I said EVENING.', "Who's dealing? Speak up.", 'Hello, hello. Nice hats.', 'Did somebody say pie?'],
    charleston: ['Pass what? Oh. These.', 'Left? I thought you said lunch.', 'Here. Nothing funny about these.', 'Across, eh? Across.'],
    call: ['Eh! I heard that one!', 'Mine. Hand it over.', 'Wait, wait! That one.'],
    exposed: ['Look at that. Legal, too.', 'Heh. Feast your eyes.', 'Three of a kind. Honest ones.'],
    jokerExchange: ['Swap you. Heh heh.', "I'll take that joker, sonny.", 'Finders keepers, as we said in 1952.'],
    jokerTaken: ['Hey! I was using that!', 'Eh? Where did my joker go?', 'Thief! ...Takes one to know one.'],
    discardJoker: ["Throwing jokers? Don't mind if I do.", 'Eh? Was that a joker?', 'Wasteful. In my day we kept those.'],
    nearWin: ['Heh. Nothing to see here.', "Don't look at my rack.", 'Getting warm. Eh, warmer.'],
    win: ['Mah Jongg! Heh heh heh.', "That's the game. Fair and square. Mostly.", 'Mah Jongg! Somebody tell Pearl.', 'Read it and weep, kiddos.'],
    selfPick: ['Picked it myself. Honest!', 'Straight off the wall. Heh.', 'Look, no hands! Well. Some hands.'],
    otherWins: ['Eh? Who won?', 'Speak up! Who?', 'Hmph. Lucky.'],
    youWin: ['Eh? You won? Good for you!', "Well, I'll be. Nicely done.", 'Did you cheat? Heh. Kidding.'],
    wallGame: ['Nobody? Eh. Happens.', 'Wall game. Wake me for the next.', 'Back in my day, someone always won.'],
    deadHand: ['Dead? Speak up! Dead?!', 'Aw, nuts.', "My hand's dead? Whose idea was that?"],
    calledDead: ["Your hand's dead, sonny.", 'That hand? Dead as a doornail.', "Can't win that. Even I can see it."],
    webSwap: ['Nothing happened. Carry on.', "Whistling? That's my hearing aid.", 'Heh. What swap?', 'My hands were in my lap.', 'Eeee... sorry, my hearing aid.'],
    idle: ['Eh?', 'Is it my turn? Speak up.', 'These glasses are new.', 'Nobody look at my sleeves.', 'Anyone got a butterscotch?', 'Turn it up, turn it up.'],
    distracted: ['Eh? What is that dog doing?', 'Heh. Somebody get a hose.', "I didn't see nothing."],
  },

  // A perfectly normal man in a polo shirt. Polite to a fault, and the only one who's normal.
  gary: {
    greeting: [
      'Evening, everyone. Glad we could do this.',
      'Hi. I brought pretzels.',
      'Hello. Good to see you all.',
      'Evening. Did everyone find parking?',
    ],
    charleston: [
      'Three to the right. Here you go.',
      'Passing these along. No rush.',
      'Hope these help somebody.',
      'Across. Thank you.',
    ],
    call: [
      "I'll take that tile, thank you.",
      'Oh, I can use that. Thanks.',
      'Call, please. Sorry about that.',
      'That one, if nobody minds.',
    ],
    exposed: [
      'Laying these down. Nothing fancy.',
      'Three of a kind. Pretty standard.',
      'There we go. Nice and tidy.',
    ],
    jokerExchange: [
      "I'll swap for that joker, if that's okay.",
      "Here's a real one for you. Fair trade.",
      'Joker exchange. All above board.',
    ],
    jokerTaken: ["Oh. Well, that's within the rules.", 'Fair enough. Good move.', 'Ah. I was using that.'],
    discardJoker: [
      'Oh, are we throwing jokers now?',
      'Huh. Bold.',
      "I don't think that's the strategy, but okay.",
      'That seems like a waste. Not my business.',
    ],
    nearWin: ["I'm getting close, just so everyone knows.", 'Could be my night.', "Don't want to jinx it, but..."],
    win: [
      'Mah Jongg. Good game, everyone. Genuinely.',
      "Oh, that's Mah Jongg. Sorry.",
      'Mah Jongg. Thanks for having me.',
      "Mah Jongg. Next round's on me.",
    ],
    selfPick: ['Picked it myself. Neat.', 'Self-picked. Lucky one.', 'Mah Jongg, right off the wall. Huh.'],
    otherWins: ['Well played.', 'Nicely done. Good game.', 'Congratulations. Really.', 'Good for you. I mean that.'],
    youWin: ['Nice one. You earned that.', 'Well done. Really well done.', 'Hey, good for you!'],
    wallGame: [
      'Nobody? Okay. Next game.',
      'Wall game. It happens.',
      'Long way to go for nothing.',
      'No winner. Shall I push the tiles in?',
    ],
    deadHand: [
      "Ah. My hand's dead. I'll just sit here.",
      "Oops. That one's on me.",
      "Dead hand. I'll keep the snacks coming.",
    ],
    calledDead: [
      'Sorry, I think your hand is dead.',
      "Hate to say it, but that hand can't win.",
      "I don't think that hand works anymore. Sorry.",
    ],
    webSwap: [
      'Did your hearing aid just whistle, Web?',
      'Huh. My tiles look different.',
      'I could have sworn I had a five.',
      'Web, everything okay over there?',
    ],
    idle: [
      'Is it my turn? No? Okay.',
      'Anyone need a refill?',
      'These are nice tiles.',
      "Everyone's very... expressive tonight.",
      'These mojitos are really good.',
    ],
    distracted: [
      "Oh no. He's doing the thing again.",
      'Leo. We talked about this.',
      "I'm just going to look at my tiles.",
      "That was my cushion. It's fine. Keep it.",
      'Leo! Not the table!',
    ],
    barkReaction: [
      'Archie. Inside voice.',
      'Yes, Archie. We all heard you.',
      'Barking again. Is he close, or was it a squirrel?',
      "There's no one at the door, buddy.",
    ],
  },

  // Roller-derby jammer. Calls everything, exposes early, plays fast, talks trash.
  rhonda: {
    greeting: ["Let's roll!", 'Helmets on, losers!', "Who's ready to get lapped?", 'Lead jammer, coming through!'],
    charleston: ['Pass it, pass it, pass it!', 'Faster! This is a jam!', 'Take these and keep up.', 'Zoom! Done. Your turn.'],
    call: ['WHAM! Mine!', 'Pause! Too slow, suckers!', 'Hit! That tile is mine!', 'Grabbed it! Keep up!'],
    exposed: ['Boom! Lead jammer!', 'Tiles up! Eat my wheels!', 'There. Try to block that.'],
    jokerExchange: ['Zip! Joker is mine!', 'Juked you! Thanks!', 'Snatched it at full speed!'],
    jokerTaken: ['Hey! Penalty! That was mine!', 'Oh, it is ON now.', 'Cheap shot!'],
    discardJoker: ['Whoa! Free joker on the track!', 'Did you just dump a joker? Wild.', 'Woo! Joker on the floor!'],
    nearWin: ['Final lap, baby!', 'I can smell the finish line.', "One more and I'm gone!"],
    win: ['MAH JONGG! Victory lap!', 'Lead jammer wins again!', 'WOOO! Eat my wheels!', "That's game! Somebody time that!"],
    selfPick: ['Picked it at full speed!', 'Self-picked! No assist needed!', 'Off the wall like a whip!'],
    otherWins: ['Ugh! I was right there!', 'Fine. Rematch. Now.', 'Lucky break. Next jam is mine.', 'Respect. Barely.'],
    youWin: ['Okay, you lapped me. Respect.', "Nice jam! Don't get used to it.", 'Fine! Run it back!'],
    wallGame: ['Nobody?! Boring!', 'A whole jam for nothing!', 'Wall game? Snooze fest.'],
    deadHand: ['Ouch! Took a hard fall.', 'Dead hand? I blame the skates.', 'Off to the penalty box.'],
    calledDead: ["Your hand's dead. Off the track!", 'Penalty! That hand is done.', "That's a dead hand. Sit down."],
    webSwap: ['Web! I saw that!', 'Did your tiles just move?', 'Ref! Web is cheating!'],
    idle: ['Come on, come on!', 'Is it my turn yet?!', "I've done six laps.", 'Tap tap tap. Faster!', 'Somebody play already!', 'My wheels are getting cold!'],
    distracted: ['Leo! Penalty box! Now!', 'Oi! Get off the table!', 'Five minutes in the box, buddy!'],
  },

  // The Seattle raccoon. Hoards jokers and never gives them up; washes his tiles.
  jimothy: {
    greeting: ['🦝👋✨', 'chitter! 🌧️', '🦝🌲🌧️', '🙏🦝✨'],
    charleston: ['🃏🔒🦝', '🦝🤲❓', 'chrrr 🔄', '🦝🙅🃏'],
    call: ['🦝❗🀄', 'CHITTER! 🖐️', '🦝🔄🀄'],
    exposed: ['🦝🀄🀄🀄', 'chrr ✨', '🦝🃏🃏🃏'],
    jokerExchange: ['🦝🤏🃏✨', '🃏💎🦝', 'chitter 🃏🃏', '🦝😍🃏'],
    jokerTaken: ['HISS 🃏', '🦝😾🃏', '🃏😭🦝'],
    discardJoker: ['🦝😱🃏', '🦝💨🃏', '🃏🗑️👀🦝'],
    nearWin: ['🦝✨✨', 'chrrr 🃏🃏', '🦝👀🀄'],
    win: ['🦝🏆🃏🃏', '🙏🦝✨', 'CHITTER! 🎉', '🦝🍸🃏'],
    selfPick: ['🦝🤲✨', '🗑️➡️🏆', 'chrr chrr 🎯'],
    otherWins: ['🦝😾', '🦝🃏🔒', 'chitter... 🌧️'],
    youWin: ['🦝👏✨', '🦝👀🫵', '🦝🫵🃏❓'],
    wallGame: ['🦝🗑️🧱', '🦝🃏🃏🃏🃏', 'chrr 🌧️'],
    deadHand: ['🦝💀🃏', '🦝😿', '🃏🃏🃏... 💔'],
    calledDead: ['🦝🚨', '🦝☝️❌', 'HISS ❌'],
    webSwap: ['🦝👀👴', '🦝🔄🤨', '🃏❓🦝😾'],
    idle: ['🦝🧼🃏✨', '🦝🃏🃏🃏', '🦝🗑️👀', 'chitter', '🦝💤🃏'],
    distracted: ['🦝😳', '🦝🙈', '🦝👀🃏🤏'],
  },

  // Grandmaster Lin: a Chinese mahjong champion meeting the American card for the first time. She speaks
  // only Mandarin and is never translated in the game. Translations: docs/lin-lines.md.
  lin: {
    greeting: ['来吧，谁先送钱？', '就你们几个？行吧。', '这是什么破卡？', '八张百搭？认真的吗？', '今晚谁都别想赢我。'],
    charleston: [
      '查尔斯顿？这是跳舞还是打牌？',
      '传来传去，烦不烦？',
      '拿去，全是垃圾。',
      '别给我塞烂牌。',
      '换牌？哪来的规矩？',
    ],
    call: ['碰！', '杠！', '这张我要了。', '谢啦，送得好。', '等的就是这张。'],
    exposed: ['看清楚了。', '怕了吧？', '亮出来给你们开开眼。', '这叫实力。'],
    jokerExchange: ['百搭，拿来吧你！', '这百搭，不拿白不拿。', '你的百搭，归我了。', '换一张，谢谢啊。'],
    jokerTaken: ['靠，谁动我百搭？', '拿走吧，我不稀罕。', '好啊，你给我等着。', '妈的，这什么破规矩？'],
    discardJoker: ['百搭都扔？疯了吧？', '败家子！', '好好的百搭，就这么扔了？', '这把稳了。'],
    nearWin: ['听牌了，小心点。', '就差一张。', '谁敢给我放炮？', '快了，快了。'],
    win: ['胡了！给钱！', '就这？太简单了。', '学着点吧。', '冠军就是冠军。', '破卡也难不倒我。'],
    selfPick: ['自摸！', '自摸！一个都跑不了。', '不靠你们，我自己来。', '这手气，没办法。'],
    otherWins: ['运气而已。', '靠，这也能胡？', '狗屎运。', '下一把，等着瞧。', '这卡有问题。'],
    youWin: ['你？你胡了？', '新手运气好而已。', '行，算你厉害。', '别得意，下把收拾你。'],
    wallGame: ['流局？浪费时间。', '一群菜鸡。', '没人胡？丢人。', '都在防守，没意思。'],
    deadHand: ['靠！', '这破卡害我！', '不算，重来！', '妈的，看错了。', '谁设计的这破卡？'],
    calledDead: ['你这手牌死了。', '别做了，没戏了。', '死牌，坐着看吧。', '这牌还做？醒醒吧。'],
    webSwap: ['嗯？我的牌呢？', '老头，手往哪儿伸？', '什么声音？', '有人出老千。', '我刚才明明有张五条。'],
    idle: [
      '快点，磨蹭什么？',
      '这卡谁看得懂？',
      '按我的规矩，早胡了。',
      '打麻将还要看卡？',
      '一群业余的。',
      '出牌啊！等什么呢？',
    ],
    distracted: ['又来了？', '下来！那是靠垫！', '谁家的狗？管一管！', '没眼看。'],
    barkReaction: ['吵死了！', '叫什么叫？', '要叫出去叫！'],
  },

  // Samoyed diva. Jokerless purist: won't touch a joker, and jokerless pays double.
  cloudy: {
    greeting: ['☁️👑💅', 'awoo~ ✨', '🐕☁️😌', '💅✨ hmph'],
    charleston: ['💅🀄➡️', 'hmph ➡️', '☁️✨🔄', '🙄🀄➡️'],
    call: ['💅🀄 hmph', '☁️👑🖐️', 'awoo! ✨'],
    exposed: ['✨🀄🀄🀄✨', '🀄🀄🀄🚫🃏', '💅💎'],
    jokerExchange: ['🧤🃏🙄', '💅🃏😖', '🤢🃏'],
    jokerTaken: ['👋🃏😌', '💅🙄', '☁️😌✨'],
    discardJoker: ['👏👏🃏🗑️', 'awoo~ 😇', '😌✨'],
    nearWin: ['☁️✨😌', '💅💎⏳', '👑🤫'],
    win: ['👑☁️💎', '✨💅🍸✨', 'AWOO~ 👑', '🚫🃏 = 💰💰'],
    selfPick: ['👑✨🎯', '☁️💎💅', 'awoo! 🌟'],
    otherWins: ['🙄🃏', '💅 hmph', '😒☁️', '🃏🤢'],
    youWin: ['💅👏... 🫵', '😤☁️', '🃏❓🙄'],
    wallGame: ['☁️😌', '💅🧱🙄', 'hmph ☁️'],
    deadHand: ['☁️⛈️😱', '💅💔', 'AWOO 😭'],
    calledDead: ['💅☝️❌', '👑🚫🫵', 'hmph ❌'],
    webSwap: ['💅🤨👴', '☁️👀🦻', '🙄 hmph'],
    idle: ['💅✨', '☁️☁️☁️', '🪞🐕', '😌🎀', 'awoo~', '🍸🍋💅'],
    distracted: ['💅😒🙈', 'hmph 🙄', '☁️😱'],
  },

  // Tortoise in a hard hat. Slow, never feeds you a tile, happy to drag it to a wall game.
  shell: {
    greeting: ['🐢⛑️👋', '...hmm. 🐢', '🚧🐢🚧', '🐢⏳'],
    charleston: ['🐢...➡️', '🔒🀄🔒', '⏳⏳➡️', '🛡️🐢'],
    call: ['🐢...🖐️', 'hmm. 🀄', '🐢⛑️❗'],
    exposed: ['🧱🧱🧱🐢', '🐢🀄🀄🀄', '...🛡️'],
    jokerExchange: ['🐢🔧🃏', '⏳🃏🐢', '🐢🦺🃏'],
    jokerTaken: ['🐢🫣', '...😐', '🐢🔒'],
    discardJoker: ['🐢😳', '...🃏?!', '🐢🫥'],
    nearWin: ['🐢⏳⏳', '...🛡️🤞', '🐢😐🀄'],
    win: ['...🐢🏆', '⛑️🎉🐢', '🐢🍸⏳', '🐢🎊...'],
    selfPick: ['🐢🎯', '⏳⏳⏳🏆', '🐢⛑️✨'],
    otherWins: ['🐢😑', '...🫡', '🐢🛡️💔'],
    youWin: ['🐢🫡🫵', '⛑️👏', '...🐢😮'],
    wallGame: ['🐢🧱😌', '🚧✅🐢', '🐢🧱🧱🧱🎉', '⛑️👍'],
    deadHand: ['🐢🙃', '...🙃', '🐢💀'],
    calledDead: ['🐢☝️🚧', '🚧❌🚧', '⛑️🛑'],
    webSwap: ['🐢🤨👴', '🔒🀄🐢', '...🐢👀'],
    idle: ['🐢⏳', '...', '🐢💤', '🚧🐢🚧', '🐢🥬'],
    distracted: ['🐢🙈', '🐢🔒', '...😐🐢'],
  },

  // Great-Grandma Pearl, 102, playing since 1937. Naps between turns, wakes up to win.
  pearl: {
    greeting: ['Evening, dears. I brought cookies.', "Hello, everyone. Let's begin.", 'Same game since 1937. Sit, sit.', 'Wake me when we start.'],
    charleston: ['Right, across, left. Like a waltz.', 'There you are, dear.', "These won't help you. Sorry.", 'Mm-hm. Pass them along.'],
    call: ['Mm. I believe that one is mine.', 'I will take that, dear.', 'Hm? Oh, yes. Mine.'],
    exposed: ['There. Like my mother taught me.', 'Mm-hm. Neat as a pin.', 'Lovely. Just lovely.'],
    jokerExchange: ["I'll have that joker, thank you.", 'Mine now, sweetheart.', 'That joker was in my way.'],
    jokerTaken: ['Well. Somebody has nerve.', 'Hm. I saw that coming.', 'Bold. Very bold.'],
    discardJoker: ['Tsk. Throwing jokers, now?', 'In my day we treasured those.', 'Goodness. Wasteful.'],
    nearWin: ['Zzz...', 'Mm... just resting my eyes.', 'Snrrk. Mm.'],
    win: ['Mah Jongg, dear. Back to sleep.', 'Since 1937, sweetheart.', 'Mm-hm. That is Mah Jongg.', 'Wake me for the next one.'],
    selfPick: ['Oh! Picked it myself.', 'Hm? Oh, look. Mah Jongg.', 'Woke up just in time.'],
    otherWins: ['Well played, dear.', 'Lovely hand. Cookie?', 'Mm-hm. Good for you.', 'I let you have that one.'],
    youWin: ['Good for you, sweetheart!', 'Oh, well done, dear.', 'You remind me of me in 1937.'],
    wallGame: ['Nobody? Zzz...', 'Wall game. Time for tea.', 'Happens. Shuffle up, dears.'],
    deadHand: ['Hm? Dead? Oh, fiddlesticks.', 'My eyes must be going.', 'Goodness. That never happens.'],
    calledDead: ["That hand's dead, dear. Sorry.", "Can't make that, sweetheart.", 'Tsk. That one is dead.'],
    webSwap: ['Webster. Hands on the table.', 'I saw that, Webster.', "Don't you wink at me, Webster."],
    idle: ['Zzz... zzz...', 'Mm-hm.', 'More tea, anyone?', 'Back in 1937...', 'Has anyone seen my knitting?', 'These cookies are butter, dear.'],
    distracted: ['Leo! Not in front of company!', 'Tsk. Somebody get a newspaper.', 'Goodness gracious, that dog.'],
  },

  // Little Pip, 6, sipping a Nojito. Picks hands by the prettiest colors and is always right.
  pip: {
    greeting: ['Hi! I have a Nojito!', 'Hiii! Can I go first?', 'Hi! I picked my seat!', 'Is this the big kid table?'],
    charleston: ['Wheee! Passing!', 'These ones are ugly. Bye!', 'Here! I kept the pretty ones.', 'Left! No, right! Hehe.'],
    call: ['Mine mine mine!', 'I want that one!', 'Ooh, pretty! Mine!', 'Gimme gimme!'],
    exposed: ['Look! Matching ones!', "Ta-da! They're twins!", 'Triplets! Hehe!'],
    jokerExchange: ['Can I have the joker? Thanks!', 'Swapsies!', 'I traded! I win at trading!'],
    jokerTaken: ['Hey! That was mine!', "That's not fair!", 'Give it baaack!'],
    discardJoker: ['You threw away a joker?!', 'Uh oh. That was a joker.', 'Can I have it? Please?'],
    nearWin: ['I have a secret!', "I'm not telling!", 'Hehe. Hehe hehe.'],
    win: ['I won! I won!', 'Yay! Again!', 'Mah Jongg! Is that how you say it?', 'Told you! Pretty ones win!'],
    selfPick: ['I found it myself!', 'Lucky me! Hehe!', 'Look what I picked!'],
    otherWins: ['Aww. Good job.', 'No fair! ...Okay, good job.', 'Next time it is me.'],
    youWin: ['You won! High five!', 'Yay! You did it!', 'Good job! Can I go next?'],
    wallGame: ['Nobody won? Silly.', 'Again! Again!', 'Is it bedtime yet? No!'],
    deadHand: ['Waaah! My tiles are broken!', "That's not fair! I'm six!", 'Oops. Can I start over?'],
    calledDead: ["Yours can't win! Hehe.", "Uh oh. Your tiles don't match.", "That one's broken!"],
    webSwap: ['Mister Web! I saw that!', "Web's being sneaky!", "I won't tell. For a candy."],
    idle: ['Slurp.', 'Is it my turn?', 'I like the green ones.', 'My Nojito has three straws.', 'Are we done yet?', 'Can I have a cookie?'],
    distracted: ['What is Leo doing?', 'Why is the doggy hugging the chair?', 'Leo is dancing! Hehe!'],
  },

  // Josh's own dog: a blue merle corgi with a pirate patch and ice-blue eyes. Herds tiles well.
  // Barks far too often, and always when he's one tile from Mah Jongg (his tell).
  archie: {
    greeting: ['WOOF! 🏴‍☠️👋', 'BORK BORK! 💙', 'arf arf! 🐑🀄', '🏴‍☠️🐕 ARRRF!', 'WOOF WOOF WOOF 🔊'],
    charleston: ['🐑➡️ arf!', 'BORK! 🔄🔄', '🐕👀🀄➡️', 'arf arf 🧭➡️'],
    call: ['WOOF! 🀄❗', 'BORK! 🖐️🐾', '🏴‍☠️🦴 ARF!', '🐕💨🀄 WOOF!'],
    exposed: ['🐑🐑🐑 arf!', '🀄🀄🀄 BORK!', '🏴‍☠️💰 WOOF!', '🐕✨🀄🀄🀄'],
    jokerExchange: ['🃏🏴‍☠️ ARRF!', 'arf! 🃏🐾', '🐕🤲🃏💙', '💰🃏 BORK!'],
    jokerTaken: ['WOOF?! 🃏💨', 'grrr 🐕😠🃏', 'BORK BORK BORK! 🚨', '🃏🥺 awoo'],
    discardJoker: ['🃏🗑️ BORK?!', '🐕😲🃏', 'WOOF! 🃏👀', 'arf?! 🃏🌊'],
    nearWin: ['WOOF WOOF WOOF!', 'BORK! BORK! BORK!', '🐕📣 ARF ARF ARF!', '🔊🔊🔊 WOOF!', '🗺️❌ BORK BORK!'],
    win: ['🏴‍☠️💰 ARRRF!', 'WOOF WOOF! 🎉', '🐕👑🦴', '🐑🐑🐑🏆 BORK!', '🍖🎉🐕'],
    selfPick: ['🐾🎯 BORK!', '🏴‍☠️🗺️💰', '🐕✨ WOOF!'],
    otherWins: ['grrr 🐕😤', 'arf... 👏', '🏴‍☠️😑', '🥺🦴🏴‍☠️'],
    youWin: ['WOOF! 🎉🫵', '🐕💙🫵', '🐾👏 arf arf!'],
    wallGame: ['🐕❓🧱', 'arf? 🤷', '🐑🐑🧱 BORK?'],
    deadHand: ['🐕😵🃏', 'awoo... 💔', '🏴‍☠️💀'],
    calledDead: ['BORK! 🚨🫵', 'WOOF WOOF! ❌', '🐕☝️❌🀄'],
    webSwap: ['🐑🐑❓ BORK!', 'grrr 🦻👀', '🐕🔍👴', 'WOOF! 👴🤏'],
    idle: ['🐕🌀🐑', 'WOOF!', '🐑👀🐑', '🏴‍☠️🦴', '💙👀🀄', '🐕💤... WOOF!'],
    bark: [
      'WOOF!',
      'BORK!',
      'arf arf!',
      'WOOF WOOF! 🔊',
      'BORK BORK BORK!',
      '🐕📣 ARF!',
      'ARRRF! 🏴‍☠️',
      'woof? 🦋',
      'BORK! 🍃',
      'arf arf arf 🐿️',
      '🚪🔔 WOOF WOOF!',
      '📬 BORK!',
      'ruff! 🐑',
      '🔊🔊🔊',
    ],
    distracted: ['🐕😳 arf?', 'BORK! 🚫🛋️', '🐕➡️🐕 BORK!', '🙈🏴‍☠️'],
  },

  // Miniature Doberman named after a lion, with the ego to match. Comically intense, tiny-dog energy. Every so often he
  // gets "distracted" with a cushion or a table leg, and has no shame about it whatsoever.
  leo: {
    greeting: ['yip! 😤💪', 'grrr 👋', '🐕🪖 YIP!', '🐕⚡ yip yip!'],
    charleston: ['😤➡️ yip!', 'grrr 🔄', '🐕🎯➡️', '🫡🀄➡️'],
    call: ['YIP! 🀄❗', 'grrr! 🖐️', '😤🎯🀄', 'yip yip! 💥'],
    exposed: ['💪🀄🀄🀄', 'YIP! 🔥', '😤🀄🀄🀄😤'],
    jokerExchange: ['🃏😤 yip!', 'grrr 🃏🤲', '🐕⚡🃏'],
    jokerTaken: ['GRRRR 🃏', '😡🃏 yip yip yip!', '🐕💢🃏'],
    discardJoker: ['😲🃏 yip?!', '🐕👀🃏', 'grrr? 🃏'],
    nearWin: ['😤😤😤', 'grrr... 🎯', '🐕🔥⏳'],
    win: ['YIP YIP! 🏆', '💪😤🏆', '🐕🪖🎉', 'grrr-YIP! 🎊'],
    selfPick: ['🎯😤 YIP!', '🐕⚡🏆', 'yip! 💥🎯'],
    otherWins: ['grrr 😤', '🐕💢', 'yip... 😑'],
    youWin: ['😤👏🫵', 'yip! 🫵', 'grrr... 🫡'],
    wallGame: ['🐕😤🧱', 'grrr 🧱', '🤷 yip'],
    deadHand: ['😵 yip...', '🐕💀', 'grrr 😩'],
    calledDead: ['YIP! 🚨🫵', '😤☝️❌', 'grrr ❌🀄'],
    webSwap: ['grrr 👴👀', '🐕🔍🦻', 'YIP! 🚨👴'],
    idle: ['😤', 'yip!', 'grrr...', '🐕👀🛋️', '💪🐕', '🦴😤'],
    distracted: ['🛋️🐕🔁🔁', '🧸😤 yip!', '🪑🐕🔁 grrr', '😇🛋️🔁', '🔁🔁🔁 😎', '🫡🪑', '🤷🛋️🔁', '🐕🧸🎶'],
  },

  // Vizige: a paste-up face off Seattle's walls. Says variations of "Who am I?" plus a few emoji.
  vizige: {
    greeting: ['Who am I? 👋', 'Who are you all? 📄', 'Who are we tonight? 🌧️'],
    charleston: ['Who am I now? 🔄', 'Who are you? ➡️', 'Who was I? ⬅️'],
    call: ['Who am I? Me! 🀄', 'Is it me? 🀄', 'Me! It is me! 🖐️'],
    exposed: ['This is me? 🀄🀄🀄', 'Who am I? This! 📄', 'Is this who I am? 🀄'],
    jokerExchange: ['Who am I? A joker? 🃏', 'Am I the joker now? 🃏', 'I am... a joker? 🃏'],
    jokerTaken: ['Who was I? 🃏💨', 'Who am I without it? 🃏', 'Was that me? 🃏'],
    discardJoker: ['Who are you? 🃏❓', 'Is that you? 🃏', 'Who is that? 🃏🗑️'],
    nearWin: ['Who am I? Not yet... 🤫', 'Am I it? 🤫', 'Who am I really? 🤫'],
    win: ['WHO AM I? 🎉', 'I am me! 🏆', 'Is it me? It is me! 🎉', 'Who am I now? 🏆'],
    selfPick: ['Who am I? All me! 🎯', 'It was me! ✨'],
    otherWins: ['Who are you? 👏', 'You are you. Who am I? 😔', 'Was that you? 👏'],
    youWin: ['Who are you?! 🫵', 'You! Who are you? 👏', 'Are you me? 🫵'],
    wallGame: ['Who are we? 🧱', 'Who am I? A wall? 🧱', 'Is this us? 🧱'],
    deadHand: ['Who was I? 💀', 'Am I not me? 💀', 'Who am I? Not this. 💀'],
    calledDead: ['Who are you now? ❌', 'Is that you? ❌🀄', 'Who were you? ❌'],
    webSwap: ['Who am I? Who are you? 👴', 'Is this me? 🔄', 'Who was that? 🤨'],
    idle: ['Who am I?', 'Who am I? 🤔', 'Who... am I?', 'Who am I, really? 🌧️', 'Who am I? 📄🩹', 'am i? 🧱'],
    distracted: ['Who is that? 🐕🛋️', 'Who is he? 🙈', 'Is this who you are? 🛋️'],
  },

  // The troll from under the bridge, out for game night. Grumbles about tourists. Emoji only.
  troll: {
    greeting: ['🧌👋🌉', '🧌📸🙄', '🧌🪨🌧️', '🧌🍄👋'],
    charleston: ['🧌➡️🪨', '🧌😒🔄', '🧌🌉➡️'],
    // He never calls a discard: he waits under his bridge for the wall.
    call: [],
    exposed: ['🧌🪨🪨🪨', '🧌🀄🀄🀄🌉', '🧌😤🀄🀄🀄'],
    jokerExchange: ['🧌🃏🪨', '🧌🤏🃏🌉', '🧌😏🃏'],
    jokerTaken: ['🧌😡🃏', '🧌🌉🃏💨', '🧌💢🪨'],
    discardJoker: ['🧌😳🃏', '🧌🃏🌊', '🧌🤨🃏🗑️'],
    nearWin: ['🧌🤫🪨', '🧌⏳🌉', '🧌👀🍄'],
    win: ['🧌🏆🌉', '🧌🎉🪨🪨', '🧌📸🏆', '🧌👑🌉'],
    selfPick: ['🧌🧱🎯', '🧌🌉✨🏆', '🧌🪨⬆️🏆'],
    otherWins: ['🧌😒👏', '🧌🌧️😑', '🧌🙄🏆'],
    youWin: ['🧌😮🫵', '🧌📸🫵🏆', '🧌🫡🫵'],
    wallGame: ['🧌🧱😌', '🧌🌉🤷', '🧌💤🧱'],
    deadHand: ['🧌💀🪨', '🧌😩🌉'],
    calledDead: ['🧌☝️❌🀄', '🧌🚫🌉🫵'],
    webSwap: ['🧌👀👴', '🧌🤨🔄', '🧌📸👴🤏'],
    idle: ['🧌💤', '🧌📸📸📸🙄', '🧌🐐👀', '🧌🍄🌧️', '🧌🧗🙄', '🧌🌉🚦'],
    distracted: ['🧌😳🐕', '🧌🙈🪨', '🧌🌉🙄🐕'],
  },

  // An original sasquatch in bright mural colors. Elusive: keeps his hand concealed, rarely seen. Emoji only.
  bigfoot: {
    greeting: ['👣👋🌲', '👣🫥👋', '👣🌫️🌈'],
    charleston: ['👣🌲➡️', '👣🤫🔄', '👣🌫️➡️'],
    call: ['👣🖐️🀄', '👣🌲❗', '👣🫥🀄💨'],
    exposed: ['👣🀄🀄🀄🌲', '👣🫣🀄🀄🀄', '👣🎨🀄'],
    jokerExchange: ['👣🤲🃏', '👣🌲🃏✨', '👣🤫🃏'],
    jokerTaken: ['👣😢🃏', '👣🌫️🃏💨', '👣😠🃏'],
    discardJoker: ['👣😲🃏', '👣🃏🍂', '👣👀🃏🗑️'],
    nearWin: ['👣🤫🤫', '👣🌫️🌫️', '👣🌲👀'],
    win: ['👣🏆🌲', '👣🌈🎉', '👣🎨🏆', '👣📸🏆'],
    selfPick: ['👣🎯🌲', '👣🌫️✨🏆'],
    otherWins: ['👣👏🌲', '👣🫥😔', '👣🍂'],
    youWin: ['👣😮🫵', '👣🌈🫵', '👣🤝🫵'],
    wallGame: ['👣🧱🌲', '👣🌫️🤷', '👣💤🌲'],
    deadHand: ['👣💀🌲', '👣😩🌫️'],
    calledDead: ['👣☝️❌', '👣🌲🚫🫵'],
    webSwap: ['👣👀👴', '👣🫥🔄', '👣🤨🦻'],
    idle: ['👣🌲🌲', '👣🫥', '👣🌫️', '👣🍄🌲', '👣📸❓', '👣🎨🌈'],
    distracted: ['👣🙈🐕', '👣😳🌲', '👣🫣🛋️'],
  },

  // Dr. Frazzle Heron, a pompous Seattle radio psychiatrist. English with 🥗🍳🛋️🍷📻🧠.
  frazzle: {
    greeting: ['Good evening. Dr. Frazzle Heron. 📻', "I'm on the air, and I'm all ears. 📻", 'A fine table. Pour the wine. 🍷', 'Shall we begin the session? 🛋️'],
    charleston: ['Passing on my neuroses. 🧠', 'Do take these, with my blessing. 🍷', 'A tossed assortment. Enjoy. 🥗', 'Left, right... How does that feel? 🛋️'],
    call: ['I shall take that, thank you. 🍷', 'Ah! A breakthrough! 🧠', 'That tile and I have a rapport. 🛋️'],
    exposed: ['Behold. Exquisite. 🍷', 'A hand of rare refinement. 🧠', 'There. Composed. 🛋️'],
    jokerExchange: ['The joker, if you please. 🍷', 'Ah. Transference. 🧠', 'A joker, reclaimed. 🛋️'],
    jokerTaken: ['Oh, how gauche. 🍷', 'Classic projection. 🧠', 'I feel violated. 🛋️'],
    discardJoker: ['A joker? Discarded? Barbaric. 🍷', 'What a scramble of priorities. 🍳', 'Fascinating self-sabotage. 🧠'],
    nearWin: ['I sense a breakthrough. 🧠', 'The session nears its end. 🛋️', 'Mm. A vintage hand. 🍷'],
    win: ['Mah Jongg. Exquisite. 🍷', 'And that, Seattle, is Mah Jongg. 📻', 'Mah Jongg. Analysis complete. 🧠', 'Mah Jongg. A triumph of taste. 🍷'],
    selfPick: ['Self-picked. Self-actualized. 🧠', 'From the wall, like a fine vintage. 🍷', 'I drew it myself. Naturally. 🛋️'],
    otherWins: ['How... pedestrian. 🍷', 'We should explore that. 🛋️', "Beginner's luck. Clinically. 🧠"],
    youWin: ['Well done. Truly. 🍷', 'How do you feel about winning? 🛋️', 'Remarkable. Let us unpack it. 🧠'],
    wallGame: ['No winner. How existential. 🧠', 'A wall game. Pour me a glass. 🍷', 'Thank you for calling. 📻'],
    deadHand: ['My hand is dead. I need a moment. 🛋️', 'Dead? I have two doctorates! 🧠', 'Pour me something strong. 🍷'],
    calledDead: ['I regret to diagnose a dead hand. 🧠', 'That hand has passed on. 🛋️', 'Dead, I fear. My condolences. 🍷'],
    webSwap: ['Web, that is textbook kleptomania. 🧠', 'My tiles have been rearranged! 🛋️', 'Someone tampered with my rack! 🍷'],
    idle: ['Hmm. Go on. 🛋️', 'Is this wine corked? 🍷', 'Seattle, we have a caller. 📻', 'I have a theory about you all. 🧠', 'Too much dressing on this game. 🥗', 'Breakfast for dinner? Divine. 🍳'],
    distracted: ['Leo, this is a classic fixation. 🧠', 'Someone fetch a squirt bottle. 🍷', 'Let us not discuss Leo. 🛋️'],
  },

  // Ike Isotope, Professor of Science: an excitable TV scientist in a bow tie and lab coat.
  ike: {
    greeting: ['Greetings, fellow scientists!', "Tonight's experiment: Mah Jongg!", 'Goggles on, everyone!', 'Hypothesis: tonight is fun!'],
    charleston: ['Passing samples for analysis!', 'Three variables, sent along!', 'Randomizing the data!', 'A controlled exchange!'],
    call: ['Eureka! I need that!', 'Data point acquired!', "I'll take that specimen!"],
    exposed: ['Observe! A perfect set!', 'Results, ready for review!', 'Exhibit A, everyone!'],
    jokerExchange: ['Joker acquired! Fascinating!', 'A wild variable, captured!', 'Transmutation complete!'],
    jokerTaken: ['My joker! Contaminated sample!', 'Experiment sabotaged!', 'Hey! That was my control!'],
    discardJoker: ['A joker? Discarded? Why?!', 'That defies all logic!', 'Fascinating. And wasteful.'],
    nearWin: ['The data is converging!', 'Results imminent!', 'Almost... almost... science!'],
    win: ['Mah Jongg! Hypothesis confirmed!', 'Science wins again!', 'Eureka! Mah Jongg!', 'The numbers never lie!'],
    selfPick: ['Self-picked! Statistically thrilling!', 'Probability, you beauty!', 'Drew it myself! Science!'],
    otherWins: ['Fascinating result.', 'I must review my method.', 'Back to the lab, I guess.'],
    youWin: ['Remarkable! Well done!', 'A breakthrough! For you!', 'I must study your technique!'],
    wallGame: ['Inconclusive results!', 'No winner? Run it again!', 'A null result. Still science!'],
    deadHand: ['Experiment failed! Noted!', 'Oops. Bad hypothesis.', 'Dead hand! Back to the drawing board!'],
    calledDead: ['That hand is scientifically dead.', 'Sorry! The math says no.', 'Your data no longer supports it.'],
    webSwap: ['Web, my tiles changed! How?', 'A tile vanished! Physics?!', 'Something just teleported!'],
    idle: ['Fun fact: tiles were once carved bone!', 'Did you know? Peppermint is a hybrid!', 'Let me check my notes.', 'Bow tie: still straight.', 'Consider the humble tile!', 'Lab coat: on. Curiosity: maximum!'],
    distracted: ['Leo! That is not a lab partner!', 'Fascinating. And alarming.', 'That cushion needs a rest, Leo.'],
  },

  // Captain Kapow, a masked rock-and-roll superhero. English with 🦇⚡🎸.
  kapow: {
    greeting: ['Never fear, Kapow is here! ⚡', 'Rock on, citizens! 🎸', 'The hero has arrived! 🦇', 'Tonight, we rock! ⚡🎸'],
    charleston: ['Tiles away! ⚡', 'Passing at hero speed! 🦇', 'Take these, sidekick! 🎸', 'A pass of justice! ⚡'],
    call: ['KAPOW! Mine! ⚡', 'To the rescue! 🦇', 'That tile needs a hero! 🎸', 'Justice calls! ⚡'],
    exposed: ['Behold! 🦇', 'A power chord of tiles! 🎸', 'A heroic set! ⚡'],
    jokerExchange: ['Joker rescued! 🦇', 'KAPOW! Joker liberated! ⚡', 'I free this joker! 🎸'],
    jokerTaken: ['My joker! Villainy! 🦇', 'You fiend! ⚡', 'Curses! 🎸'],
    discardJoker: ['A joker abandoned?! ⚡', 'Somebody save that joker! 🦇', 'Tragic! 🎸'],
    nearWin: ['Victory is near! ⚡', 'The final chorus! 🎸', 'Hero mode: engaged! 🦇'],
    win: ['KAPOW! Mah Jongg! ⚡', 'The day is saved! 🦇', 'Encore! Mah Jongg! 🎸', 'Justice is served! ⚡🦇'],
    selfPick: ['Self-picked! Heroic! ⚡', 'Drawn by destiny! 🦇', 'A solo! Like a guitar solo! 🎸'],
    otherWins: ['Well fought, citizen! 🦇', 'A worthy rival! ⚡', 'Next time, villain! 🎸'],
    youWin: ['A new hero rises! ⚡', 'Rock on, champion! 🎸', 'You saved the day! 🦇'],
    wallGame: ['No winner! Evil prevails! 🦇', 'A stalemate! ⚡', 'The crowd wants an encore! 🎸'],
    deadHand: ['My hand! Defeated! 🦇', 'A hero falls! ⚡', 'Even heroes stumble! 🎸'],
    calledDead: ['Your hand is doomed, citizen! ⚡', 'That hand is defeated! 🦇', 'Game over for that one! 🎸'],
    webSwap: ['Villainy! A tile has moved! ⚡', 'Web! I sense trickery! 🦇', 'A sneak attack! 🎸'],
    idle: ['Ever vigilant. 🦇', 'Air guitar break! 🎸', 'Is that a cry for help? No? ⚡', 'Cape check. 🦇', 'Heroes are always on time. ⚡', 'This table needs a theme song! 🎸'],
    distracted: ['Leo! Unhand that cushion! ⚡', 'A villain? No, just Leo. 🦇', 'Even heroes look away. 🎸'],
  },

  // Comrade Lenin: a bronze statue on a plinth, dressed for the holidays. Emoji only.
  lenin: {
    greeting: ['🗿✊👋', '🗿🎄👋', '🗿🕊️👋', '🗿🌈✊'],
    charleston: ['🗿📜➡️', '🗿✊🔄', '🗿🤝➡️'],
    call: ['🗿✊🀄❗', '🗿🖐️📜', '🗿📜✅🀄'],
    exposed: ['🗿🀄🀄🀄✊', '🗿📜🀄🀄🀄', '🗿🏗️🀄🀄🀄'],
    jokerExchange: ['🗿✊🃏', '🗿🤝🃏📜', '🗿🃏📈'],
    jokerTaken: ['🗿😠🃏', '🗿📜🃏💨', '🗿✊💢'],
    discardJoker: ['🗿😳🃏', '🗿🃏📉', '🗿🤨🃏🗑️'],
    nearWin: ['🗿📜⏳', '🗿📈📈', '🗿✊🤫'],
    win: ['🗿✊🏆', '🗿📜✅🎉', '🗿🎄🏆', '🗿🌈🎉'],
    selfPick: ['🗿🎯📜', '🗿✊✨🏆'],
    otherWins: ['🗿😐👏', '🗿📜📉', '🗿🕊️😑'],
    youWin: ['🗿🫡🫵', '🗿✊🫵', '🗿🥇🫵'],
    wallGame: ['🗿🧱📜', '🗿🤷📉', '🗿🌧️🧱'],
    deadHand: ['🗿💀📜', '🗿📉😩'],
    calledDead: ['🗿☝️❌', '🗿📜❌🫵'],
    webSwap: ['🗿👀👴', '🗿✊🔄❓', '🗿🤨🦻'],
    idle: ['🗿', '🗿🕊️', '🗿🎄✨', '🗿🌈', '🗿🌧️', '🗿📜⏳', '🗿🧌👋'],
    distracted: ['🗿😳🐕', '🗿🙈', '🗿🕊️🐕'],
  },
}

/** Every character's lines: the everyday events above plus their moments (src/cast/moments.ts). */
export const CHATTER: Record<CharacterId, Partial<Record<ChatEvent, string[]>>> = Object.fromEntries(
  (Object.keys(EVERYDAY) as CharacterId[]).map((id) => [id, { ...EVERYDAY[id], ...MOMENTS[id] }]),
) as Record<CharacterId, Partial<Record<ChatEvent, string[]>>>

/**
 * Web's cover story: what he says as his hearing aid squeals, the moment he swaps a tile (his
 * `cheats` quirk). His usual 'webSwap' line follows a beat later.
 */
export const WEB_WHISTLES: string[] = [
  'Eh? Is that my hearing aid? Sorry, sorry!',
  'Hold on, my hearing aid is whistling.',
  'Blasted hearing aid! Everybody look at it.',
  'What is that noise? Oh. Me.',
]

/** What Great-Grandma Pearl says as she nods off between turns (her `naps` quirk). */
export const PEARL_NAPS: string[] = [
  'Just resting my eyes, dear.',
  "I'm not asleep. I'm thinking.",
  'Five more minutes, Mother.',
  'Mm. Back in a jiffy, dears.',
]

/**
 * Lines that replace a character's usual 'otherWins' line when a particular player wins.
 * Gary's "Look at him go." for Jimothy comes from docs/cast.md.
 */
export const OTHER_WINS_BY: Partial<Record<CharacterId, Partial<Record<CharacterId, string[]>>>> = {
  gary: {
    jimothy: ['Look at him go.'],
    pip: ["She's six. Okay."],
    pearl: ['She was asleep. I checked.'],
    archie: ['I knew it. He was barking.', 'Good boy. Good game.', 'He herded that one right in.'],
    leo: ['Oh. He was paying attention after all.', 'Good game, Leo. Please let go of the table.', 'Focused when it counts. Huh.'],
    vizige: ['Who was that? Oh. Vizige.'],
    troll: ['Never called once. Impressive.'],
    bigfoot: ['Did anyone get a picture?'],
    frazzle: ['He will be unbearable now.'],
    ike: ['Science. Okay. Well done, Ike.'],
    kapow: ['The day is saved, I guess.'],
    lenin: ['He stuck to the plan. Huh.'],
  },
}

/**
 * Lin's insults aimed at a particular player, used when she talks at someone.
 * The 'lin' entry is her bragging, for the rare moment she talks about herself.
 * Hard limits: no slurs; nothing about race, ethnicity, nationality, disability, sexuality or
 * bodies; Jimothy is teased for hoarding and thieving, never for his shape; Archie for his
 * barking; Leo for his manners and self-control, kept family-friendly.
 * Translations: docs/lin-lines.md.
 */
export const LIN_TAUNTS: Record<CharacterId | 'you', string[]> = {
  biscuit: [
    '别啃了！那是百搭！',
    '百搭上全是口水。',
    '小狗也来打麻将？',
    '坐下！好好打牌！',
    '一会儿做这个，一会儿做那个。',
    '去捡你的球吧。',
    '傻狗，牌不是骨头。',
    '尾巴别摇了，晃眼。',
    '狗都不打这张……哦，你打了。',
  ],
  bubbles: [
    '又忘了做什么牌？',
    '七秒记忆，打什么麻将？',
    '回你的鱼缸去。',
    '吐泡泡不算出牌。',
    '你传的这是什么？',
    '轮到你了！喂！金鱼！',
    '别转圈了，出牌！',
    '你还记得规则吗？',
    '鱼缸推远点，水溅我牌上了。',
  ],
  hoot: [
    '纸上谈兵。',
    '读书读傻了吧？',
    '教授，算完了没有？',
    '又做大牌？做梦吧。',
    '好高骛远。',
    '书上没教你怎么赢吧？',
    '大晚上的，猫头鹰还这么慢？',
    '穿得像教授，打得像学生。',
    '一张牌想半天。',
  ],
  web: [
    '老狐狸，手放桌上。',
    '又出老千？',
    '助听器又响了，干嘛呢？',
    '装听不见是吧？',
    '输钱的时候就听得见了。',
    '你袖子里藏了什么？',
    '老滑头，我盯着你呢。',
    '我的牌怎么变了？',
    '一把年纪了，还耍赖。',
  ],
  gary: [
    '你怎么这么普通？',
    '客气什么？没用。',
    '说谢谢也救不了你。',
    '平平无奇的打法。',
    '穿个Polo衫就是高手了？',
    '加里，你好无聊。',
    '笑什么笑？我在骂你。',
    '老实人打牌，必输。',
    '你是唯一正常的？那也不行。',
  ],
  rhonda: [
    '急什么？赶着投胎啊？',
    '什么都碰，有脑子吗？',
    '牌都亮完了，还藏什么？',
    '有勇无谋。',
    '这里不是溜冰场。',
    '横冲直撞，迟早翻车。',
    '慢点！撞到我牌了！',
    '快有什么用？又不给分。',
    '进受罚席吧你。',
  ],
  jimothy: [
    '把百搭交出来！',
    '小偷，百搭是你家的？',
    '囤这么多百搭，开店啊？',
    '手脚不干净。',
    '又在翻垃圾桶？',
    '别洗了，那是牌！',
    '守财奴！',
    '百搭到你手里就出不来了。',
    '看什么看？这张不给你。',
  ],
  lin: [
    '本大师今天心情好。',
    '冠军打牌，看好了。',
    '我闭着眼都能赢。',
    '我打牌的时候，你们还在玩泥巴。',
    '百搭？我不需要。',
    '这张卡，难不倒我。',
    '高手寂寞啊。',
    '我是大师，你们是观众。',
  ],
  cloudy: [
    '不用百搭？装什么清高？',
    '大小姐，别作了。',
    '公主病又犯了。',
    '不碰百搭，等着输吧。',
    '矫情！',
    '讲究这么多，赢过几把？',
    '百搭又没毒。',
    '想不带百搭胡？做梦吧。',
    '摆什么架子？',
  ],
  shell: [
    '缩头乌龟！',
    '又是龟速。',
    '等你出牌，茶都凉了。',
    '只会防守，不会赢。',
    '你就想拖到流局吧？',
    '戴安全帽也没用。',
    '出来啊，别躲在壳里。',
    '这么怂，打什么麻将？',
    '想半天，就打这个？',
  ],
  pearl: [
    '醒醒！轮到你了！',
    '又睡着了？',
    '老太太，别装睡。',
    '睡着都能胡？离谱。',
    '一九三七年的老规矩，过时了。',
    '打呼噜也算出牌？',
    '您老人家装什么糊涂？',
    '一睁眼就胡，太阴了。',
    '别睡了，梦里赢的不算。',
  ],
  pip: [
    '小朋友，该睡觉了。',
    '作业写完了吗？',
    '看颜色挑牌？还赢了？',
    '这孩子谁家的？',
    '喝你的果汁去。',
    '小鬼，运气好而已。',
    '出牌这么快，想好了吗？',
    '你妈妈知道你在这儿吗？',
    '我六岁的时候也这么厉害。',
    '天才？我不信。',
  ],
  archie: [
    '别叫了！',
    '汪什么汪？',
    '叫这么大声，听牌了吧？',
    '你一叫，全桌都知道你听牌了。',
    '牌赶得不错，能不能安静点？',
    '你是打牌还是看门？',
    '邮递员早走了，还叫？',
    '每张牌都要叫一声？',
    '安静！这是麻将桌，不是狗窝。',
  ],
  leo: [
    '管好你自己！',
    '没规矩！',
    '又分心了？',
    '有点礼貌行不行？',
    '那个靠垫招你惹你了？',
    '放开桌腿！',
    '一点都不害臊。',
    '眼睛看牌，别看靠垫。',
    '凶什么凶？吓唬谁呢？',
    '这里有小孩，注意点！',
  ],
  vizige: ['你是谁？你自己都不知道。', '贴墙上去吧。', '学别人打牌，没出息。', '纸糊的也来打牌？', '下雨了，小心别湿了。'],
  troll: ['回桥底下去！', '一动不动，跟石头一样。', '从来不碰，胆小鬼。', '游客拍够了没有？', '身上全是青苔。'],
  bigfoot: ['躲什么躲？出来！', '牌藏得再好也没用。', '照片都是糊的。', '大脚，出牌啊！', '颜色这么花，眼睛疼。'],
  frazzle: ['心理医生？先治治你自己。', '少分析我，打牌！', '小牌看不上？装什么。', '红酒少喝点。', '收音机关了吧。'],
  ike: ['科学家？算算你输多少。', '别喊了，谁都知道你做什么牌。', '领结歪了。', '实验失败了吧？', '假设？我假设你输。'],
  kapow: ['超级英雄？超级菜鸡。', '面具摘了吧，谁都认识你。', '吉他放下，打牌！', '救谁啊？救救你自己吧。', '披风别扫到我的牌！'],
  lenin: ['五年计划？我五分钟就赢。', '铜像也会打牌？', '一根筋，不知道变通。', '鸽子在你头上。', '又穿节日装？'],
  you: [
    '你确定打这张？',
    '新手吧？看得出来。',
    '谢谢你放的炮。',
    '教练帮你也没用。',
    '你太菜了。',
    '想清楚再出牌。',
    '回家练练再来。',
    '盯着卡看有什么用？',
    '就你？还想赢我？',
    '你做什么牌，我一眼就看穿了。',
  ],
}

// ---------------------------------------------------------------------------------------------
// Banter: short exchanges between opponents seated together.
// ---------------------------------------------------------------------------------------------

/**
 * When a banter exchange can happen. Event-tied exchanges play just after that event's own
 * bubble, so they open with someone reacting to whoever acted, not with the actor repeating it.
 */
export type BanterEvent =
  | 'greeting' // after the hellos at the start of a Game Night
  | 'idle' // between turns
  | 'call' // just after an opponent calls a discard (actor: the caller)
  | 'jokerExchange' // just after a joker exchange (actor: the taker; target: whose exposure)
  | 'discardJoker' // just after someone throws a joker away (actor: the thrower)
  | 'webSwap' // just after Web swaps a tile (actor: 'web')
  | 'longWall' // the wall is running low and nobody has won yet
  | 'win' // after the win reactions (actor: the winner)

/** A seated character, or the human player. */
export type BanterWho = CharacterId | 'you'

export interface BanterExchange {
  id: string
  event: BanterEvent
  /** Two or three bubbles, in order. Everyone who speaks must be seated. */
  beats: [CharacterId, string][]
  /** Only when this player triggered the event. */
  actor?: BanterWho
  /** Only when this player was on the receiving end (whose exposure the joker came from). */
  target?: BanterWho
  /** Must also be seated, without speaking. */
  needs?: CharacterId[]
}

const ex = (
  id: string,
  event: BanterEvent,
  beats: [CharacterId, string][],
  when: Pick<BanterExchange, 'actor' | 'target' | 'needs'> = {},
): BanterExchange => ({ id, event, beats, ...when })

/**
 * Hand-written exchanges. Lin's lines are translated in docs/lin-lines.md ("Banter").
 * Leo stays family-friendly: the cushion and the table leg are the joke, never anything explicit.
 */
export const BANTER: BanterExchange[] = [
  // --- Archie and Leo: the two house dogs.
  ex('dogs-squirrel', 'idle', [['archie', 'WOOF! 🐿️❗'], ['leo', '🦁 YIP YIP!'], ['archie', 'BORK BORK! 🪟']]),
  ex('archie-herds-leo', 'idle', [['archie', '🐑➡️🦁 arf arf!'], ['leo', 'GRRR 🦁🚫🐑'], ['archie', '🐕🤔 arf?']]),
  ex('archie-leo-bone', 'idle', [['archie', '🏴‍☠️🦴🗺️'], ['leo', '🦴👀 yip?'], ['archie', 'BORK! 🔒🦴']]),
  ex('archie-leo-cushion', 'longWall', [['leo', '🦁👀🛋️'], ['archie', 'BORK! 🚫🛋️'], ['leo', '😇 yip.']]),
  ex('archie-leo-hello', 'greeting', [['leo', 'yip! 🦁👋'], ['archie', 'BORK! 🏴‍☠️👋'], ['leo', 'sniff sniff 👃🐕']]),
  ex('archie-leo-call', 'call', [['leo', 'grrr 😤🀄'], ['archie', 'WOOF! 🐾✨']], { actor: 'archie' }),
  ex('leo-archie-call', 'call', [['archie', 'arf?! 😲'], ['leo', '🦁😎 YIP!']], { actor: 'leo' }),
  ex('archie-leo-win', 'win', [['leo', '🦁😤💢'], ['archie', '🏴‍☠️💰 ARRRF!']], { actor: 'archie' }),
  ex('leo-archie-win', 'win', [['archie', '🐕😑'], ['leo', '🦁👑 YIP YIP!']], { actor: 'leo' }),
  ex('dogs-both-gary', 'idle', [['archie', 'WOOF!'], ['leo', 'YIP!'], ['gary', 'Both of you. Please.']]),
  ex('dogs-both-lin', 'idle', [['archie', 'WOOF WOOF!'], ['leo', 'YIP YIP!'], ['lin', '两只都给我出去！']]),
  ex('dogs-all-three', 'idle', [['leo', '🦁🐿️❗'], ['archie', 'WOOF WOOF!'], ['biscuit', 'BORK BORK BORK! 🐶']]),
  ex('dogs-cloudy-squirrel', 'idle', [['archie', 'WOOF! 🐿️'], ['biscuit', 'BORK! 🐿️'], ['cloudy', '💅🙄 hmph']]),

  // --- Biscuit and Leo: best buddies.
  ex('biscuit-leo-hello', 'greeting', [['biscuit', 'BORK! 🦁💛'], ['leo', 'yip yip! 🤜🤛'], ['biscuit', 'wag wag wag 🌀']]),
  ex('biscuit-leo-ball', 'idle', [['biscuit', '🎾❓🦁'], ['leo', '😤🀄... 🎾👀'], ['biscuit', '🎾💨 Arf!']]),
  ex('biscuit-believes-leo', 'idle', [['leo', '🦁💪 grrr'], ['biscuit', '🐶😍👏👏'], ['leo', '😌🦁✨']]),
  ex('biscuit-leo-win', 'win', [['biscuit', 'BORK! 🦁🎉'], ['leo', '🦁👑😤']], { actor: 'leo' }),
  ex('leo-biscuit-joker', 'discardJoker', [['leo', '😲🃏 yip?!'], ['biscuit', '🐶😋🃏']], { actor: 'biscuit' }),
  ex('biscuit-leo-joker', 'jokerExchange', [['biscuit', '🐶👏🦁 wag!'], ['leo', '😤👍']], { actor: 'leo' }),
  ex('dogs-nap', 'longWall', [['biscuit', '🐶🥱'], ['leo', '😤...🥱'], ['biscuit', '🐶💤']]),

  // --- Biscuit and Archie.
  ex('archie-herds-biscuit', 'idle', [['archie', '🐑🐑➡️🐶'], ['biscuit', '🐶🌀 wheee!'], ['archie', 'BORK! 🐑❗']]),
  ex('archie-biscuit-joker', 'discardJoker', [['archie', 'WOOF?! 🃏🗑️'], ['biscuit', '🐶😇🃏🤤']], { actor: 'biscuit' }),
  ex('biscuit-archie-hello', 'greeting', [['biscuit', 'Bork! 🏴‍☠️💛'], ['archie', 'ARF! 🐶🦴']]),

  // --- Biscuit and Cloudy: the puppy and the diva.
  ex('biscuit-cloudy-bone', 'idle', [['biscuit', '🐶💛☁️ wag!'], ['cloudy', '💅🙄 hmph'], ['biscuit', '🥺🦴➡️☁️']]),
  ex('biscuit-cloudy-melts', 'idle', [['biscuit', '🐶🥺💛'], ['cloudy', '💅... 😌💕'], ['biscuit', 'wag wag wag! 🌀']]),
  ex('biscuit-cloudy-mirror', 'idle', [['cloudy', '🪞☁️✨'], ['biscuit', '🐶👀🪞 BORK!'], ['cloudy', '💅😑']]),
  ex('biscuit-cloudy-slobber', 'discardJoker', [['cloudy', '👏👏🃏🗑️'], ['biscuit', '🐶😋🃏'], ['cloudy', '🤢💦🃏']], {
    actor: 'biscuit',
  }),
  ex('biscuit-cloudy-hello', 'greeting', [['biscuit', '☁️💛 Arf!'], ['cloudy', '😌💅 awoo~']]),
  ex('biscuit-cloudy-win', 'win', [['cloudy', '💅😮'], ['biscuit', '🐶🎉 BORK!']], { actor: 'biscuit' }),

  // --- Cloudy and the other dogs.
  ex('archie-cloudy-loud', 'idle', [['archie', 'WOOF WOOF WOOF!'], ['cloudy', '💅🙉 hmph'], ['archie', '🐕😇 arf?']]),
  ex('archie-herds-cloudy', 'idle', [['archie', '🐑➡️☁️ arf!'], ['cloudy', '🚫🐾💅 HMPH']]),
  ex('leo-shows-off-cloudy', 'idle', [['leo', '🦁💪✨'], ['cloudy', '💅😐🐕'], ['leo', '😤🦁❗ YIP!']]),
  ex('cloudy-warns-leo', 'idle', [['cloudy', '☁️🚫🛋️🫵'], ['leo', '😇🛋️'], ['cloudy', '💅👀...']]),

  // --- Web and Great-Grandma Pearl: two old-timers, with a spark.
  ex('web-pearl-flowers', 'greeting', [['web', 'Pearl! These are for you.'], ['pearl', 'Oh, Webster. You old flirt.'], ['web', 'Eh? Flirt? Heh heh.']]),
  ex('web-pearl-kiss', 'idle', [['web', 'How about a kiss, Pearl?'], ['pearl', 'Zzz...'], ['web', 'Story of my life.']]),
  ex('pearl-web-cookie', 'idle', [['pearl', 'Cookie, Webster?'], ['web', 'Butter! You remembered!'], ['pearl', 'I always remember, dear.']]),
  ex('web-pearl-1937', 'idle', [['web', 'Pearl, was it 1937 or 1938?'], ['pearl', '1937. I was there, Webster.'], ['web', 'Before my time. Heh.']]),
  ex('web-pearl-dance', 'idle', [['web', 'Save me a dance, Pearl?'], ['pearl', 'If you can find your feet.'], ['web', 'Eh? Feet? Heh!']]),
  ex('web-pearl-aid', 'idle', [['pearl', 'Webster, your aid is off.'], ['web', 'Eh? What?'], ['pearl', 'Turn. It. On.']]),
  ex('web-pearl-nap', 'longWall', [['web', 'Long one. I could nap.'], ['pearl', 'Zzz... mm...'], ['web', 'Good idea. Zzz.']]),
  ex('pearl-catches-web', 'webSwap', [['pearl', 'Webster. Your sleeve.'], ['web', 'Sleeve? Empty! See?'], ['pearl', 'Mm-hm. Empty, my foot.']], { actor: 'web' }),
  ex('web-pearl-win', 'win', [['web', 'Bravo, Pearl! What a woman!'], ['pearl', 'Zzz... thank you, dear.']], { actor: 'pearl' }),
  ex('pearl-web-win', 'win', [['pearl', 'Webster. Show me your sleeves.'], ['web', 'Heh heh. Nothing there.'], ['pearl', 'Rascal. Well played.']], { actor: 'web' }),
  ex('web-pearl-joker', 'jokerExchange', [['pearl', 'Was that joker yours to take?'], ['web', 'It is now. Heh.']], { actor: 'web' }),

  // --- Great-Grandma Pearl and Little Pip: 102 and 6.
  ex('pip-pearl-hello', 'greeting', [['pip', 'Hi, Great-Grandma!'], ['pearl', 'Hello, sweet pea. Cookie?'], ['pip', 'Yay! Cookie!']]),
  ex('pip-tucks-pearl', 'idle', [['pip', 'Is Great-Grandma asleep?'], ['pearl', 'Zzzz...'], ['pip', 'Shh. Here is Teddy for you.']]),
  ex('pearl-scarf-pip', 'idle', [['pearl', 'I made you a scarf, Pip.'], ['pip', 'A rainbow one! YAY!']]),
  ex('pip-asks-pearl', 'idle', [['pip', 'Are green ones good?'], ['pearl', 'Green is always good, dear.'], ['pip', 'I knew it!']]),
  ex('pip-nojito-pearl', 'idle', [['pip', 'Want a sip of my Nojito?'], ['pearl', 'Oh! Minty. Not bad.'], ['pip', 'Hehe. Three straws!']]),
  ex('pip-pearl-web', 'idle', [['web', 'Pearl, you look lovely.'], ['pip', 'Ewww! Hehe!'], ['pearl', 'Hush, Pip. Let him try.']]),
  ex('pip-pearl-bedtime', 'longWall', [['pip', "I'm not sleepy. *yawn*"], ['pearl', 'Neither am I, dear.'], ['pip', 'One more cookie?']]),
  ex('pip-pearl-call', 'call', [['pip', 'Yay, Great-Grandma!'], ['pearl', 'I was only resting my eyes.']], { actor: 'pearl' }),
  ex('pearl-proud-pip', 'win', [['pearl', "That's my great-granddaughter!"], ['pip', 'I learned from you!']], { actor: 'pip' }),
  ex('pip-proud-pearl', 'win', [['pip', 'Great-Grandma won! Again!'], ['pearl', 'Did I? How nice.']], { actor: 'pearl' }),

  // --- Lin and Gary: Lin needles, Gary stays nice.
  ex('lin-gary-boring', 'idle', [['lin', '加里，你好无聊。'], ['gary', 'Thank you? I think?'], ['lin', '不是在夸你。']]),
  ex('gary-lin-tea', 'idle', [['gary', 'Grandmaster, can I get you a drink?'], ['lin', '茶。热的。快点。'], ['gary', 'Coming right up!']]),
  ex('lin-gary-smile', 'idle', [['lin', '你笑什么？'], ['gary', "I'm just happy to be here."], ['lin', '……怪人。']]),
  ex('gary-lin-compliment', 'idle', [['gary', 'You play beautifully, Grandmaster.'], ['lin', '我知道。'], ['gary', 'Okay. Good talk.']]),
  ex('gary-lin-nihao', 'greeting', [['gary', 'I learned some Mandarin for you. Ni hao!'], ['lin', '你好。现在闭嘴。']]),
  ex('gary-lin-again', 'greeting', [['gary', 'Grandmaster! Good to see you again.'], ['lin', '又是你。'], ['gary', 'Me again!']]),
  ex('lin-gary-call', 'call', [['lin', '这也碰？胆子不小。'], ['gary', 'Thank you, Grandmaster!'], ['lin', '没在夸你！']], {
    actor: 'gary',
  }),
  ex('lin-gary-win', 'win', [['lin', '你？你也能胡？'], ['gary', "I know. I'm as surprised as you are."]], { actor: 'gary' }),
  ex('lin-takes-gary-joker', 'jokerExchange', [['gary', "Fair's fair. That's the rule."], ['lin', '谢了，老实人。']], {
    actor: 'lin',
    target: 'gary',
  }),
  ex('lin-gary-longwall', 'longWall', [['lin', '慢死了。'], ['gary', 'Long one tonight, huh?'], ['lin', '因为你们太菜。']]),

  // --- Lin and everyone else.
  ex('lin-shell-hair', 'longWall', [['lin', '乌龟！出牌！'], ['shell', '...🐢⏳'], ['lin', '等你出牌，头发都白了。']]),
  ex('lin-rhonda-ally', 'longWall', [['rhonda', 'This is taking FOREVER.'], ['lin', '终于有人懂我。'], ['rhonda', 'Fist bump, Grandmaster!']]),
  ex('lin-rhonda-bumper', 'call', [['lin', '又碰？你是碰碰车吗？'], ['rhonda', 'No idea what you said. WHAM!'], ['lin', '……服了。']], {
    actor: 'rhonda',
  }),
  ex('lin-rhonda-rink', 'idle', [['rhonda', 'Zoom zoom! Coming through!'], ['lin', '这里不是溜冰场！'], ['rhonda', 'Love you too!']]),
  ex('lin-jimothy-cute', 'jokerExchange', [['lin', '又偷百搭！'], ['jimothy', '🦝🤲🃏✨'], ['lin', '……算了，挺可爱的。']], {
    actor: 'jimothy',
  }),
  ex('hoot-lin-lecture', 'idle', [['hoot', '🦉☝️📜📜📜'], ['lin', '教授，说重点。'], ['hoot', '🦉😤📚']]),
  ex('lin-hoot-moves', 'call', [['lin', '教授终于动了。'], ['hoot', '🦉😤⏳']], { actor: 'hoot' }),
  ex('lin-pearl-asleep', 'win', [['lin', '她刚才在睡觉！'], ['pearl', 'Mm. Was I?']], { actor: 'pearl' }),
  ex('pearl-lin-cookie', 'idle', [['pearl', 'Cookie, Grandmaster?'], ['lin', '……就一块。'], ['pearl', 'Take two, dear.']]),
  ex('lin-pip-six', 'win', [['lin', '六岁？不可能。'], ['pip', "I'm six and a half!"], ['lin', '……再来一把。']], { actor: 'pip' }),
  ex('pip-lin-nojito', 'idle', [['pip', 'Want some Nojito, lady?'], ['lin', '……谢谢。'], ['pip', "You're welcome!"]]),
  ex('pip-takes-lin-joker', 'jokerExchange', [['lin', '小鬼！还给我！'], ['pip', 'Finders keepers! Hehe!']], { actor: 'pip', target: 'lin' }),
  ex('lin-web-swap', 'webSwap', [['lin', '老头！我的五条呢？'], ['web', 'Eh? Speak up, lady.'], ['lin', '装！接着装！']], { actor: 'web' }),
  ex('lin-web-hears', 'call', [['lin', '刚才不是听不见吗？'], ['web', 'Eh? I heard the tile!']], { actor: 'web' }),
  ex('lin-web-win', 'win', [['lin', '老千！绝对是老千！'], ['web', 'Heh. Fair and square.']], { actor: 'web' }),
  ex('lin-web-hello', 'greeting', [['web', 'Evening! Eh? Who?'], ['lin', '老头，手放桌上。']]),
  ex('lin-archie-tell', 'idle', [['archie', 'WOOF!'], ['lin', '听牌了？'], ['archie', '🐕😇🦋']]),
  ex('lin-leo-lion', 'idle', [['leo', '🦁😤 grrr'], ['lin', '你是狮子？那我是熊猫。'], ['leo', '🦁❓🐼']]),
  ex('lin-bubbles-turn', 'idle', [['lin', '金鱼！轮到你了！'], ['bubbles', '🐠❓🫧'], ['lin', '……当我没说。']]),
  ex('lin-cloudy-joker', 'discardJoker', [['lin', '又扔百搭？钱多啊？'], ['cloudy', '💅😌✨']], { actor: 'cloudy' }),
  ex('lin-biscuit-chewed', 'discardJoker', [['lin', '这百搭被你啃过了！'], ['biscuit', '🐶😇🃏']], { actor: 'biscuit' }),
  ex('lin-shell-call', 'call', [['lin', '乌龟也会碰？'], ['shell', '🐢😐🀄']], { actor: 'shell' }),

  // --- Gary and everyone: polite to a fault.
  ex('gary-jimothy-pretzel', 'idle', [
    ['gary', 'Jimothy, would you like a pretzel?'],
    ['jimothy', '🦝🤲🥨💦'],
    ['gary', 'He rinsed it first. Of course he did.'],
  ]),
  ex('gary-archie-which', 'idle', [['archie', 'WOOF!'], ['gary', 'Squirrel bark or Mah Jongg bark, Archie?'], ['archie', '🐕😇 arf?']]),
  ex('gary-leo-fierce', 'idle', [['leo', '🦁😤💪'], ['gary', 'Very fierce, Leo. Very lion.'], ['leo', '🦁😌✨']]),
  ex('gary-leo-warning', 'idle', [['leo', '🦁👀🛋️'], ['gary', 'Leo. No.'], ['leo', '😇']]),
  ex('gary-pearl-asleep', 'idle', [['pearl', 'Zzz... zzz... snrk.'], ['gary', "Is she asleep? I think she's asleep."], ['pearl', 'I heard that, Gary.']]),
  ex('gary-pearl-call', 'call', [['gary', 'She was asleep. I was watching.'], ['pearl', 'Mm. Resting my eyes, Gary.']], { actor: 'pearl' }),
  ex('pip-gary-nojito', 'idle', [['pip', 'Want a Nojito, Mister Gary?'], ['gary', 'Oh, a Nojito? Thank you, Pip.'], ['pip', 'It has mint!']]),
  ex('gary-pip-call', 'call', [['gary', 'How did she even see that?'], ['pip', 'I see everything! Hehe.']], { actor: 'pip' }),
  ex('gary-web-whistle', 'webSwap', [['gary', 'Web, was that your hearing aid?'], ['web', 'Eh? What aid?'], ['gary', 'Sure. Okay.']], {
    actor: 'web',
  }),
  ex('gary-web-longwall', 'longWall', [['gary', 'Web, are you still with us?'], ['web', 'Zzz... eh? Yes! Here!'], ['gary', "He's fine. He's fine."]]),
  ex('hoot-gary-lecture', 'idle', [['hoot', '🦉☝️📜📚🧮'], ['gary', 'Mm-hm. Fascinating, Professor.'], ['hoot', '🦉😊☝️📚📚']]),
  ex('gary-hoot-longwall', 'longWall', [['hoot', '🦉📊🧱📉'], ['gary', 'Long one tonight, huh, Professor?'], ['hoot', '🦉☝️📜']]),
  ex('gary-hoot-win', 'win', [['hoot', '🦉💎🏆!!'], ['gary', 'The big one! Good for you, Professor.']], { actor: 'hoot' }),
  ex('gary-rhonda-call', 'call', [['gary', 'That was fast, even for you, Rhonda.'], ['rhonda', 'Fast is my only speed, Gary.']], { actor: 'rhonda' }),
  ex('gary-shell-rush', 'longWall', [['gary', 'No rush, Captain. Really.'], ['shell', '🐢🫡⏳'], ['gary', '...Okay, a little rush.']]),
  ex('gary-shell-call', 'call', [['gary', 'Captain! Look at you go.'], ['shell', '🐢😊⛑️']], { actor: 'shell' }),
  ex('gary-bubbles-green', 'idle', [
    ['gary', "Bubbles, you're building the green one."],
    ['bubbles', '🐠😮🫧 blub!'],
    ['gary', 'You were. Okay. Now the red one.'],
  ]),
  ex('gary-bubbles-call', 'call', [['bubbles', '🐠❓🀄 blub?'], ['gary', 'You called it, Bubbles. Just now.'], ['bubbles', '🐠😮🫧!']], {
    actor: 'bubbles',
  }),
  ex('gary-bubbles-win', 'win', [['bubbles', '❓...🎉!'], ['gary', 'Bubbles, you won!'], ['bubbles', '🐠😮🫧!!']], {
    actor: 'bubbles',
  }),
  ex('gary-cloudy-joker', 'discardJoker', [
    ['gary', "That's a perfectly good joker, Cloudy."],
    ['cloudy', '💅🙄🃏'],
    ['gary', 'Right. Double or nothing.'],
  ], { actor: 'cloudy' }),
  ex('gary-cloudy-hello', 'greeting', [['cloudy', '☁️✨💅'], ['gary', 'Cloudy. You look... very fluffy.'], ['cloudy', '💅😤']]),
  ex('gary-biscuit-chewed', 'discardJoker', [
    ['gary', 'Biscuit, did you chew that joker?'],
    ['biscuit', '🐶😇'],
    ['gary', 'There are teeth marks, buddy.'],
  ], { actor: 'biscuit' }),
  ex('gary-greets-dogs', 'greeting', [['gary', 'Hi, Archie. Hi, Leo. Good boys.'], ['archie', 'WOOF! 💙'], ['leo', '🦁 YIP!']]),
  ex('gary-wins-dogs', 'win', [['archie', 'WOOF! 🎉'], ['leo', 'YIP! 🎉'], ['gary', 'Thank you. Thank you both.']], {
    actor: 'gary',
  }),
  ex('gary-jimothy-another', 'jokerExchange', [['gary', 'Another one? Look at him go.'], ['jimothy', '🦝🃏🃏🃏✨']], {
    actor: 'jimothy',
  }),
  ex('gary-jimothy-robbed', 'jokerExchange', [['jimothy', '🦝😭🃏'], ['gary', 'Oh no. Not his joker.'], ['jimothy', '🦝🥺']], {
    target: 'jimothy',
  }),
  ex('gary-jimothy-wall', 'longWall', [['jimothy', '🦝🃏🃏🃏🃏'], ['gary', "He's still got all of them. Every joker."]]),
  ex('gary-jimothy-joker', 'discardJoker', [['jimothy', '🦝😱🃏'], ['gary', "He's going to need a minute."]]),

  // --- Professor Hoot lectures.
  ex('hoot-pip-colors', 'idle', [['hoot', '🦉☝️📜📊📈'], ['pip', 'I just pick the pretty ones!'], ['hoot', '🦉😳📚💥']]),
  ex('hoot-pip-call', 'call', [['hoot', '🦉📜❓❓'], ['pip', 'Hehe! Too fast!'], ['hoot', '🦉🤯']], { actor: 'pip' }),
  ex('hoot-pip-win', 'win', [['hoot', '🦉📜📊❓'], ['pip', 'Rainbows always win!'], ['hoot', '🦉📚🗑️']], { actor: 'pip' }),
  ex('hoot-rhonda-papers', 'call', [['hoot', '🦉✋⏸️📜'], ['rhonda', 'WHAM! Sorry about your notes!'], ['hoot', '🦉🌪️📄📄']], { actor: 'rhonda' }),
  ex('hoot-shell-slowest', 'longWall', [['shell', '🐢⏳'], ['hoot', '🦉⏳⏳'], ['shell', '🐢⏳⏳⏳']]),
  ex('hoot-bubbles-again', 'idle', [['hoot', '🦉☝️📜➡️🐠'], ['bubbles', '🐠😮✨ ...❓'], ['hoot', '🦉😩📜 hoo...']]),
  ex('hoot-bubbles-call', 'call', [['hoot', '🦉☝️📜❓'], ['bubbles', '🐠🤷🫧']], { actor: 'bubbles' }),
  ex('hoot-web-swap', 'webSwap', [['hoot', '🦉🔍👴❗'], ['web', 'Eh? Notes? What notes?'], ['hoot', '🦉📝🤨']], { actor: 'web' }),
  ex('hoot-pearl-history', 'idle', [['hoot', '🦉📜❓ 1937'], ['pearl', 'Yes, dear. I taught that rule.'], ['hoot', '🦉😮📝📝']]),
  ex('hoot-pearl-hello', 'greeting', [['hoot', '🦉🙇👵'], ['pearl', 'Evening, Professor. Cookie?']]),
  ex('hoot-cloudy-double', 'win', [['hoot', '🦉🧮💰💰'], ['cloudy', '💅💰✨']], { actor: 'cloudy' }),
  ex('hoot-cloudy-discard', 'discardJoker', [['hoot', '🦉🧮💎'], ['cloudy', '💅😌💰💰']], { actor: 'cloudy' }),
  ex('hoot-studies-jimothy', 'idle', [['hoot', '🦉🔍🦝'], ['jimothy', '🦝🔄👀'], ['hoot', '🦉📝🥹']]),
  ex('hoot-counts-barks', 'idle', [['archie', 'WOOF!'], ['hoot', '🦉📝📊'], ['archie', 'BORK BORK!']]),
  ex('hoot-leo-dog', 'idle', [['leo', '🦁👑'], ['hoot', '🦉📖☝️🐕'], ['leo', 'GRRR 🦁❗']]),

  // --- Captain Shell takes his time.
  ex('rhonda-shell-hurry', 'idle', [['rhonda', 'Shell! Clock is ticking!'], ['shell', '...🐢'], ['rhonda', 'I could have done four laps!']]),
  ex('rhonda-shell-wall', 'longWall', [['shell', '🐢🧱😌'], ['rhonda', 'A wall game? Seriously?'], ['shell', '🐢👍']]),
  ex('rhonda-shell-hello', 'greeting', [['rhonda', 'Shell, my man!'], ['shell', '🐢...👋'], ['rhonda', 'That was a wave, right?']]),
  ex('rhonda-shell-call', 'call', [['rhonda', 'Did Shell just CALL?!'], ['shell', '🐢😐🖐️']], { actor: 'shell' }),
  ex('shell-rhonda-call', 'call', [['shell', '🐢😵‍💫'], ['rhonda', 'Blink and you missed it!']], { actor: 'rhonda' }),
  ex('rhonda-shell-win', 'win', [['rhonda', 'Slow and steady. Ugh. Fine.'], ['shell', '🐢😌⏳']], { actor: 'shell' }),
  ex('shell-rhonda-win', 'win', [['shell', '🐢😑'], ['rhonda', 'Speed wins, Shell! WOOO!']], { actor: 'rhonda' }),
  ex('rhonda-shell-joker', 'jokerExchange', [['shell', '🐢😳'], ['rhonda', 'Gotcha! Too slow, Shell!']], { actor: 'rhonda' }),
  ex('pip-shell-wait', 'idle', [['pip', 'Go go go, Mister Shell!'], ['shell', '🐢...⏳'], ['pip', "I'll be seven by then."]]),
  ex('pearl-shell-nap', 'longWall', [['shell', '🐢⏳...'], ['pearl', 'Wake me when he plays.'], ['shell', '🐢💤']]),
  ex('leo-shell-hide', 'idle', [['leo', 'yip yip yip! ⚡'], ['shell', '🐢🫥🔒']]),
  ex('biscuit-shell-sniff', 'idle', [['biscuit', '🐶👃🐢'], ['shell', '🐢🔒'], ['biscuit', '🐶❓ arf?']]),
  ex('archie-herds-shell', 'idle', [['archie', '🐑➡️🐢 arf arf!'], ['shell', '🐢...⏳'], ['archie', '🐕😩']]),
  ex('shell-salutes-jimothy', 'idle', [['shell', '🐢🫡🦝'], ['jimothy', '🦝🫡✨']]),
  ex('cloudy-shell-wall', 'longWall', [['cloudy', '💅🥱'], ['shell', '🐢😌🧱']]),

  // --- Rhonda Rush, at speed.
  ex('rhonda-pip-race', 'idle', [['rhonda', 'Race you, kid!'], ['pip', 'I already won! Hehe!'], ['rhonda', 'How is she so fast?']]),
  ex('rhonda-pearl-shush', 'idle', [['rhonda', "WOOOO! Let's GO!"], ['pearl', 'Rhonda, dear. Volume.'], ['rhonda', 'Sorry, Pearl.']]),
  ex('rhonda-web-aid', 'idle', [['rhonda', 'Coming through, Web!'], ['web', 'Eeeee! My aid!']]),
  ex('rhonda-web-swap', 'webSwap', [['rhonda', 'Web! Penalty! I saw that!'], ['web', 'Eh? Penalty? For what?']], { actor: 'web' }),
  ex('rhonda-bubbles-race', 'idle', [['rhonda', 'Bubbles! Wheels buddy!'], ['bubbles', '🐠🛞🛞 blub!'], ['rhonda', 'Race you to the kitchen!']]),
  ex('biscuit-chases-rhonda', 'idle', [['rhonda', 'Catch me, pup!'], ['biscuit', '🐶💨 BORK!'], ['rhonda', 'Good chase, Biscuit!']]),
  ex('rhonda-leo-fistbump', 'idle', [['leo', '😤🎯'], ['rhonda', 'Fist bump, lion!'], ['leo', '🦁🤜🤛']]),
  ex('archie-herds-rhonda', 'idle', [['archie', '🐑➡️🛼 arf!'], ['rhonda', "Ha! Can't herd me, Archie!"], ['archie', '🐕😵‍💫']]),
  ex('rhonda-jimothy-spin', 'idle', [['rhonda', 'Spin move, Jimothy!'], ['jimothy', '🦝🔄🔄👀'], ['rhonda', 'Ha! Love this guy.']]),
  ex('rhonda-cloudy-fur', 'idle', [['rhonda', 'Coming through, Cloudy!'], ['cloudy', '🌪️☁️😱'], ['rhonda', 'Oops. Sorry about the hair!']]),
  ex('rhonda-takes-jimothy-joker', 'jokerExchange', [['jimothy', 'HISS 🃏😾'], ['rhonda', 'Sorry, buddy! Rules are rules!']], {
    actor: 'rhonda',
    target: 'jimothy',
  }),

  // --- Bubbles forgets.
  ex('bubbles-pip-which', 'idle', [['bubbles', '🐠❓🀄'], ['pip', 'The green ones, Bubbles!'], ['bubbles', '🐠😮✨ blub!']]),
  ex('bubbles-pearl-intro', 'idle', [['bubbles', '🐠👋 bloop?'], ['pearl', 'We have met, dear. Twice.'], ['bubbles', '🐠👋 bloop? ✨']]),
  ex('biscuit-bubbles-lick', 'idle', [['biscuit', '🐶👀🐠'], ['bubbles', '🫧🫧'], ['biscuit', '🐶👅🫧']]),
  ex('bubbles-web-eh', 'idle', [['web', 'Eh?'], ['bubbles', '🐠❓ blub?'], ['web', 'EH? Speak up, fish!']]),
  ex('jimothy-bubbles-rinse', 'idle', [['jimothy', '🦝🧼🃏➡️🫧'], ['bubbles', '🐠😲🫧'], ['jimothy', '🦝✨🃏✨']]),
  ex('leo-bubbles-unbothered', 'idle', [['leo', '🦁😤 grrr'], ['bubbles', '🐠😊🫧'], ['leo', '🦁❓']]),
  ex('archie-herds-bubbles', 'idle', [['archie', '🐑➡️🐠🛞'], ['bubbles', '🛞🛞🌀 blub!']]),
  ex('bubbles-cloudy-again', 'idle', [['bubbles', '🐠❓☁️'], ['cloudy', '💅☁️👑'], ['bubbles', '🐠👋 bloop?']]),
  ex('bubbles-shell-slow', 'idle', [['bubbles', '🐠🌀🌀🌀'], ['shell', '🐢⏳'], ['bubbles', '🐠❓ blub?']]),

  // --- Everybody adores Jimothy.
  ex('pip-jimothy-eee', 'idle', [['pip', 'Jimothy! Look at me!'], ['jimothy', '🦝🔄✨'], ['pip', 'He looked! EEEE!']]),
  ex('pip-jimothy-hello', 'greeting', [['pip', 'Hi, Jimothy! Hi!'], ['jimothy', '🦝👋✨']]),
  ex('pearl-jimothy-cookie', 'idle', [['pearl', 'A cookie for you, Jimothy.'], ['jimothy', '🦝🧼🍪✨'], ['pearl', 'He washed it! Ha!']]),
  ex('biscuit-jimothy-friends', 'idle', [['biscuit', '🐶💛🦝 wag wag'], ['jimothy', '🦝🤲✨'], ['biscuit', 'BORK! 🎉']]),
  ex('cloudy-melts-jimothy', 'idle', [['cloudy', '💅🙄🦝'], ['jimothy', '🦝🔄👀✨'], ['cloudy', '...🥹💅']]),
  ex('archie-herds-jimothy', 'idle', [['archie', '🐑➡️🦝 arf!'], ['jimothy', '🦝🔄🔄'], ['archie', '🐕🥰']]),
  ex('leo-melts-jimothy', 'idle', [['leo', '🦁😤🦝'], ['jimothy', '🦝👀'], ['leo', '🦁🥹 yip.']]),
  ex('web-tries-jimothy', 'idle', [['web', 'Psst. Trade you a butterscotch.'], ['jimothy', 'HISS 🃏🔒'], ['web', 'Worth a shot.']]),
  ex('praise-jimothy', 'win', [['pip', 'Jimothy won! Praise him!'], ['gary', 'Praise Jimothy.']], { actor: 'jimothy' }),
  ex('cloudy-jimothy-win', 'win', [['cloudy', '💅🃏🃏🃏🙄'], ['jimothy', '🦝🃏✨😊']], { actor: 'jimothy' }),
  ex('jimothy-cloudy-joker', 'discardJoker', [['jimothy', '🦝😱🃏🤲'], ['cloudy', '💅👋🃏'], ['jimothy', '🦝🥺']], {
    actor: 'cloudy',
  }),
  ex('pip-jimothy-robbed', 'jokerExchange', [['jimothy', '🦝😭🃏'], ['pip', "Aww! Don't cry, Jimothy!"]], { target: 'jimothy' }),

  // --- Little Pip and friends.
  ex('pip-biscuit-bow', 'idle', [['pip', 'Biscuit! Good boy!'], ['biscuit', '👅💛 wag wag'], ['pip', 'I gave him a bow!']]),
  ex('biscuit-pip-hello', 'greeting', [['biscuit', '🐶💛👧 Arf!'], ['pip', 'Hi, puppy!']]),
  ex('pip-archie-pirate', 'idle', [['pip', 'ARRR! I am a pirate!'], ['archie', '🏴‍☠️🐕 ARRRF!'], ['pip', 'Captain Archie!']]),
  ex('pip-leo-giggle', 'idle', [['leo', '🦁😤 grrr'], ['pip', 'You are so cute, Leo!'], ['leo', '🦁😳...😊']]),
  ex('pip-cloudy-bow', 'idle', [['pip', 'A bow for you, Cloudy!'], ['cloudy', '💅😌✨'], ['pip', 'So fluffy!']]),
  ex('web-pip-coin', 'idle', [['web', "What's that behind your ear?"], ['pip', 'A coin! Magic!'], ['web', 'Heh. Never ask a magician.']]),
  ex('web-pip-candy', 'webSwap', [['pip', 'I saw that, Mister Web.'], ['web', 'Butterscotch? Our secret.'], ['pip', 'My lips are zipped.']], { actor: 'web' }),

  // --- Web and the rest.
  ex('web-archie-off', 'idle', [['archie', 'WOOF WOOF!'], ['web', 'Click. Ahh, silence.'], ['archie', '🐕😑']]),
  ex('web-leo-off', 'idle', [['leo', 'YIP YIP YIP!'], ['web', 'Off it goes. Heh.']]),
  ex('web-shell-locked', 'idle', [['web', 'Psst, Shell. Wanna trade?'], ['shell', '🐢🔒🀄'], ['web', 'Tough crowd.']]),
  ex('web-cloudy-joker', 'idle', [['web', 'Want a joker, Cloudy? Heh.'], ['cloudy', '🤢💅🚫']]),
  ex('biscuit-sniffs-web', 'webSwap', [['biscuit', '🐶👃👴❗'], ['web', 'Shh. Here, have a treat.'], ['biscuit', '🐶😋💛']], { actor: 'web' }),
  ex('archie-barks-web', 'webSwap', [['archie', 'BORK! 👴🤏'], ['web', 'Eh? Bark? Heard nothing.']], { actor: 'web' }),
  ex('shell-web-swap', 'webSwap', [['shell', '🐢🔒🀄❓'], ['web', 'Who, me? Never.']], { actor: 'web' }),

  // --- Odds and ends.
  ex('pearl-eyes-cloudy', 'idle', [['cloudy', '💅☁️✨'], ['pearl', 'That fur would knit up lovely.'], ['cloudy', '😱🙅‍♀️']]),
  ex('pearl-tames-leo', 'idle', [['leo', '🦁😤💪'], ['pearl', 'Leo. Sit.'], ['leo', '🐕😇🪑']]),
  ex('archie-wakes-pearl', 'idle', [['archie', 'WOOF!'], ['pearl', 'Goodness! I am awake!'], ['archie', '🐕😇']]),
  ex('pearl-shushes-archie', 'idle', [['archie', 'BORK BORK!'], ['pearl', 'Archie. Hush.'], ['archie', '🐕🤐']]),
  ex('pearl-biscuit-cookie', 'idle', [['biscuit', '🐶🥺🍪'], ['pearl', "Here. Don't tell anyone."], ['biscuit', '🐶💛 wag wag wag']]),
  ex('hoot-biscuit-fetch', 'idle', [['hoot', '🦉☝️📜'], ['biscuit', '🐶👀📜🦴❓'], ['hoot', '🦉😱📜💨']]),
  // --- The newcomers. Every newcomer has banter with everyone (a test checks every pair).
  // The Troll and Comrade Lenin are Fremont neighbors.
  ex('lin-troll-lenin-park', 'idle', [['troll', '🧌👋🗿'], ['lenin', '🗿✊🧌'], ['lin', '这是牌桌还是公园？']]),
  ex('hoot-fremont-history', 'longWall', [['hoot', '🦉📜🧌🗿'], ['troll', '🧌📸🙄🙄'], ['lenin', '🗿📜✊✊']]),
  ex('troll-lenin-neighbors', 'idle', [['troll', '🧌🌉➡️🗿'], ['lenin', '🗿👋🧌🌧️']]),
  ex('troll-lenin-tourists', 'longWall', [['lenin', '🗿📸📸🙄'], ['troll', '🧌📸📸📸😩']]),
  ex('lin-kapow-call', 'call', [['lin', '英雄也抢牌？'], ['kapow', 'Justice takes what it needs! ⚡'], ['bigfoot', '👣🤭']], {
    actor: 'kapow',
  }),
  ex('lin-frazzle-ike-doctors', 'idle', [
    ['frazzle', 'Ike, I sense she resents us. 🧠'],
    ['ike', 'Fascinating! How can you tell?'],
    ['lin', '两个博士，一个都不会打。'],
  ]),
  ex('lin-vizige-copy', 'call', [['lin', '学我？你学不会。'], ['vizige', 'Am I you now? 🀄']], { actor: 'vizige' }),
  ex('vizige-lin-hoot', 'idle', [['vizige', 'Who am I? Who? 🤔'], ['hoot', '🦉📚🔍📄'], ['lin', '你是谁？问你自己。']]),
  ex('hoot-studies-bigfoot', 'idle', [['hoot', '🦉🔍👣'], ['bigfoot', '👣🫥🌲'], ['kapow', 'The Professor seeks the legend! 🦇']]),
  ex('hoot-frazzle-ike-faculty', 'idle', [
    ['ike', 'Professor! Colleague! Hello!'],
    ['hoot', '🦉🙇📚'],
    ['frazzle', 'A faculty meeting. How dreary. 🍷'],
  ]),
  ex('ike-hypothesis-hoot', 'win', [['hoot', '🦉📝✔️👏'], ['ike', 'Hypothesis confirmed, Professor!']], { actor: 'ike' }),
  ex('gary-bigfoot-vizige-hello', 'greeting', [
    ['gary', 'Welcome, you two. Glad you came.'],
    ['vizige', 'Who am I? Who is he? 👣'],
    ['bigfoot', '👣🫣👋'],
  ]),
  ex('gary-frazzle-lenin', 'idle', [['frazzle', 'Gary, the statue is judging me. 🛋️'], ['gary', "I think that's just his face."], ['lenin', '🗿😐']]),
  ex('gary-ike-kapow-win', 'win', [
    ['kapow', 'A victory for science! ⚡'],
    ['ike', 'Thank you! Peer review agrees!'],
    ['gary', 'Well done, Ike. Truly.'],
  ], { actor: 'ike' }),
  ex('gary-troll-selfpick', 'win', [['gary', 'He never called once. Not once.'], ['troll', '🧌😏🪨']], { actor: 'troll' }),
  ex('kapow-saves-gary', 'idle', [['kapow', 'Fear not, Gary! I am here! ⚡'], ['gary', 'Thanks. I was fine, though.']]),
  ex('troll-gary-pip-hello', 'greeting', [['pip', 'A real troll! Hi!'], ['troll', '🧌👋👧'], ['gary', 'Welcome. Mind the lamp. It hangs low.']]),
  ex('pip-bigfoot-photo', 'idle', [['pip', 'Bigfoot! Can I take your picture?'], ['bigfoot', '👣🙈📸'], ['vizige', 'Me too? Who am I? 📸']]),
  ex('pip-lenin-lights', 'idle', [['pip', 'Mister Statue has lights on!'], ['lenin', '🗿🎄✨✨'], ['frazzle', 'How festive. And how gaudy. 🍷']]),
  ex('pip-ike-kapow-call', 'call', [
    ['ike', 'How did she see that? Data!'],
    ['kapow', 'The child is a superhero! ⚡'],
    ['pip', 'Hehe! I have super eyes!'],
  ], { actor: 'pip' }),
  ex('rhonda-troll-statue', 'idle', [['rhonda', 'Troll, you ever move? At all?'], ['troll', '🧌😑🪨'], ['frazzle', 'A deep fear of change. 🧠']]),
  ex('rhonda-ike-vizige-call', 'call', [
    ['ike', 'Rhonda! What reaction time!'],
    ['vizige', 'Who is she?! 💨'],
    ['rhonda', 'Nobody is that fast, kid!'],
  ], { actor: 'rhonda' }),
  ex('rhonda-kapow-lenin', 'idle', [['kapow', 'Rhonda! A fellow crusader! ⚡'], ['rhonda', 'Ha! Wanna race, Captain?'], ['lenin', '🗿🚫🏃']]),
  ex('bigfoot-rhonda-cloudy', 'idle', [['rhonda', 'Was that Bigfoot? Blink and gone!'], ['cloudy', '💅👀👣'], ['bigfoot', '👣🫥🌫️']]),
  ex('cloudy-frazzle-troll-moss', 'idle', [
    ['cloudy', '💅🤢🧌🍄'],
    ['troll', '🧌😤🍄'],
    ['frazzle', 'Cloudy, that is a moss aversion. 🧠'],
  ]),
  ex('cloudy-ike-vizige-joker', 'discardJoker', [
    ['ike', 'Jokerless again! Bold method!'],
    ['vizige', 'Who are you, really? 🃏'],
    ['cloudy', '💅😌🃏🗑️'],
  ], { actor: 'cloudy' }),
  ex('cloudy-kapow-lenin', 'idle', [['kapow', 'Cloudy! Your fur is legendary! 🦇'], ['cloudy', '💅😌✨✨'], ['lenin', '🗿🙄']]),
  ex('web-ike-bigfoot-swap', 'webSwap', [
    ['ike', 'Web! A tile just teleported!'],
    ['bigfoot', '👣🫣🔄'],
    ['web', 'Eh? Teleported? Science. Heh.'],
  ], { actor: 'web' }),
  ex('web-kapow-troll-swap', 'webSwap', [['kapow', 'I saw that, Web! Villainy! ⚡'], ['web', 'Eh? Villain? Speak up!'], ['troll', '🧌📸👴']], {
    actor: 'web',
  }),
  ex('web-lenin-vizige', 'idle', [['web', 'Who are you two, now?'], ['vizige', 'Who are YOU? 🤨'], ['lenin', '🗿🤷']]),
  ex('frazzle-web-jimothy', 'idle', [
    ['frazzle', 'Web, why is your sleeve moving? 🧠'],
    ['web', 'Eh? Raccoon in there, maybe.'],
    ['jimothy', '🦝🔄👴'],
  ]),
  ex('jimothy-ike-bigfoot', 'idle', [['ike', 'Jimothy! Bigfoot! Wildlife night!'], ['jimothy', '🦝👋👣'], ['bigfoot', '👣🤝🦝🌲']]),
  ex('jimothy-kapow-troll-joker', 'jokerExchange', [['kapow', 'Jimothy! Joker justice! ⚡'], ['troll', '🧌🫢🃏'], ['jimothy', '🦝🃏✨🙏']], {
    actor: 'jimothy',
  }),
  ex('jimothy-lenin-pigeon', 'idle', [['lenin', '🗿🕊️🕊️'], ['jimothy', '🦝👀🕊️'], ['vizige', 'Who are they? 🕊️']]),
  ex('pearl-kapow-frazzle', 'idle', [
    ['kapow', 'Madam Pearl! At your service! 🦇'],
    ['frazzle', 'Pearl, you have marvelous poise. 🧠'],
    ['pearl', 'Thank you, boys. Cookie?'],
  ]),
  ex('pearl-lenin-bigfoot-nap', 'longWall', [['pearl', 'I may just nap a little.'], ['lenin', '🗿💤'], ['bigfoot', '👣🌲💤']]),
  ex('pearl-vizige-troll', 'greeting', [['pearl', 'You two are new here, dears?'], ['vizige', 'Who am I? Who are we? 🧱'], ['troll', '🧌🙇👵']]),
  ex('ike-pearl-shell', 'longWall', [['ike', 'Fun fact: tortoises can live a century!'], ['pearl', 'So can I, dear.'], ['shell', '🐢🤝👵']]),
  ex('shell-kapow-call', 'call', [['shell', '🐢😳⚡'], ['frazzle', 'Such impulsivity, Captain. 🧠'], ['kapow', 'Heroes do not wait! ⚡']], {
    actor: 'kapow',
  }),
  ex('shell-lenin-bigfoot-patience', 'longWall', [['shell', '🐢⏳🧱'], ['lenin', '🗿📜⏳⏳'], ['bigfoot', '👣🌲⏳']]),
  ex('shell-vizige-troll-stone', 'idle', [['troll', '🧌🪨🤝🐢'], ['shell', '🐢🫡🪨'], ['vizige', 'Who am I? Me too? 🪨']]),
  ex('archie-pigeon-lenin', 'idle', [['archie', 'WOOF! 🕊️❗'], ['lenin', '🗿🕊️💨'], ['ike', 'Archie! You scattered the pigeons!']]),
  ex('archie-vizige-frazzle', 'idle', [['archie', '🐕🤨📄 arf?'], ['vizige', 'Am I you? 🐕'], ['frazzle', 'An identity crisis. Delicious. 🧠']]),
  ex('archie-herds-troll-bigfoot', 'idle', [['archie', '🐑➡️🧌👣 arf arf!'], ['troll', '🧌🪨🚫🐑'], ['bigfoot', '👣🏃🌲']]),
  ex('kapow-archie-bubbles', 'idle', [['kapow', 'My sidekicks! Assemble! ⚡'], ['archie', 'WOOF! 🦸'], ['bubbles', '🐠🫡🫧']]),
  ex('bubbles-ike-lenin', 'idle', [['ike', 'Fun fact: goldfish remember for months!'], ['bubbles', '🐠❓🫧... 👋 bloop?'], ['lenin', '🗿📜🐠']]),
  ex('bubbles-vizige-forget', 'idle', [
    ['bubbles', '🐠👋❓ bloop?'],
    ['vizige', 'Who am I? Who are you? 🐠'],
    ['frazzle', 'Neither of you knows. Fascinating. 🧠'],
  ]),
  ex('bubbles-troll-bigfoot', 'idle', [['bubbles', '🐠🛞➡️🌉'], ['troll', '🧌🚫🌉🐠'], ['bigfoot', '👣🫣🐠']]),
  ex('biscuit-kapow-cape', 'idle', [['biscuit', '🐶👀🦸 Arf!'], ['kapow', 'Yes, Biscuit! A cape! 🦇'], ['vizige', 'Who am I? Me? ⚡']]),
  ex('biscuit-troll-ike', 'idle', [['biscuit', '🐶👃🧌'], ['troll', '🧌😐🐶'], ['ike', 'Biscuit is sniffing granite! Science!']]),
  ex('biscuit-bigfoot-frazzle', 'idle', [
    ['biscuit', '🐶💛👣 wag wag'],
    ['bigfoot', '👣🥹🐶'],
    ['frazzle', 'Unconditional love. How unsettling. 🧠'],
  ]),
  ex('lenin-biscuit-leo', 'idle', [['biscuit', '🐶🐾🗿'], ['leo', '🦁👀🗿 grrr'], ['lenin', '🗿🕊️😑😑']]),
  ex('leo-kapow-lion', 'idle', [['leo', '🦁😤💪✨'], ['kapow', 'A mighty lion! Sidekick? ⚡'], ['vizige', 'Who are you, really? 🦁']]),
  ex('leo-troll-ike', 'idle', [['leo', '🦁👀🧌'], ['troll', '🧌🙄🦁'], ['ike', 'Leo, please! The troll is a landmark!']]),
  ex('leo-bigfoot-frazzle', 'idle', [['leo', '🦁😤👣'], ['bigfoot', '👣🤷🌲'], ['frazzle', 'Leo, that is overcompensation. 🧠']]),
]

/** What Gary calls each of them. */
export const GARY_NAMES: Record<CharacterId, string> = {
  biscuit: 'Biscuit',
  bubbles: 'Bubbles',
  hoot: 'Professor',
  web: 'Web',
  gary: 'Gary',
  rhonda: 'Rhonda',
  jimothy: 'Jimothy',
  lin: 'Grandmaster',
  cloudy: 'Cloudy',
  shell: 'Captain',
  pearl: 'Pearl',
  pip: 'Pip',
  archie: 'Archie',
  leo: 'Leo',
  vizige: 'Vizige',
  troll: 'Mr. Troll',
  bigfoot: 'Mr. Bigfoot',
  frazzle: 'Doctor',
  ike: 'Ike',
  kapow: 'Captain Kapow',
  lenin: 'Comrade',
}

/**
 * Gary being polite to someone in particular; {name} becomes GARY_NAMES[them]. For idle,
 * greeting and longWall he picks anyone seated; for call and win, whoever did it; for
 * jokerExchange, whoever just took his joker. They answer with a THANKS_REPLIES line.
 */
export const GARY_TO: Partial<Record<BanterEvent, string[]>> = {
  greeting: ['Good to see you, {name}.', '{name}! Glad you could make it.', 'Evening, {name}.'],
  idle: [
    'How are you doing, {name}?',
    'Can I get you anything, {name}?',
    'Having a good night, {name}?',
    'You look great tonight, {name}.',
  ],
  call: ['Nice call, {name}.', 'Good eye, {name}.', 'Oh, well spotted, {name}.'],
  win: ['Well played, {name}.', 'Congratulations, {name}. Really.'],
  longWall: ['Hanging in there, {name}?', 'Long one, huh, {name}?'],
  jokerExchange: ['That was my joker, {name}. Fair play.', 'Good swap, {name}. No hard feelings.'],
}

/** How each of them answers Gary's niceness. Lin's is not nice. */
export const THANKS_REPLIES: Record<Exclude<CharacterId, 'gary'>, string[]> = {
  biscuit: ['wag wag 💛', '👅💛 Arf!', '🐶🥰'],
  bubbles: ['🫧😊', 'blub? 💛', '🐠❓... 🫧😊'],
  hoot: ['🦉😊📚', 'hoo hoo 🎓', '🦉🙇'],
  web: ['Eh? Thanks, sonny.', 'Speak up! ...Oh. Thanks.', 'Nice of you. Watch your rack.'],
  rhonda: ['Thanks, Gar! Love ya!', 'Aw, shucks. Keep up.', 'You too, polo man!'],
  jimothy: ['🦝✨🙏', 'chitter! 💛', '🦝🔄😊'],
  lin: ['废话。', '还用你说？', '嗯。', '少拍马屁。'],
  cloudy: ['💅😌✨', '☁️👑 hmph~', '😌💕'],
  shell: ['🐢🫡', '...🐢👍', '⛑️😊'],
  pearl: ['Thank you, dear.', 'Such a nice boy.', 'Mm-hm. Cookie?'],
  pip: ['Thank you, Mister Gary!', 'Hehe. You too!', 'Want a sip? Okay, no.'],
  archie: ['WOOF! 💙', '🐕💙 arf!', '🏴‍☠️😊'],
  leo: ['🦁😤👍', 'yip! 💪', '😌🦁'],
  vizige: ['Who, me? 🥹', 'Am I? Who am I? 😊', 'Me? You too. 💛'],
  troll: ['🧌😊', '🧌🫡', '🧌☺️🌉'],
  bigfoot: ['👣😊', '👣🫣💛', '👣🤝'],
  frazzle: ['How kind. Truly. 🍷', 'I appreciate the validation. 🛋️', 'Thank you, Gary. Noted. 🧠'],
  ike: ['Thanks, Gary! Science thanks you!', 'Aw! Positive feedback!', 'Delightful! Thank you!'],
  kapow: ['Thank you, citizen! 🦇', 'Gary, you are a true hero! ⚡', 'Rock on, Gary! 🎸'],
  lenin: ['🗿🤝', '🗿✊😊', '🗿🫡'],
}

/** How each of them answers one of Lin's LIN_TAUNTS. Gary takes it as a compliment. */
export const TAUNT_COMEBACKS: Record<Exclude<CharacterId, 'lin'>, string[]> = {
  biscuit: ['🐶💛🀄 wag wag', '🐶🥺', '🦴➡️🀄'],
  bubbles: ['🐠❓🫧', 'blub? 😊', '🫧🫧🫧'],
  hoot: ['🦉😤📚', 'hoo?! ☝️📜', '🦉📝❌'],
  web: ['Eh? Louder, lady!', "Can't hear you. Lovely, though.", 'Heh. Whatever you said, same.'],
  gary: [
    'Thank you? I think?',
    "I'm going to take that as a compliment.",
    "I don't know what that means, but okay.",
    'Same to you, Grandmaster!',
  ],
  rhonda: ['Ooh, spicy! Love it!', 'Say it on the track!', 'Whatever! Rematch!'],
  jimothy: ['🦝🃏🔒', '🦝😾', 'HISS 🃏'],
  cloudy: ['💅🙄', '👑😒', 'hmph ☁️'],
  shell: ['🐢🔒', '...😐', '🐢🫥'],
  pearl: ["Mm-hm. That's nice, dear.", 'Language, young lady.', 'I was rude in 1937, too.'],
  pip: ['I know that was a mean one!', 'Hehe! Say it again!', 'Rude! ...What did she say?'],
  archie: ['WOOF! 🀄', 'grrr 🐕', 'BORK BORK!'],
  leo: ['GRRR 🦁', 'YIP! 😤', '🦁😤🫵'],
  vizige: ['Who are you? 😠', 'Who am I to you? 🤨', 'Me? Who? 😶'],
  troll: ['🧌😤', '🧌🙄🌉', '🧌🪨🫵'],
  bigfoot: ['👣🫥', '👣😶🌫️', '👣🙉'],
  frazzle: ['Hostility. Classic deflection. 🧠', 'Let us unpack that. 🛋️', 'Charming. More wine? 🍷'],
  ike: ['I do not speak Mandarin. Yet!', 'Interesting tone! Noted!', 'I sense hostility. Fascinating!'],
  kapow: ['Villainous words! ⚡', 'Your taunts cannot hurt me! 🦇', 'Rock and roll, Grandmaster! 🎸'],
  lenin: ['🗿😐📜', '🗿✊🫵', '🗿🙄📜'],
}

/** Everyone adores Jimothy (when he calls, takes a joker or wins). Even Lin, grudgingly. */
export const JIMOTHY_FANS: Record<Exclude<CharacterId, 'jimothy'>, string[]> = {
  biscuit: ['🐶💛🦝', 'BORK! 🦝🎉', 'wag wag 🦝'],
  bubbles: ['🐠😍🦝', '🫧🦝🫧✨', 'blub! 💛'],
  hoot: ['🦉😍📝', 'hoo! 🦝✨', '🦉👏🦝'],
  web: ['Look at that little guy!', 'Heh! He takes after me.', 'Good boy, Jimothy!'],
  gary: ['Look at him go.', 'I would die for him.', "That's our guy.", 'Praise Jimothy.'],
  rhonda: ['JIMOTHY! YES!', 'Go, Jimothy, go!', 'That raccoon can jam!'],
  lin: ['……还挺可爱。', '哼，算你厉害。', '小偷，干得好。'],
  cloudy: ['💅🥹🦝', '☁️💕', '...😌💕'],
  shell: ['🐢🫡🦝', '...🥹', '⛑️👏'],
  pearl: ['Oh, what a darling.', 'Bless his heart.', 'A cookie for Jimothy!'],
  pip: ['EEEE! Jimothy!', 'I love you, Jimothy!', 'Jimothy is my favorite!'],
  archie: ['WOOF! 🦝💙', '🐕🥰🦝', 'arf arf! 🦝'],
  leo: ['🦁🥹', 'yip! 🦝', '😤...🥹'],
  vizige: ['Who is that? 🥹🦝', 'Am I him? 🦝✨', 'Who? Him! 🦝💛'],
  troll: ['🧌🥹🦝', '🧌👏🦝', '🧌😊🦝🌉'],
  bigfoot: ['👣🥹🦝', '👣🦝🤝', '👣😍🦝'],
  frazzle: ['Utterly adorable. Clinically. 🧠', 'That raccoon is well adjusted. 🛋️', 'Bravo, Jimothy. 🍷'],
  ike: ['Jimothy! A marvel of nature!', 'Fascinating creature! Go, Jimothy!', 'Ten out of ten, Jimothy!'],
  kapow: ['Jimothy! A true hero! ⚡', 'Rock on, little bandit! 🎸', 'Masked, like me! 🦇'],
  lenin: ['🗿🥹🦝', '🗿✊🦝', '🗿👏🦝'],
}

/** Jimothy basking in it. */
export const JIMOTHY_BASKS: string[] = ['🦝✨🙏', '🦝🔄😊', 'chitter! ✨', '🦝💛']

// ---------------------------------------------------------------------------------------------
// Reactions to the dogs: Archie barking, Leo getting distracted (the cushion, the table leg).
// ---------------------------------------------------------------------------------------------

export type Dog = 'archie' | 'leo'

/** Three tiers: mild (the first time or two), annoyed (3rd and 4th), fed up (5th on). */
export type DogTiers = [mild: string[], annoyed: string[], fedUp: string[]]

/**
 * Everyone's reaction, by dog and by how often it has happened this game. The dog's own entry
 * is how he takes being reacted to (not well, and not sorry). Lin's lines: docs/lin-lines.md.
 */
export const DOG_REACTIONS: Record<Dog, Record<CharacterId, DogTiers>> = {
  archie: {
    biscuit: [
      ['🐶👂❓', 'arf? 🐶', '🐶🌀 wag'],
      ['BORK! 🐶📣', 'arf arf! 🐶🐕', '🐶❓🐿️'],
      ['BORK BORK BORK! 🎉', 'awoooo! 🐶🎶', '🐶🙉 arf...'],
    ],
    bubbles: [
      ['🐠😮🫧', '🫧❓', 'blub? 👂'],
      ['🐠😖🫧', '🫧🌊🫧 glub!', '🐠🙉'],
      ['🐠💢🫧🫧', 'BLUB!! 😤', '🫧🌊🌊🌊'],
    ],
    hoot: [
      ['🦉👂📖', 'hoo? 🤨', '🦉📝'],
      ['🦉📝➕1️⃣', 'ahem. 🤫', '🦉😤📚'],
      ['🦉📊📈😩', 'HOO! 🤫🤫🤫', '🦉📚💥🙉'],
    ],
    web: [
      ['Eh? Was that the door?', 'Did somebody bark?', 'Heh. Good dog.'],
      ['Turn that dog down!', "My hearing aid's whistling again.", 'What? WHAT? Oh, the dog.'],
      ['Hearing aid: off. Ahh.', "I'm turning myself off.", 'Somebody hush the pirate!'],
    ],
    gary: [
      ['Archie. Inside voice.', 'Yes, Archie. We all heard you.', 'Good bark, buddy.', 'Squirrel? Or something else?'],
      [
        'Archie. Buddy. Inside voice.',
        "That's a lot of barking, pal.",
        "There's no one at the door, Archie.",
        'Is he close, or was it a squirrel?',
      ],
      [
        'Archie. I am begging you.',
        "I've stopped counting, Archie.",
        'Every bark. Every single tile.',
        "I can't hear myself think, Archie.",
      ],
    ],
    rhonda: [
      ['Ha! Love the energy!', 'Woo! Go, Archie!', 'Bark it out, buddy!'],
      ['Okay, Archie, easy.', 'Yellow card, pup.', "Dude. I can't hear the tiles."],
      ['Penalty box, Archie!', 'ARCHIE! Two minutes!', "That's a major, pup!"],
    ],
    jimothy: [
      ['🦝🔄👀', '🦝😮', 'chrr? 🐕'],
      ['🦝🙉', '🦝😾🔊', 'chitter! 😤'],
      ['HISS 🙉', '🦝🃏🔒🙉', '🦝😾😾'],
    ],
    lin: [
      ['叫什么叫？', '吵死了！', '又叫？'],
      ['要叫出去叫！', '别叫了！听牌了是吧？', '安静点行不行？'],
      ['我耳朵要聋了！', '谁把这狗带来的？', '再叫，我就走了！', '够了！够了！够了！'],
    ],
    cloudy: [
      ['💅🙄', 'hmph 🐕', '☁️🤨'],
      ['💅🙉', '☁️😤🔊', 'HMPH 💢'],
      ['💅🚪👋', '☁️⛈️⛈️ HMPH', 'AWOO!! 💢🙉'],
    ],
    shell: [
      ['🐢😐', '...👂', '🐢⏳🐕'],
      ['🐢🙉', '🐢😑🔊', '...😤'],
      ['🐢🔒🔒', '🐢🫥🙉', '...🫠🐢'],
    ],
    pearl: [
      ['Mm? Who barked?', 'Oh, hello, Archie.', 'Hm. A squirrel, dear?'],
      ['Archie. Hush, now.', 'I was having a lovely nap.', 'Goodness, that dog.'],
      ['ARCHIE. Quiet.', 'I have survived worse. Barely.', 'Somebody fetch his treats. Now.'],
    ],
    pip: [
      ['Hi, Archie!', 'Woof woof! Hehe!', 'Archie is talking!'],
      ['Archie, shhh!', 'Too loud, Archie!', 'My ears are ringing!'],
      ['Archie! Use your whisper!', "I'm covering my ears!", 'Archie, please! Pretty please!'],
    ],
    archie: [
      ['🐕😇', 'woof? 😇', '🏴‍☠️🤷'],
      ['🐕😇🦋', 'arf... 🐿️❗', '🐕🤐... WOOF!'],
      ['🐕😔 arf...', '🐕🤐', '🐕😇 ...BORK!'],
    ],
    leo: [
      ['yip? 🐕', '🦁👂', '😤 grrr'],
      ['YIP YIP! 🐕', 'grrr 🙉', '🦁📣 YIP!'],
      ['🦁😤 YIP YIP YIP!', '🦁🙉 grrr', 'GRRRR 🐕🔊'],
    ],
    vizige: [
      ['Who is that? 🔊', 'Who is it? 🐕', 'Is that you? 🔊'],
      ['Who am I? 🙉', 'Is it you again? 🔊', 'Still you? 🐕'],
      ['WHO IS THAT?! 🔊🔊', 'Who am I? NOT THAT! 🙉', 'Who are you?! 🐕💢'],
    ],
    troll: [
      ['🧌👂🐕', '🧌🤨🔊', '🧌😐🐕'],
      ['🧌🙉', '🧌😤🔊', '🧌🌉🙉'],
      ['🧌😡🔊🔊', '🧌🪨🙉🙉', '🧌🌉🏃'],
    ],
    bigfoot: [
      ['👣👂', '👣🫣🔊', '👣🌲🐕'],
      ['👣🙉', '👣😖🔊', '👣🌫️🙉'],
      ['👣🏃🌲', '👣🙉🙉', '👣😫🔊🔊'],
    ],
    frazzle: [
      ['Ah. Barking. Fascinating. 🧠', 'A cry for attention. 🛋️', 'Is this a call-in? 📻'],
      ['Archie, we need to talk. 🛋️', 'A classic compulsion. 🧠', 'My wine is trembling. 🍷'],
      ['I am a professional. I am fine. 🍷', 'Off the air! Off the air! 📻', 'Archie, this session is OVER. 🛋️'],
    ],
    ike: [
      ['Woof! Fascinating acoustics!', 'Archie! What a set of lungs!', 'Ooh! Measurable volume!'],
      ['Okay, Archie! Noted!', 'Let me measure that... loud.', 'Hypothesis: squirrel.'],
      ['My ears! The data! Ruined!', 'Archie, peer review says STOP!', 'Earplugs! Where are my earplugs?'],
    ],
    kapow: [
      ['A bark! Is someone in danger? ⚡', 'Archie! Sidekick material! 🦇', 'What is it, boy? 🦇'],
      ['Archie! Stand down! ⚡', 'Even heroes need quiet. 🎸', 'Archie, use your sidekick voice. 🦇'],
      ['Archie! This is not a rock concert! 🎸', 'My cape is vibrating! ⚡', 'Archie! I beg you, citizen! 🦇'],
    ],
    lenin: [
      ['🗿👂🐕', '🗿🤨🔊', '🗿🕊️💨💨'],
      ['🗿🙉', '🗿😤🔊', '🗿📜🙉'],
      ['🗿😡🔊🔊', '🗿✊🙉', '🗿🕊️🕊️💨'],
    ],
  },

  leo: {
    biscuit: [
      ['🐶❓🛋️', 'arf? 🐾👀', '🐶🤔'],
      ['🐶🎾➡️🦁', '🐶❓❓ arf?', '🐶👀🪑'],
      ['🐶🎾🎾🎾 Arf!', '🐶🙈', 'awoo? 🐶😳'],
    ],
    bubbles: [
      ['🐠👀🫧', '🫧😶🫧', 'blub...? 🙈'],
      ['🐠😳🫧', '🫧🙈🫧', '🐠❓🪑'],
      ['🐠😮❓ blub?!', '🫧😲🫧', '🐠👀... 🫧❗'],
    ],
    hoot: [
      ['🦉😳📚', 'ahem. 🧐', '📖⬆️🦉 hoo...'],
      ['🦉📖🙈', 'AHEM. 🧐', '🦉📝🐕❌'],
      ['🦉📚🙈🙈', 'HOO!! 😤', '🦉📖⬆️⬆️ hoo...'],
    ],
    web: [
      ['Heh. Kids these days.', 'Eh? Is he dancing?', "I didn't see that. Heh."],
      ['Somebody hose him down.', "I'm not looking. Heh.", 'Again? Ha!'],
      ['Leo, have some dignity.', "I'm turning off my glasses.", 'That dog needs a lawyer.'],
    ],
    gary: [
      ["Oh no. He's doing the thing again.", 'Leo. We talked about this.', 'Leo! Not the table!', "I'm just going to look at my tiles."],
      [
        'Leo. The table leg did nothing to you.',
        "That was my cushion. It's fine. Keep it.",
        'Again? Okay. Eyes on my tiles.',
        "Leo, please. There's a child here.",
      ],
      ['LEO. NOT. THE. TABLE.', "I'm getting the spray bottle.", 'We cannot keep doing this, Leo.', "I'm going to need a new cushion."],
    ],
    rhonda: [
      ['Leo! Penalty!', 'Hey! Off the furniture!', 'Whoa, buddy!'],
      ['Leo! Box! Now!', 'Two minutes, buddy!', 'That is a foul!'],
      ['LEO! EJECTED!', 'Game misconduct, Leo!', "That's it, you're benched!"],
    ],
    jimothy: [
      ['🦝😳', '🦝🙈', '🦝👀🃏🤏'],
      ['🦝🔄🙈', '🦝😳🫣', '🦝🃏🔒😳'],
      ['🦝🔄🔄🙈', '🦝😾', 'HISS 🙈'],
    ],
    lin: [
      ['又来了？', '下来！那是靠垫！', '没眼看。'],
      ['放开桌腿！', '谁家的狗？管一管！', '有点礼貌行不行？'],
      ['我的牌桌！我的牌桌！', '这里有小孩！住手！', '不玩了！……再玩一把。'],
    ],
    cloudy: [
      ['💅😒🙈', 'hmph 🙄', '☁️😱'],
      ['💅🤢', '☁️🙈💅', 'HMPH 😤'],
      ['☁️😱💅🚪', '☁️⛈️🙈', '💅🙅‍♀️🙅‍♀️'],
    ],
    shell: [
      ['🐢🙈', '🐢🔒', '...😐🐢'],
      ['🐢🫣', '🐢🔒🔒', '...😑'],
      ['🐢🫥', '🐢🔒🔒🔒', '...🐢🙈'],
    ],
    pearl: [
      ['Leo, really.', 'Oh, my.', 'Not in front of the children, Leo.'],
      ['Leo! Down, sir!', 'In my day, dogs had manners.', 'Leo, I will roll up my knitting.'],
      ['LEO. ENOUGH.', 'Since 1937, I have never seen this.', 'I am too old for this, Leo.'],
    ],
    pip: [
      ['Leo is hugging the cushion!', 'Silly Leo!', 'Is Leo okay?'],
      ['Leo, the chair is not your friend!', 'Hehe! Leo is being weird!', 'Leo! Stop dancing!'],
      ['LEO! Mommy says no!', 'Leo is in big trouble!', 'Why does Leo DO that?'],
    ],
    archie: [
      ['🐕❓🦁', 'arf? 🐕👀', 'BORK! 🚫🛋️'],
      ['WOOF! 🚫🪑', '🐑➡️🦁 arf arf!', 'BORK BORK! 🚨'],
      ['WOOF WOOF WOOF! 🚫🪑', '🐕🙈', '🏴‍☠️😤 BORK!'],
    ],
    leo: [
      ['😇🛋️🔁', '🤷🛋️🔁', '🦁😎'],
      ['🔁🔁🔁 😎', '🫡🪑', '🦁🎶🔁'],
      ['🦁😌✨', '😇... 🔁', '🦁🤷 yip'],
    ],
    vizige: [
      ['Who is he? 🛋️', 'Who is this? 🙈', 'Is that him? Who? 🛋️'],
      ['Who are you, really? 🛋️😳', 'Who is this now? 😳', 'Again? Who? 🙈'],
      ['WHO ARE YOU?! 🙈🙈', 'Who am I? Not him! 🛋️', 'Is this us? No! 😱'],
    ],
    troll: [
      ['🧌😳🛋️', '🧌🙈', '🧌🤨🐕'],
      ['🧌😒🛋️', '🧌🙈🙈', '🧌🌉🫣'],
      ['🧌😡🐕', '🧌🪨🙈🙈', '🧌🌉🚪🐕'],
    ],
    bigfoot: [
      ['👣😳🛋️', '👣🙈', '👣🫣🐕'],
      ['👣🙈🙈', '👣😬🪑', '👣🌫️🫣'],
      ['👣🏃🌫️', '👣😱🐕', '👣🌲🙈🙈'],
    ],
    frazzle: [
      ['Oh dear. A fixation. 🧠', 'Leo, shall we talk about it? 🛋️', 'I need a drink. 🍷'],
      ['That cushion did nothing, Leo. 🛋️', 'Textbook displacement. 🧠', 'Another glass, please. 🍷'],
      ['I cannot treat this. 🧠', 'Leo, I am billing you. 🛋️', 'Pour the whole bottle. 🍷'],
    ],
    ike: [
      ['Interesting behavior!', 'Leo? What are you doing?', 'Ah. Biology!'],
      ['That is not an experiment, Leo!', 'Leo! The table is load-bearing!', 'Noted. Moving on. Please.'],
      ['LEO! For science, STOP!', 'I cannot unsee this data!', 'Leo! I am calling a timeout!'],
    ],
    kapow: [
      ['Citizen Leo! Behave! 🦇', 'What foul deed is this? ⚡', 'Avert your eyes, citizens! 🎸'],
      ['Leo! Release the furniture! ⚡', 'A hero does not watch this. 🦇', 'Leo, I am disappointed. 🎸'],
      ['LEO! By the power of rock, STOP! 🎸', 'This calls for heroics! ⚡', 'I am not equipped for this! 🦇'],
    ],
    lenin: [
      ['🗿😳🛋️', '🗿🙈🙈', '🗿🤨🐕'],
      ['🗿😑🛋️', '🗿📜🙈', '🗿✊🙈'],
      ['🗿😡🐕', '🗿🕊️🙈🙈', '🗿🚫🛋️🐕'],
    ],
  },
}
