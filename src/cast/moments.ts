/**
 * Reactions and real-table moments (docs/plan-qol.md Q8; docs/research/table-culture.md section 4).
 *
 * Every character says each moment in their own way, and no line is shared across the cast. The
 * research's example lines ("Pause pause pause!", "Oh, wait, never mind", "How much do I owe you?")
 * are the spirit, not lines to copy for everyone. Discards are never named aloud: the tile on the
 * table already shows it.
 *
 * Voices (src/cast/cast.ts, `speaks`):
 * - English speakers talk in their own register. Frazzle and Kapow mix in their signature emoji.
 * - Lin speaks only Mandarin, never translated in the game. Every line has a row in docs/lin-lines.md.
 * - Emoji speakers use no letters at all here. For the 1 Bam toast they send 🐦🥂.
 * - Vizige says variations of "Who am I?" plus a few emoji.
 *
 * These merge into CHATTER (src/cast/chatter.ts), so `lineFor` picks them like any other event.
 * A character without lines for an event stays quiet for it on purpose: the Troll never calls or
 * backs out of a call, only the cheeky ones are sore losers, and only Pip, Pearl and Biscuit
 * (the `falseMahjongg` quirk) ever declare Mah Jongg by mistake.
 */

import type { CharacterId } from './cast'

/**
 * The moments, with when each is said. The table wiring (chunk 8) fires them; until then nothing does.
 * "They" is the speaker.
 */
export type MomentEvent =
  | 'sawPlay' // someone else's discard, now and then (about one in eight): a reaction that never names the tile
  | 'sawCall' // someone else calls a discard (an onlooker reacts; the caller says 'call')
  | 'sawExposure' // someone else lays an exposure face up
  | 'sawJokerGrab' // someone else takes a joker from a third player's exposure (onlookers; the victim says 'jokerTaken')
  | 'announceSwap' // they announce a joker exchange as they make it: the formal "real tile for that joker"
  | 'backOut' // they called a discard, then backed out before taking it
  | 'blindPass' // they pass blind on the last pass of a Charleston
  | 'stopCharleston' // they stop the second Charleston
  | 'courtesy' // the courtesy pass across: how many
  | 'hotTile' // they throw a tile nobody has seen yet, late in the wall
  | 'declare' // they declare Mah Jongg, as they show the hand (before it is checked)
  | 'jokerless' // their Mah Jongg has no jokers, announced with the win
  | 'falseMahJongg' // their declaration was wrong and the hand is dead (Pip, Pearl and Biscuit only)
  | 'sawFalseMahJongg' // someone else declared Mah Jongg in error
  | 'payUp' // they pay the winner (money scoring), after someone else wins
  | 'soreLoser' // after someone else wins, now and then: showing off their own near-miss (cheeky ones only)
  | 'cheers' // anyone throws the 1 Bam: one or two raise their mojitos, the whole table the first time each game
  | 'hypothesis' // Ike's quirk: he announces his section; {section} becomes its name
  | 'heroicSave' // Kapow's quirk: he holds back a tile that would hand someone the win
  | 'triesOn' // Vizige's quirk: he drifts toward whoever exposed last; {name} becomes their display name

export const MOMENT_EVENTS: readonly MomentEvent[] = [
  'sawPlay',
  'sawCall',
  'sawExposure',
  'sawJokerGrab',
  'announceSwap',
  'backOut',
  'blindPass',
  'stopCharleston',
  'courtesy',
  'hotTile',
  'declare',
  'jokerless',
  'falseMahJongg',
  'sawFalseMahJongg',
  'payUp',
  'soreLoser',
  'cheers',
  'hypothesis',
  'heroicSave',
  'triesOn',
]

export const MOMENTS: Record<CharacterId, Partial<Record<MomentEvent, string[]>>> = {
  // Golden retriever puppy. Everything is exciting; jokers look chewy.
  biscuit: {
    sawPlay: ['🐶👀🀄', '🐶❓👃'],
    sawCall: ['🐶😮🀄💨', '🐶🐾🐾👀'],
    sawExposure: ['🐶🤩🀄🀄🀄', '🐶👃🀄🀄'],
    sawJokerGrab: ['🐶😮🃏💨', '🐶🤤🃏👀'],
    announceSwap: ['🐶🀄➡️🃏', '🐶🙏🃏🦴'],
    backOut: ['🐶🫣🔙', '🐶🙃🦴🔙'],
    blindPass: ['🐶🙈➡️', '🐶😵‍💫🀄➡️'],
    stopCharleston: ['🐶✋🛑', '🐶🛑🐾'],
    courtesy: ['🐶❓☝️✌️', '🐶🎁➡️'],
    hotTile: ['🐶🔥🀄😬', '🐶🥵🀄'],
    declare: ['🐶🚨🀄🀄🀄', '🐶🎺🎉'],
    jokerless: ['🐶🚫🃏✨', '🐶😇🚫🃏'],
    falseMahJongg: ['🐶🎉...😳', '🐶🥺❌🀄'],
    sawFalseMahJongg: ['🐶😬❌', '🐶🫢🀄❌'],
    payUp: ['🐶🦴➡️💰', '🐶🪙🪙🥺'],
    cheers: ['🐦🥂🐶', '🐶🍹🐦🥂'],
  },

  // Goldfish in a bowl on wheels. Delighted, then lost.
  bubbles: {
    sawPlay: ['🐠👁️🀄', '🫧❓🀄🫧'],
    sawCall: ['🐠😲🀄', '🫧🫧❗🀄'],
    sawExposure: ['🐠🤩🀄🀄', '🫧✨🀄🀄🀄🫧'],
    sawJokerGrab: ['🐠😮🃏🫧', '🫧🃏💨🐠'],
    announceSwap: ['🐠🀄🔄🃏', '🫧🤲🃏🫧'],
    backOut: ['🐠💭🔙', '🫧🙃🫧'],
    blindPass: ['🐠🙈🔀', '🫧🎲➡️🫧'],
    stopCharleston: ['🐠🛑🫧', '🫧✋🐠'],
    courtesy: ['🐠❓🔢', '🫧🎁🐠'],
    hotTile: ['🐠🔥🫧', '🫧🌶️🀄'],
    declare: ['🐠🎺🫧🫧', '🫧🀄🀄🀄🐠❗'],
    jokerless: ['🐠🚫🃏🫧', '🫧✨🚫🃏'],
    sawFalseMahJongg: ['🐠😬🫧', '🫧❌🀄🐠'],
    payUp: ['🐠🪙➡️', '🫧🪙🪙🫧'],
    cheers: ['🐦🥂🫧', '🐠🐦🥂🫧'],
  },

  // Owl in tweed. Everything goes in the notes.
  hoot: {
    sawPlay: ['🦉🔍🀄', '🦉📝🤔'],
    sawCall: ['🦉☝️🀄📝', '🦉😮📜'],
    sawExposure: ['🦉🔍🀄🀄🀄', '🦉📐📝'],
    sawJokerGrab: ['🦉📜🃏⚖️', '🦉🧐🃏💨'],
    announceSwap: ['🦉☝️🀄🔄🃏', '🦉📜🃏🤝'],
    backOut: ['🦉🤔🔙', '🦉📜✏️❌'],
    blindPass: ['🦉🙈📜➡️', '🦉🎲📚'],
    stopCharleston: ['🦉✋📜', '🦉🛑📖'],
    courtesy: ['🦉🎩🤝', '🦉📜☝️✌️'],
    hotTile: ['🦉🔥📉', '🦉😰🀄📊'],
    declare: ['🦉📣💎🀄', '🦉🎓🀄🀄🀄'],
    jokerless: ['🦉🚫🃏📜✔️', '🦉💎🚫🃏'],
    sawFalseMahJongg: ['🦉📜❌🔍', '🦉☝️📖❌'],
    payUp: ['🦉🪙📝', '🦉🧾💰'],
    cheers: ['🐦🥂🦉', '🦉☕🐦🥂'],
  },

  // Webster, 80-something. Mishears everything, cheats, and flirts with Pearl.
  web: {
    sawPlay: ['Eh? What was that? Oh.', 'Hm. Pass the butterscotch.'],
    sawCall: ['Wall? Who said wall?', 'Eh? Who called? Speak up!'],
    sawExposure: ["Eh? Three what? Oh, I see 'em.", 'Nice set. Shame if it changed.'],
    sawJokerGrab: ['Hey, that was my move!', 'Smooth. I taught you that.'],
    announceSwap: ["Joker swap. Don't check the tile.", 'Trading fair and square. Mostly.'],
    backOut: ['Wait, I misheard. Never mind.', 'Eh, no. I thought you said pie.'],
    blindPass: ["Blind? Who's blind? Oh, the pass.", 'Here. I never look anyway.'],
    stopCharleston: ["Stop! I'm stopping. My knees.", "No more passing. I'm comfortable."],
    courtesy: ['How many? Eh? Speak up!', 'Courtesy? I know courtesy. Three.'],
    hotTile: ["Hot? I'll say. Mind your fingers.", 'This one is hot as soup.'],
    declare: ['MAH JONGG! Did I say that loud?', 'Mah Jongg! Check it. Go ahead.'],
    jokerless: ['Not one joker. Check my sleeves!', 'Jokerless! Honest as the day is long.'],
    sawFalseMahJongg: ['Eh? Mah Jongg? Not from here.', 'Hah! Even I can count that.'],
    payUp: ['How much? Eh? HOW MUCH?', 'Take it. Count it twice.'],
    soreLoser: ['Look at my hand! I had it!', 'One tile! My hearing aid cost me!'],
    cheers: ["Cheers! Eh? Who's Cheryl?", 'Cheers! Bottoms up!'],
  },

  // A perfectly normal man in a polo shirt. Polite through all of it.
  gary: {
    sawPlay: ['Interesting choice.', 'Huh. Okay. Bold.'],
    sawCall: ['Oh, nice grab.', "Didn't see that coming."],
    sawExposure: ['That is a very tidy set.', 'Noted. I am taking notes.'],
    sawJokerGrab: ['Sneaky. Legal, but sneaky.', 'Oh, I had my eye on that one.'],
    announceSwap: ['Excuse me. I have the real tile for that.', 'May I trade for that joker? Thank you.'],
    backOut: ['Oh, wait. Never mind. Sorry.', 'Actually, no. Carry on, please.'],
    blindPass: ["I'll pass these blind. Live a little.", "Didn't even look. Here you go."],
    stopCharleston: ["I'd like to stop here, if that's okay.", "Let's skip the second round. Thanks."],
    courtesy: ['Courtesy pass? I can do two.', 'However many you like. No pressure.'],
    hotTile: ['This one might be hot. Sorry in advance.', 'Here goes nothing.'],
    declare: ['I believe that is Mah Jongg.', 'Mah Jongg? Let me double-check. Yes.'],
    jokerless: ['And no jokers, for the record.', 'Jokerless, if anyone is counting.'],
    sawFalseMahJongg: ["Oh. I don't think that's quite it.", 'Close! Just not... that.'],
    payUp: ['How much do I owe you?', 'Here you go. Well earned.'],
    cheers: ['Cheers, everyone!', 'Oh, are we toasting? Cheers!'],
  },

  // Roller-derby jammer. Trash talk at full speed.
  rhonda: {
    sawPlay: ['Ha! Weak throw.', 'Was that supposed to scare me?'],
    sawCall: ['Ooh, somebody woke up!', 'Late call! Still slower than me.'],
    sawExposure: ["That's it? I've seen scarier shins.", 'Cute set. Mine are bigger.'],
    sawJokerGrab: ['Nice juke. I see you.', 'Sneaky jammer move! Respect.'],
    announceSwap: ['Joker swap! Out of my way!', 'Real tile for the joker. Snap!'],
    backOut: ["Calling it off! Jam's over!", 'Nope! Called off. Keep rolling.'],
    blindPass: ["Blind pass! Didn't even look!", 'No peeking, just pushing!'],
    stopCharleston: ["Stop! Enough passing, let's play!", 'Done passing! Whistle! Jam on!'],
    courtesy: ['Courtesy? Fine. Three. Fast.', "Zero! I don't do courtesy."],
    hotTile: ['Hot tile! Catch it if you can!', "Here's a scorcher. Deal with it."],
    declare: ['MAH JONGG! Lap of honor!', 'Mahj! Look at it! LOOK!'],
    jokerless: ['No jokers! Pure speed!', 'Jokerless, baby! Clean jam!'],
    sawFalseMahJongg: ["Ha! Penalty! That's not it!", 'False start! Back of the line!'],
    payUp: ["Here's your cash. Rematch.", 'Take it. I want it back next jam.'],
    soreLoser: ['Look at THIS hand! One away!', 'I was ONE tile off! Robbed!'],
    cheers: ['CHEERS! Chug, chug, chug!', 'Cheers, losers! Love you!'],
  },

  // The Seattle raccoon. Washes everything; jokers are treasure.
  jimothy: {
    sawPlay: ['🦝👀🗑️', '🦝🔄🀄'],
    sawCall: ['🦝😮🀄', '🦝🔄🔄❗'],
    sawExposure: ['🦝✨🀄🀄🀄', '🦝🤩🀄🀄'],
    sawJokerGrab: ['🦝😾🃏💨', '🦝🥺🃏🫴'],
    announceSwap: ['🦝🧼🀄➡️🃏', '🦝🤲🃏💎'],
    backOut: ['🦝🙈🔙', '🦝🤔🀄🔙'],
    blindPass: ['🦝🙈🀄➡️', '🦝🔒🃏➡️🀄'],
    stopCharleston: ['🦝✋🛑', '🦝🛑🃏🔒'],
    courtesy: ['🦝🎁❓', '🦝🫴☝️'],
    hotTile: ['🦝🔥🧼', '🦝🥵🀄'],
    declare: ['🦝📣🃏🃏', '🦝🏆🗑️✨'],
    jokerless: ['🦝😱🚫🃏', '🦝🫨🚫🃏'],
    sawFalseMahJongg: ['🦝😬❌', '🦝🫢🀄'],
    payUp: ['🦝🪙🧼', '🦝🥺🪙➡️'],
    cheers: ['🐦🥂🦝', '🦝🧼🐦🥂'],
  },

  // Grandmaster Lin: a champion, rude, very expressive, never translated. English: docs/lin-lines.md.
  lin: {
    sawPlay: ['打这张？有意思。', '手抖了吧？'],
    sawCall: ['抢什么抢？', '碰得好，可惜没用。'],
    sawExposure: ['亮这么早？傻。', '就这点牌，也敢亮？'],
    sawJokerGrab: ['又一个抢百搭的。', '手真快啊。'],
    announceSwap: ['换百搭！真牌给你。', '这张换那张百搭。'],
    backOut: ['等等，不要了。', '算了，留给你们吧。'],
    blindPass: ['不看了，直接传。', '盲传！爱要不要。'],
    stopCharleston: ['停！不传了。', '第二轮？免了。'],
    courtesy: ['对家，换几张？', '一张都不给你。'],
    hotTile: ['生张，敢不敢要？', '这张很危险哦。'],
    declare: ['胡了！都别动！', '胡啦！摊牌！'],
    jokerless: ['不用百搭，清清白白。', '没百搭！双倍！'],
    sawFalseMahJongg: ['诈胡！哈哈！', '看清楚再喊！'],
    payUp: ['拿去，别得意。', '多少钱？快说。'],
    soreLoser: ['看看我这手牌！', '就差一张！气死我了！'],
    cheers: ['干杯！', '来，干了！'],
  },

  // Samoyed diva. Jokers are germy; jokerless pays double.
  cloudy: {
    sawPlay: ['💅🤨🀄', '☁️🙄🀄'],
    sawCall: ['💅😒🀄', '☁️👀🀄💨'],
    sawExposure: ['💅🧐🀄🀄🀄', '☁️😏🃏🃏'],
    sawJokerGrab: ['💅🤢🃏', '☁️😌🃏👋'],
    announceSwap: ['💅🧤🀄🔄🃏', '☁️😖🃏🤏'],
    backOut: ['💅🙅‍♀️🔙', '☁️😤🔙'],
    blindPass: ['💅🙈✨➡️', '☁️👑➡️🙈'],
    stopCharleston: ['💅✋👑', '☁️🛑💅'],
    courtesy: ['💅🎀❓', '☁️💅0️⃣'],
    hotTile: ['💅🔥😌', '☁️🌶️💅'],
    declare: ['👑☁️🀄🎤', '💅📣✨🀄'],
    jokerless: ['💅🚫🃏💰💰', '☁️👑🚫🃏✨'],
    sawFalseMahJongg: ['💅🤭❌', '☁️😂🀄❌'],
    payUp: ['💅🪙😒', '☁️💸🙄'],
    soreLoser: ['💅🀄🀄🀄👀👀', '☁️😤👉🀄✨'],
    cheers: ['🐦🥂💅', '☁️🍸🐦🥂'],
  },

  // Tortoise in a hard hat. Safety first, wall games second.
  shell: {
    sawPlay: ['🐢🧐🀄', '🐢📋✔️'],
    sawCall: ['🐢😮...', '🐢⛑️❗🀄'],
    sawExposure: ['🐢📋🀄🀄🀄', '🐢🔍🚧'],
    sawJokerGrab: ['🐢🫣🃏', '🐢📋🃏❗'],
    announceSwap: ['🐢🔧🀄🔄🃏', '🐢⏳🃏🤝'],
    backOut: ['🐢🚧🔙', '🐢...🔙'],
    blindPass: ['🐢🙈🦺➡️', '🐢🔒➡️'],
    stopCharleston: ['🐢🛑🚧', '🐢✋⛑️'],
    courtesy: ['🐢0️⃣🔒', '🐢🚧0️⃣'],
    hotTile: ['🐢😰🔥', '🐢⛑️🔥🀄'],
    declare: ['🐢📣🀄', '🐢⏳⏳🎉'],
    jokerless: ['🐢🚫🃏🦺', '🐢🧱🚫🃏'],
    sawFalseMahJongg: ['🐢🚧❌🀄', '🐢🤨❌'],
    payUp: ['🐢🪙⏳', '🐢💰🫡'],
    cheers: ['🐦🥂🐢', '🐢⛑️🐦🥂'],
  },

  // Great-Grandma Pearl, 102, playing since 1937. Sweet, sharp, mostly asleep.
  pearl: {
    sawPlay: ['Hm. Interesting, dear.', 'I remember that move. 1958.'],
    sawCall: ['Mm. Good eye, dear.', 'Oh, someone was paying attention.'],
    sawExposure: ['Mm-hm. I see what you are building.', 'Very pretty. Very readable.'],
    sawJokerGrab: ['Quick hands. My, my.', 'Hm. I had my eye on that, too.'],
    announceSwap: ['Joker, please. Here is your tile.', 'I will exchange for that, dear.'],
    backOut: ['Oh, no. I misread. Go on.', 'Never mind, dear. My eyes.'],
    blindPass: ["I shan't even look. Here.", 'Blind, dear. Like the old days.'],
    stopCharleston: ["That's enough passing for me.", 'I stop, dear. My hands are tired.'],
    courtesy: ['A courtesy pass? Two, please.', 'None for me, thank you, dear.'],
    hotTile: ['This one is warm, dear. Careful.', 'Mm. Nobody has seen this one.'],
    declare: ['Mah Jongg, dears. Have a look.', 'Oh! Mah Jongg. Wake up, everyone.'],
    jokerless: ['No jokers, dear. We had none in 1937.', 'Jokerless. The old-fashioned way.'],
    falseMahJongg: ['Mah Jongg! Oh. Oh, my glasses.', 'Oh dear. I dreamed that one.'],
    sawFalseMahJongg: ['Oh, honey. Not quite.', 'Count again, dear. Slowly.'],
    payUp: ['How much, dear? Here.', 'Take it from my purse, sweetheart.'],
    cheers: ['Cheers, dears!', 'Cheers! Not too much now.'],
  },

  // Little Pip, 6, with a Nojito. Picks the prettiest tiles and is always right.
  pip: {
    sawPlay: ['Ew, that one is ugly.', 'Ooh, can I have that? No? Okay.'],
    sawCall: ['Hey! I wanted that! Maybe.', 'Wow, you took it! Cool!'],
    sawExposure: ['Ooh, sparkly ones!', 'Yours look like a rainbow!'],
    sawJokerGrab: ['You took the joker! Sneaky!', 'Whoa! Joker robbery!'],
    announceSwap: ['Trade you! This for that joker!', 'Swappy swap, joker please!'],
    backOut: ['Wait, no! Oopsie. Never mind!', 'Changed my mind! Hehe.'],
    blindPass: ['Eyes closed! Wheee!', 'I did not peek. Pinky promise.'],
    stopCharleston: ['Stop! No more passing!', "I'm stopping! It's my rule!"],
    courtesy: ['How many? Um. Five!', 'Courtesy means nice! Two!'],
    hotTile: ['This one is spicy!', 'Hot hot hot! Ouchie!'],
    declare: ['MAH JONGG! I said it right!', 'I did it! Mah Jongg! Look!'],
    jokerless: ['No jokers! Just pretty ones!', 'I did it with no jokers!'],
    falseMahJongg: ['Mah Jongg! ...Wait. Is it?', 'Oops! I counted wrong!'],
    sawFalseMahJongg: ["Hehe! That's not it!", 'Uh oh. Somebody counted wrong!'],
    payUp: ['Here. My allowance.', 'I only have stickers. Okay?'],
    soreLoser: ['But LOOK at mine! So pretty!', 'No fair! I want a do-over!'],
    cheers: ['Cheers! Nojito cheers!', 'Clink clink! Cheers!'],
  },

  // Josh's blue merle corgi. A pirate at heart; herds everything.
  archie: {
    sawPlay: ['🐕👀🀄🐑', '🏴‍☠️🔭🀄'],
    sawCall: ['🐕😮🀄🔊', '🏴‍☠️⚓🀄'],
    sawExposure: ['🐑🐑🐑👀🐕', '🏴‍☠️🗺️🀄🀄🀄'],
    sawJokerGrab: ['🏴‍☠️🃏💨😠', '🐕🚨🃏'],
    announceSwap: ['🏴‍☠️🀄🔄🃏', '🐕🦴🔄🃏'],
    backOut: ['🐕🔙🐑', '🏴‍☠️⚓🔙'],
    blindPass: ['🐕🙈🐑➡️', '🏴‍☠️🎲➡️'],
    stopCharleston: ['🐕🛑🐑', '🏴‍☠️✋🛑'],
    courtesy: ['🐕🎁🐑', '🏴‍☠️🪙❓'],
    hotTile: ['🐕🔥🔊', '🏴‍☠️💣🀄'],
    declare: ['🏴‍☠️💰🀄📣', '🐕🔊🔊🏆'],
    jokerless: ['🏴‍☠️🚫🃏💎', '🐕🐑🚫🃏'],
    sawFalseMahJongg: ['🐕🤨🔊❌', '🏴‍☠️❌🗺️'],
    payUp: ['🏴‍☠️🪙🪙➡️', '🐕🦴💸'],
    cheers: ['🐦🥂🐕', '🏴‍☠️🍹🐦🥂'],
  },

  // Miniature Doberman, a lion in his own mind. Never sorry.
  leo: {
    sawPlay: ['🦁👀🀄😤', '🦁🤨🀄'],
    sawCall: ['🦁😤🀄💢', '🦁😲🀄'],
    sawExposure: ['🦁💪🀄🀄🀄', '🦁😤👀🀄🀄'],
    sawJokerGrab: ['🦁😡🃏💨', '🦁😤🃏👀'],
    announceSwap: ['🦁🀄🔄🃏😤', '🦁👑🃏🤲'],
    backOut: ['🦁😳🔙', '🦁🤷🔙'],
    blindPass: ['🦁😎🙈➡️', '🦁⚡➡️🙈'],
    stopCharleston: ['🦁✋😤', '🦁🛑👑'],
    courtesy: ['🦁🎁😤', '🦁☝️🎁'],
    hotTile: ['🦁🔥😎', '🦁🌶️💪'],
    declare: ['🦁📣👑🀄', '🦁🦁🦁🏆'],
    jokerless: ['🦁🚫🃏💪', '🦁👑🚫🃏'],
    sawFalseMahJongg: ['🦁😆❌', '🦁☝️❌🀄'],
    payUp: ['🦁🪙😤', '🦁😒💸'],
    soreLoser: ['🦁😤👉🀄🀄🀄', '🦁💢🔁🎲'],
    cheers: ['🐦🥂🦁', '🦁🍹🐦🥂'],
  },

  // A paste-up face off Seattle's walls. Every line is a version of "Who am I?".
  vizige: {
    sawPlay: ['Who are you? 🀄', 'Is that who you are? 🤔'],
    sawCall: ['Who is that? 🖐️', 'Are you me now? 🀄'],
    sawExposure: ['Is that you? 👀🀄🀄', 'Who are you? Am I you? 🀄'],
    sawJokerGrab: ['Who are you, joker? 🃏', 'Who was that? 🃏💨'],
    announceSwap: ['I am the joker now? 🔄🃏', 'Me? Joker? 🔄'],
    backOut: ['Who am I? Not that. 🔙', 'Was that me? No. 🔙'],
    blindPass: ['Who are these? 🙈', 'Who am I? Who is it? 🙈'],
    stopCharleston: ['Who am I? Still me. 🛑', 'Is it still me? ✋'],
    courtesy: ['Who are you? ☝️✌️', 'You? Me? Who? 🎁'],
    hotTile: ['Who is this? 🔥', 'Who am I? 🔥🔥'],
    declare: ['I AM ME! 🀄🎉', 'Who am I? THIS! 🀄🀄🀄'],
    jokerless: ['Who am I? Not a joker. 🚫🃏', 'Just me. No joker. 🚫'],
    sawFalseMahJongg: ['Who were you? 🤭', 'Is that really you? ❌'],
    payUp: ['Who am I? 💸', 'Who are you? Here. 🪙'],
    cheers: ['Who am I? 🐦🥂', 'Who are we? 🐦🥂'],
    triesOn: ['Am I {name}? 🤔', 'Who am I? {name}? 🎭', 'I am {name} now. 🎭', 'Am I {name} now? 🪞'],
  },

  // The troll from under the bridge. Grumbles about tourists. Never calls.
  troll: {
    sawPlay: ['🧌👀🀄', '🧌🤨🌉'],
    sawCall: ['🧌🙄🀄', '🧌😤🌉'],
    sawExposure: ['🧌📸🀄🀄🀄', '🧌🧐🪨'],
    sawJokerGrab: ['🧌😠🃏', '🧌🐐🃏💨'],
    announceSwap: ['🧌🪨🔄🃏', '🧌🀄➡️🃏🌉'],
    // He never calls a discard, so he never backs out of one.
    backOut: [],
    blindPass: ['🧌🙈🪨➡️', '🧌🌫️➡️'],
    stopCharleston: ['🧌✋🌉', '🧌🛑🪨'],
    courtesy: ['🧌0️⃣🌉', '🧌🪨❓'],
    hotTile: ['🧌🔥🌉', '🧌🌋🀄'],
    declare: ['🧌📣🪨🀄', '🧌🌉🎉'],
    jokerless: ['🧌🚫🃏🪨', '🧌🍄🚫🃏'],
    sawFalseMahJongg: ['🧌😂❌', '🧌🪨❌🀄'],
    payUp: ['🧌🪙😩', '🧌🌉💸'],
    soreLoser: ['🧌😤👉🀄🀄', '🧌🌉💢'],
    cheers: ['🐦🥂🧌', '🧌🍄🐦🥂'],
  },

  // A mural-bright sasquatch. Rarely seen, hard to read.
  bigfoot: {
    sawPlay: ['👣👀🌲', '👣🤔🀄'],
    sawCall: ['👣😮🌲', '👣🫥🀄'],
    sawExposure: ['👣👀🀄🀄🀄', '👣📸🀄'],
    sawJokerGrab: ['👣🫣🃏', '👣🌲🃏💨'],
    announceSwap: ['👣🀄🔄🃏', '👣🌫️🃏🤲'],
    backOut: ['👣🌲🔙', '👣🫥🔙'],
    blindPass: ['👣🙈🌲➡️', '👣🌫️🀄➡️'],
    stopCharleston: ['👣✋🌲', '👣🛑🏔️'],
    courtesy: ['👣🤫❓', '👣🎁🌲'],
    hotTile: ['👣🔥🌲', '👣🥵🫥'],
    declare: ['👣📣🀄🌈', '👣🎨🀄🀄🀄'],
    jokerless: ['👣🚫🃏🌲', '👣🎨🚫🃏'],
    sawFalseMahJongg: ['👣🤭❌', '👣🌲❌🀄'],
    payUp: ['👣🪙🌲', '👣🍄🪙'],
    cheers: ['🐦🥂👣', '👣🌲🐦🥂'],
  },

  // Dr. Frazzle Heron, Seattle radio psychiatrist. Pompous; analyzes everyone.
  frazzle: {
    sawPlay: ['Ah. Very revealing. 🧠', 'Hmm. And how did that feel? 🛋️'],
    sawCall: ['Impulsive. Noted. 🧠', 'A bold grab. Crude, but bold. 🍷'],
    sawExposure: ['A rather naked display. 🛋️', 'So much to unpack there. 🧠'],
    sawJokerGrab: ['Joker envy, plainly. 🧠', 'Grasping. So very grasping. 🍷'],
    announceSwap: ['I shall exchange for that joker. 🍷', 'A civilized swap, if you please. 🛋️'],
    backOut: ['I withdraw the call. 🧠', 'On reflection, no. 🛋️'],
    blindPass: ['Blind. I trust my unconscious. 🧠', 'Passed unseen, like a secret. 🛋️'],
    stopCharleston: ['I must stop here. Boundaries. 🛋️', 'No second round, thank you. 🍷'],
    courtesy: ['A courtesy? How civilized. 🍷', 'Let us negotiate. Two? 🛋️'],
    hotTile: ['A hot one. Brace yourselves. 🍳', 'Risky. Like a cheap Merlot. 🍷'],
    declare: ['Mah Jongg. Hold your applause. 🍷', 'Seattle, I have Mah Jongg! 📻'],
    jokerless: ['Jokerless. Pure as a fine claret. 🍷', 'Not a joker in sight. 🧠'],
    sawFalseMahJongg: ['Ah. Wishful thinking. 🧠', 'A delusion of grandeur. 🛋️'],
    payUp: ['Bill me. No? Fine. Here. 🍷', 'Call it a consultation fee. 🛋️'],
    soreLoser: ['But regard my hand! Exquisite! 🍷', 'Robbed! My hand was art! 🧠'],
    cheers: ['Cheers. I prefer a Bordeaux. 🍷', 'A toast! To mental health! 🧠'],
  },

  // Ike Isotope, Professor of Science. Everything is an experiment, and it's thrilling.
  ike: {
    sawPlay: ['Curious! Noting that down.', 'An unusual variable!'],
    sawCall: ['A reaction! Fascinating!', 'Ooh! Catalyst!'],
    sawExposure: ['Look at that data!', 'A fine set of results!'],
    sawJokerGrab: ['A joker, extracted! Neat!', 'Joker relocation observed!'],
    announceSwap: ['Exchange! Real tile for the joker!', 'Swapping in the control sample!'],
    backOut: ['Wait! Retracting that call!', 'Correction! Never mind!'],
    blindPass: ['A blind trial! No peeking!', 'Double-blind pass!'],
    stopCharleston: ['Halt the experiment! I stop!', 'No second round! Data is in!'],
    courtesy: ['Courtesy pass? Let us say two!', 'How many? Choose a variable!'],
    hotTile: ['Caution! This one is hot!', 'Handle with care! Volatile!'],
    declare: ['MAH JONGG! Peer review, please!', 'Eureka! Verify my hand!'],
    jokerless: ['Jokerless! Pure elements!', 'No jokers! A clean result!'],
    sawFalseMahJongg: ['Hmm! The data does not agree.', 'Failed replication!'],
    payUp: ['Payment, as the math demands.', 'Here! Funding for your research!'],
    cheers: ['Cheers! To science!', 'A toast! Clink!'],
    hypothesis: ['Hypothesis: {section}!', 'My hypothesis? {section}!', "I predict {section}! Let's test it!", 'Testing {section} tonight!'],
  },

  // Captain Kapow, masked rock-and-roll superhero.
  kapow: {
    sawPlay: ['Suspicious move, citizen! 🦇', 'Hmm! A clue! ⚡'],
    sawCall: ['A daring grab! ⚡', 'Swift! Like a bat! 🦇'],
    sawExposure: ['A mighty set! 🎸', 'Revealed! Like a secret lair! 🦇'],
    sawJokerGrab: ['A joker heist! ⚡', 'Daring! Almost heroic! 🦇'],
    announceSwap: ['Behold! A fair exchange! ⚡', 'Real tile for the joker! 🦇'],
    backOut: ['Stand down! False alarm! 🦇', 'Wait! Never mind, citizens! ⚡'],
    blindPass: ['Blind pass! Heroes need no eyes! 🦇', 'Masked pass! Trust the hero! 🎸'],
    stopCharleston: ['HALT! No more passing! ⚡', 'I stop this Charleston! 🦇'],
    courtesy: ['Courtesy! A hero shares! 🎸', 'How many, citizen? ⚡'],
    hotTile: ['Danger! A hot one! ⚡', 'Careful! This one burns! 🎸'],
    declare: ['KAPOW! MAH JONGG! ⚡⚡', 'Mah Jongg! Cue the guitar! 🎸'],
    jokerless: ['No jokers! Pure heroics! 🦇', 'Jokerless! Hero rules! ⚡'],
    sawFalseMahJongg: ['A false alarm, citizen! 🦇', 'Not this time! ⚡'],
    payUp: ['Heroes pay their debts! 🦇', 'Here! For the cause! ⚡'],
    soreLoser: ['Behold my mighty hand! 🎸', 'One tile from glory! Curses! ⚡'],
    cheers: ['Cheers, citizens! ⚡', 'Raise your glasses! 🎸'],
    heroicSave: ['Not on my watch! ⚡', 'Saved you all! You are welcome. 🦇', 'This tile stays with me! 🎸'],
  },

  // Comrade Lenin, a bronze statue. Has a plan; sticks to it.
  lenin: {
    sawPlay: ['🗿👀🀄', '🗿🤨📜'],
    sawCall: ['🗿✊🀄', '🗿😐🀄💨'],
    sawExposure: ['🗿📜🀄🀄🀄', '🗿🧐🀄🀄'],
    sawJokerGrab: ['🗿✊🃏🤝', '🗿📜🃏❗'],
    announceSwap: ['🗿🀄🔄🃏✊', '🗿📜🃏🤲'],
    backOut: ['🗿📜🔙', '🗿😶🔙'],
    blindPass: ['🗿🙈➡️', '🗿📜🙈➡️'],
    stopCharleston: ['🗿✋📜', '🗿🛑✊'],
    courtesy: ['🗿🤝❓', '🗿✊🎁'],
    hotTile: ['🗿🔥📜', '🗿🌶️✊'],
    declare: ['🗿📣📜✅', '🗿✊🀄🀄🀄'],
    jokerless: ['🗿🚫🃏✊', '🗿📜🚫🃏'],
    sawFalseMahJongg: ['🗿🤨❌', '🗿📜❌🀄'],
    payUp: ['🗿🪙🤝', '🗿💰✊'],
    cheers: ['🐦🥂🗿', '🗿🎄🐦🥂'],
  },
}
