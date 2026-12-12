"""Shorts that accompany the four long-form documentaries (reference/longform-scripts-2026-12-09).

Every fact here is already verified and graded in the parent long-form's fact table; `facts` cites the
row numbers. Nothing new is asserted in a Short. Built to the channel's measured winning shape: a named
thing, one hard number, and the cost that number hides, under ~40s (CLAUDE.md, the Tesla Roadster
short). Each closes on a pointer to the full documentary via YouTube's "Related video" link.
"""

PX_STRIP = 'SOURCES IN THE FULL DOCUMENTARY'
TMI_CARD = 'Educational only. Not financial advice.'

LONGFORMS = [
  {'key': 'px-a', 'chan': 'PARADOCS10X', 'film': 'AlphaGo Move 37: The Move No Human Would Play (Lee Sedol vs AI)', 'file': 'PX-A-move-37.md'},
  {'key': 'px-b', 'chan': 'PARADOCS10X', 'film': 'The ASML EUV Machine: How Every AI Chip Is Made (50,000 Tin Drops a Second)', 'file': 'PX-B-euv-machine.md'},
  {'key': 'tmi-a', 'chan': 'The Meticulous Investor', 'film': 'The Janitor Millionaire: How Ronald Read Secretly Built $8 Million', 'file': 'TMI-A-janitor-millionaire.md'},
  {'key': 'tmi-b', 'chan': 'The Meticulous Investor', 'film': 'Why Lottery Winners Go Broke: The 70% Myth and the Real Data (Documentary)', 'file': 'TMI-B-lottery-winners.md'},
]

SHORTS = [
  # ---------------- PX-A · Move 37 ----------------
  {'id': 'PX-A1', 'parent': 'px-a', 'role': 'Teaser · post 2 days before the film',
   'title': 'AlphaGo Move 37: The 1 in 10,000 Move',
   'cover': ['1 IN 10,000', 'MOVE 37'],
   'hook': 'A machine played a move a human would choose once in ten thousand games.',
   'vo': "This single stone had a one in ten thousand chance of being played by a human. "
         "Seoul, twenty sixteen. AlphaGo against Lee Sedol, an eighteen-time world champion. "
         "Move thirty-seven. The commentators thought the machine had glitched. "
         "Its own network said a person would almost never play there. "
         "It played there anyway, because when it ran the game forward, the move was good. "
         "It wasn't copying us anymore. AlphaGo won that game. "
         "Two games later, Lee answered with a one-in-ten-thousand move of his own. "
         "The full story is linked right here.",
   'beats': [('0.0', '1 IN 10,000', 'Macro: one white stone lands on a dark board. Counter runs to 1 IN 10,000.'),
             ('3.5', 'SEOUL · MARCH 2016', 'Archival match wide (real footage only). Dateline strip.'),
             ('8.0', 'MOVE 37', 'Board graphic re-traces to move 36; the stone lands on the fifth line.'),
             ('13.0', '"GLITCH?"', 'Commentary-desk blur. A red question mark draws.'),
             ('17.5', 'WHERE TO LOOK: 1/10,000', 'Live mechanism: the policy network shows a faint dot at the spot...'),
             ('21.0', 'WHO IS WINNING ↑', '...then the value meter swings hard toward white.'),
             ('25.0', 'IT WASN\'T COPYING US', 'Slow push on the stone. Score swells.'),
             ('29.0', 'MOVE 78?', 'Cut to black. A second stone, red ring. Open loop to PX-A2 and the film.')],
   'mechanism': 'Two networks drawn live: WHERE TO LOOK rates the spot as tiny, WHO IS WINNING swings toward it.',
   'tags': ['alphago', 'alphago move 37', 'lee sedol', 'move 37', 'deepmind', 'ai'],
   'hashtags': '#AlphaGo #AI #Shorts',
   'pinned': 'Would you have played Move 37, or the safe move?',
   'facts': 'PX-A rows 1, 2, 3, 4'},
  {'id': 'PX-A2', 'parent': 'px-a', 'role': 'Launch day · posted with the film',
   'title': "Lee Sedol's Move 78: The Only Game a Human Won",
   'cover': ['0 – 3', 'MOVE 78'],
   'hook': 'Down zero games to three, he found the one move the machine never saw coming.',
   'vo': "Down zero games to three, the match already lost, Lee Sedol sat down for game four anyway. "
         "Deep into the game, behind, he placed one white stone in the middle of AlphaGo's position. "
         "Move seventy-eight. DeepMind later put the odds of a human playing it at one in ten thousand. "
         "Fans called it God's Touch. The machine's play unravelled, and AlphaGo resigned. "
         "It was the only game a human won in that match. "
         "Three years later, Lee retired, saying there was now an entity that could not be defeated. "
         "Watch the whole story, linked here.",
   'beats': [('0.0', '0 – 3', 'Scoreboard, three red losses. Number on screen at frame 0.'),
             ('4.0', 'GAME 4 · MARCH 13, 2016', 'Archival match, Lee at the board (real footage only).'),
             ('8.5', 'MOVE 78', 'The white stone lands, centre of the board. Counter: 1 IN 10,000 in red.'),
             ('15.0', 'GOD\'S TOUCH', 'Slow push. Score thins to one note.'),
             ('19.0', 'ALPHAGO RESIGNS', 'Hold two seconds in silence, then the score returns.'),
             ('24.0', 'THE ONLY HUMAN WIN', 'Scoreboard: 1 – 3.'),
             ('28.0', 'RETIRED · 2019', 'An empty board. Attributed indirect speech in VO, no on-screen quote.')],
   'mechanism': 'The scoreboard is the clock: 0–3, then 1–3, with a two-second silent hold on the resignation.',
   'tags': ['lee sedol', 'alphago vs lee sedol', 'move 78', 'gods touch', 'alphago', 'go game'],
   'hashtags': '#LeeSedol #AlphaGo #Shorts',
   'pinned': 'Was Move 78 the last great human move, or the first of a new kind?',
   'facts': 'PX-A rows 1, 7, 11'},
  {'id': 'PX-A3', 'parent': 'px-a', 'role': 'Follow-up · 3 days after the film',
   'title': 'AlphaGo Zero Learned Go in 3 Days. Then Humans Got Better.',
   'cover': ['100 – 0', 'IN 3 DAYS'],
   'hook': 'It never saw a human game, and it won a hundred games to none.',
   'vo': "It never studied a single human game. "
         "In twenty seventeen, DeepMind's AlphaGo Zero started from random moves and taught itself Go. "
         "After three days, it played the version that had beaten the world champion. One hundred games. It won all one hundred. "
         "You'd think that ended human Go. It did the opposite. "
         "A twenty twenty-three study of five point eight million professional moves found human decisions got significantly better after superhuman AI, "
         "and new moves nobody had played before became more common. "
         "The full documentary is linked here.",
   'beats': [('0.0', '0 HUMAN GAMES', 'A blank board, cold light. Number at frame 0.'),
             ('4.0', 'DAY 1 · DAY 2 · DAY 3', 'Calendar tiles light in turn.'),
             ('9.5', '100 – 0', 'Live mechanism: the scoreboard counts up to 100 – 0, ticking.'),
             ('15.0', 'THE END OF HUMAN GO?', 'Slow push on an empty board.'),
             ('18.5', '5.8M MOVES · 1950–2021', 'Dateline strip: PNAS · 2023.'),
             ('22.0', 'HUMANS GOT BETTER', 'Live chart: a flat line rises after a marker labelled SUPERHUMAN AI.'),
             ('28.0', 'NEW MOVES ↑', 'A second line rises with it.')],
   'mechanism': 'A counter running to 100–0, then a decades-flat line that bends upward after the AI marker.',
   'tags': ['alphago zero', 'deepmind', 'alphago', 'reinforcement learning', 'ai', 'go'],
   'hashtags': '#AlphaGoZero #AI #Shorts',
   'pinned': 'Did AI make human players better, or just better at copying AI?',
   'facts': 'PX-A rows 10, 13'},

  # ---------------- PX-B · EUV ----------------
  {'id': 'PX-B1', 'parent': 'px-b', 'role': 'Teaser · post 2 days before the film',
   'title': '50,000 Drops of Tin a Second Make Every AI Chip',
   'cover': ['50,000', 'PER SECOND'],
   'hook': 'Fifty thousand times a second, a laser hits a falling drop of molten tin.',
   'vo': "Fifty thousand times a second, a laser hits a falling drop of molten tin. Then hits it again. "
         "For an instant, the drop becomes a plasma hotter than the surface of the sun, "
         "and gives off extreme ultraviolet light, the kind our air swallows. "
         "That light prints the most advanced chips on Earth, including the ones behind AI. "
         "Only one company in the world can build the machine that does it. "
         "And for years, it looked as if it might never work at all. "
         "The full story is linked here.",
   'beats': [('0.0', '50,000 / SEC', 'Extreme macro: a bright drop falls through darkness. Counter at frame 0.'),
             ('3.5', 'HIT. HIT AGAIN.', 'Two red laser flashes; the drop flattens, then blooms.'),
             ('7.5', 'HOTTER THAN THE SUN\'S SURFACE', 'Violet-white plasma bloom. Score hit.'),
             ('12.0', '13.5 NM', 'A beam that fades the moment it leaves its source (absorbed by air).'),
             ('16.0', 'EVERY AI CHIP', 'A wafer catching the light, rotating.'),
             ('20.0', 'ONLY 1 COMPANY', 'A dark cleanroom, one huge machine silhouette. No logos.'),
             ('24.5', 'IT ALMOST NEVER WORKED', 'A timeline crawls; the playhead stalls. Open loop.')],
   'mechanism': 'The droplet cycle as a looping live diagram: fall, pre-pulse, main pulse, bloom, repeated at a readable speed with the 50,000/SEC counter running.',
   'tags': ['euv machine', 'asml euv', 'euv lithography', 'ai chips', 'asml', 'semiconductors'],
   'hashtags': '#ASML #AIChips #Shorts',
   'pinned': 'Did you know your phone depends on a drop of tin?',
   'facts': 'PX-B rows 1, 2, 3, 4'},
  {'id': 'PX-B2', 'parent': 'px-b', 'role': 'Launch day · posted with the film',
   'title': 'If This Mirror Were the Size of Germany...',
   'cover': ['0.1 MM', 'GERMANY-SIZED'],
   'hook': 'Make this mirror the size of Germany, and its biggest bump is a tenth of a millimetre.',
   'vo': "If this mirror were the size of Germany, its biggest bump would be about a tenth of a millimetre tall. "
         "That's how Zeiss describes the mirrors inside the machine that prints AI chips. "
         "They have to be that perfect, because the light they steer is absorbed by air and by glass. "
         "No lenses. Only mirrors, in a vacuum, "
         "each coated with up to a hundred alternating layers of molybdenum and silicon, "
         "so the reflections line up and the light survives. "
         "The whole machine is in the full documentary, linked here.",
   'beats': [('0.0', '0.1 MM', 'A curved mirror, reflections rolling across it. Number at frame 0.'),
             ('3.5', 'GERMANY-SIZED', 'Live mechanism: a map of Germany draws over the mirror; one tiny spike rises, labelled 0.1 MM.'),
             ('9.0', 'ZEISS', 'Plain text name-tag, no logo.'),
             ('12.0', 'AIR ✕  GLASS ✕', 'A beam dies in air, then stops dead at a lens. Red marks.'),
             ('16.5', 'MIRRORS · VACUUM', 'The lens shatters to dark; mirrors rise in its place.'),
             ('20.5', 'UP TO 100 LAYERS', 'Layers stack, alternating tones.'),
             ('26.0', 'THE LIGHT SURVIVES', 'A beam bounces mirror to mirror and lands on a wafer.')],
   'mechanism': 'Germany drawn to scale over the mirror, with a single 0.1 mm spike, then the layer stack building.',
   'tags': ['euv lithography', 'zeiss', 'euv machine', 'asml', 'lithography', 'how chips are made'],
   'hashtags': '#EUV #Lithography #Shorts',
   'pinned': 'What is the most precise thing you have ever seen made?',
   'facts': 'PX-B rows 6, 7'},
  {'id': 'PX-B3', 'parent': 'px-b', 'role': 'Follow-up · 3 days after the film',
   'title': 'Three Rival Chipmakers Paid for One Machine. Here\'s Why.',
   'cover': ['€3.85B', '3 RIVALS'],
   'hook': 'Intel, TSMC and Samsung compete on everything, except this.',
   'vo': "Intel, TSMC and Samsung compete on everything. "
         "But in twenty twelve, all three bought a stake in the same supplier: "
         "together, twenty-three percent of ASML, for three point eight five billion euros, "
         "plus another one point three eight billion for its research. "
         "Why? Because none of them could build the machine they all needed. "
         "It took ASML around seventeen years and more than six billion dollars to bring that machine to market. "
         "Today it's a chokepoint so important that in twenty nineteen, it was blocked from being exported to China. "
         "The full documentary is linked here.",
   'beats': [('0.0', '€3.85B', 'Three plain name-tags slide in: INTEL · TSMC · SAMSUNG. Number at frame 0.'),
             ('4.0', '2012', 'Dateline strip.'),
             ('6.5', '23% STAKE', 'Live mechanism: three segments fill one ring to 23%.'),
             ('11.5', '+ €1.38B R&D', 'A second ring segment fills.'),
             ('15.0', 'NONE COULD BUILD IT', 'Cleanroom silhouette.'),
             ('19.0', '~17 YEARS · $6.3B+', 'A timeline playhead crawls.'),
             ('24.5', 'CHINA · BLOCKED 2019', 'A world map; one red line to China snaps.')],
   'mechanism': 'One ownership ring filled by three rivals, then a map line that snaps.',
   'tags': ['asml', 'tsmc', 'intel', 'samsung', 'euv machine', 'semiconductor industry', 'chip war'],
   'hashtags': '#ASML #ChipWar #Shorts',
   'pinned': 'Should rivals ever team up like this, or is it a cartel by another name?',
   'facts': 'PX-B rows 10, 11, 15 (the 17-year / $6.3B figure is "by one count", MED)'},

  # ---------------- TMI-A · Janitor millionaire ----------------
  {'id': 'TMI-A1', 'parent': 'tmi-a', 'role': 'Teaser · post 2 days before the film',
   'title': 'This Janitor Died With $8 Million. Nobody Knew.',
   'cover': ['$8,000,000', 'JANITOR'],
   'hook': 'He pumped gas, cleaned floors, held his coat together with safety pins, and left millions.',
   'vo': "He pumped gas for about twenty-five years, then worked as a janitor. "
         "He drove a secondhand Toyota and held his coat together with safety pins. "
         "When Ronald Read died in Vermont at ninety-two, his estate was worth almost eight million dollars. "
         "He left one point two million to the town library and four point eight million to the hospital. "
         "His secret? Dividend stocks he understood, at least ninety-five of them, held for decades, "
         "with every dividend buying more shares. "
         "How you can do the same is in the full video, linked here.",
   'beats': [('0.0', '$8,000,000', 'Card EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. frames 0–4s. A small-town library at dusk. Counter at frame 0.'),
             ('4.0', 'GAS STATION · ~25 YEARS', 'Archival-style gas station, desaturated.'),
             ('8.0', 'SAFETY PINS', 'Macro of a pinned coat seam (stock).'),
             ('11.5', 'VERMONT · DIED 2014 · AGE 92', 'Dateline strip.'),
             ('15.5', 'LIBRARY $1.2M · HOSPITAL $4.8M', 'Two counters run side by side.'),
             ('21.0', '95+ STOCKS · DECADES', 'Newspaper stock tables, macro scroll.'),
             ('25.0', 'DIVIDENDS → MORE SHARES', 'Live mechanism: coins drop and turn into shares.'),
             ('30.0', 'ZUL', 'Zul, shocked, pointing at the counter.')],
   'mechanism': 'Dividends as coins that drop and become new shares, repeating, the stack visibly compounding.',
   'tags': ['janitor millionaire', 'ronald read', 'secret millionaire', 'dividend investing', 'compound interest'],
   'hashtags': '#Investing #PersonalFinance #Shorts',
   'pinned': 'Would you live like Ronald Read to die with $8 million?',
   'facts': 'TMI-A rows 1, 2, 3, 5, 6'},
  {'id': 'TMI-A2', 'parent': 'tmi-a', 'role': 'Launch day · posted with the film',
   'title': 'She Bought 3 Shares for $180 in 1935. They Became $7 Million.',
   'cover': ['$180', '$7M'],
   'hook': 'Three shares. A hundred and eighty dollars. Nineteen thirty-five.',
   'vo': "Nineteen thirty-five. A secretary named Grace Groner buys three shares of her employer's stock. Sixty dollars each. "
         "A hundred and eighty dollars, roughly four thousand today. "
         "She never sold. Every dividend bought more shares, and stock splits kept multiplying them. "
         "When she died in twenty ten, at a hundred, those three shares had become more than a hundred thousand, "
         "worth over seven million dollars. She left it to her old college. "
         "One stock is a bet, not a plan, and the full video shows the safer way. It's linked here.",
   'beats': [('0.0', '$180', 'Card EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. frames 0–4s. A paper share certificate. Number at frame 0.'),
             ('3.0', '1935 · 3 SHARES × $60', 'Dateline strip; typewriter macro.'),
             ('8.0', '≈ $4,200 TODAY', 'Small inflation note.'),
             ('11.0', 'NEVER SOLD', 'A hand hovers over a SELL key and pulls away.'),
             ('14.0', '3 → 100,000+', 'Live mechanism: the shares split, 3 to 6 to 12..., with dividends dropping in.'),
             ('21.0', '$7,000,000+', 'Counter runs. Zul\'s jaw drops.'),
             ('27.0', 'ONE STOCK = A BET', 'Red underline. Honest caveat before the link.')],
   'mechanism': 'Three share icons splitting and multiplying on screen into a field of more than 100,000.',
   'tags': ['grace groner', 'compound interest', 'dividend reinvestment', 'buy and hold', 'how to become a millionaire'],
   'hashtags': '#CompoundInterest #Investing #Shorts',
   'pinned': 'What would you have bought with $180 in 1935?',
   'facts': 'TMI-A rows 8, 10, 11'},
  {'id': 'TMI-A3', 'parent': 'tmi-a', 'role': 'Follow-up · 3 days after the film',
   'title': 'Waiting 10 Years to Invest Costs About $421,000',
   'cover': ['−$421,000', 'WAITING 10 YRS'],
   'hook': 'Same habit, ten years later: about four hundred thousand dollars less.',
   'vo': "Here's what waiting ten years costs. "
         "Say you invest three hundred dollars a month and it grows seven percent a year. That's an assumption, not a promise. "
         "Do it for forty years, and a hundred and forty-four thousand dollars in becomes about seven hundred and eighty-seven thousand. "
         "Start ten years later and do the exact same thing for thirty years: about three hundred and sixty-six thousand. "
         "You put in thirty-six thousand less, and end up roughly four hundred and twenty-one thousand behind. "
         "Time is the asset. The full story is linked here.",
   'beats': [('0.0', '−$421,000', 'Card EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. frames 0–4s. Number at frame 0, red.'),
             ('3.0', '$300/MO · 7%/YR', 'Caption strip: ILLUSTRATION · ASSUMES 7% · NOT A PROMISE (stays on through 24s).'),
             ('8.0', '40 YRS → ≈ $787K', 'Live mechanism: line one climbs on a labelled axis.'),
             ('14.5', '30 YRS → ≈ $366K', 'Line two starts later on the SAME scale.'),
             ('20.0', '$36K LESS IN', 'Bracket on contributions.'),
             ('23.0', '≈ $421K BEHIND', 'The gap between the lines fills red.'),
             ('28.0', 'TIME IS THE ASSET', 'Zul points at the camera.')],
   'mechanism': 'Two growth lines on one explicit scale (qc gate: bars and lines share a labelled scale), the gap filling red.',
   'tags': ['compound interest', 'compound interest explained', 'investing for beginners', 'how to become a millionaire', 'start investing early'],
   'hashtags': '#CompoundInterest #PersonalFinance #Shorts',
   'pinned': 'How old were you when you started investing?',
   'facts': 'TMI-A row 12 (computed illustration; labelled on screen)'},

  # ---------------- TMI-B · Lottery winners ----------------
  {'id': 'TMI-B1', 'parent': 'tmi-b', 'role': 'Teaser · post 2 days before the film',
   'title': 'Do 70% of Lottery Winners Go Broke? Nobody Can Find the Source',
   'cover': ['70%?', 'MYTH'],
   'hook': 'The most famous statistic about lottery winners has no source.',
   'vo': "Seventy percent of lottery winners go broke. You've heard it everywhere. "
         "It's usually credited to the National Endowment for Financial Education. "
         "But the organisation says it never produced that number, "
         "and TIME magazine, which repeated it, ran a correction saying the figure was wrong. "
         "Nobody has found a real study behind it. "
         "So what actually happens to people who win? Two real studies found something stranger. "
         "Both are in the full documentary, linked here.",
   'beats': [('0.0', '70%', 'Card EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. frames 0–4s. 70% stamped huge, white. Number at frame 0.'),
             ('4.0', '"EVERYWHERE"', 'Blurred, unreadable headline tiles flicker past.'),
             ('8.0', 'CREDITED TO: NEFE', 'Plain text name-tag.'),
             ('11.5', 'NEFE: NOT OURS', 'Red mark appears.'),
             ('15.0', 'TIME · CORRECTION', 'A magazine page, blurred, one highlighted line.'),
             ('19.5', '70% ✕', 'Live mechanism: the 70% is struck through in red, then crumbles.'),
             ('24.0', '2 REAL STUDIES', 'Two closed folders. Open loop.')],
   'mechanism': 'The 70% stamp struck and crumbling, the receipts (attribution, then correction) landing one by one.',
   'tags': ['lottery winners', 'lottery winners go broke', 'why lottery winners go broke', 'money myths', 'personal finance'],
   'hashtags': '#LotteryWinners #MoneyMyths #Shorts',
   'pinned': 'Where did you first hear the 70% statistic?',
   'facts': 'TMI-B row 11'},
  {'id': 'TMI-B2', 'parent': 'tmi-b', 'role': 'Launch day · posted with the film',
   'title': 'He Was Already Worth $17 Million. Then He Won $315 Million.',
   'cover': ['$17M', '+ $315M'],
   'hook': 'He wasn\'t broke when he won. He was already a millionaire.',
   'vo': "December two thousand two. Jack Whittaker wins a three hundred and fifteen million dollar Powerball jackpot. "
         "Here's what most people leave out: he was already worth about seventeen million dollars, from a business he built himself. "
         "He knew money. "
         "Within a year, about five hundred and forty-five thousand dollars in cash was stolen from his car. "
         "Within two years, his granddaughter was found dead at seventeen. "
         "He later said he'd give it all back to have her back. "
         "It wasn't the arithmetic that hurt him. The full story is linked here.",
   'beats': [('0.0', '$17M', 'Card EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. frames 0–4s. A pipeline trench, winter light. Number at frame 0.'),
             ('3.5', 'DEC 2002 · $315M', 'Dateline strip; counter runs.'),
             ('8.0', 'ALREADY A MILLIONAIRE', 'Zul, eyebrows up.'),
             ('13.0', 'AUG 2003 · $545,000 STOLEN', 'A parked car at night, rain on glass. No faces.'),
             ('18.5', '2004', 'An empty country road at dusk. No text beyond the year. No images of her.'),
             ('23.0', '', 'Two seconds of black. Score drops to one note.'),
             ('26.0', 'NOT THE ARITHMETIC', 'Three words build: CASH · FAME · ACCESS.')],
   'mechanism': 'A net-worth bar that starts at $17M, leaps on the win, then is drained by the events on the timeline.',
   'tags': ['jack whittaker', 'lottery winner', 'powerball winner', 'lottery winners who lost it all', 'lottery winner stories'],
   'hashtags': '#LotteryWinner #Powerball #Shorts',
   'pinned': 'If you won tomorrow, would you tell anyone?',
   'facts': 'TMI-B rows 1, 4, 7, 8, 9 (sensitivity: no cause of death, no images of Brandi Bragg)'},
  {'id': 'TMI-B3', 'parent': 'tmi-b', 'role': 'Follow-up · 3 days after the film',
   'title': 'Lottery Money Didn\'t Stop Bankruptcy. It Delayed It.',
   'cover': ['DELAYED', 'NOT PREVENTED'],
   'hook': 'Big lottery winners went bankrupt anyway. Just a few years later.',
   'vo': "Economists studied Florida lottery winners. "
         "People who won fifty to a hundred and fifty thousand dollars were about half as likely to go bankrupt right after winning. "
         "But a few years later, they were going bankrupt at the same rate as people who won almost nothing. "
         "The money didn't prevent bankruptcy. It postponed it. "
         "A one-time pile of cash doesn't fix the habits and debts underneath it. "
         "But a study in Sweden found big winners were happier with their lives for more than a decade. "
         "What made the difference is in the full video, linked here.",
   'beats': [('0.0', 'DELAYED', 'Card EDUCATIONAL ONLY. NOT FINANCIAL ADVICE. frames 0–4s. A calendar flipping. Word at frame 0; number by 2s: $50K–$150K.'),
             ('3.0', 'FLORIDA · $50K–$150K', 'Dateline strip: STUDY PUBLISHED 2011.'),
             ('7.5', '½ AS LIKELY · AT FIRST', 'Live mechanism: two bankruptcy-rate bars, big winners low...'),
             ('13.0', 'YEARS 3–5: SAME RATE', '...then the bars converge over time on one labelled scale.'),
             ('18.0', 'POSTPONED, NOT PREVENTED', 'Red underline.'),
             ('22.5', 'SWEDEN · 10+ YEARS HAPPIER', 'Dateline: STUDY PUBLISHED 2020. A second line rises and stays up.'),
             ('28.0', 'WHAT MADE THE DIFFERENCE?', 'Zul, head tilted. Open loop to the film\'s playbook.')],
   'mechanism': 'Two bankruptcy-rate bars that converge over time on one labelled scale, then a satisfaction line that stays up.',
   'tags': ['lottery winners', 'why lottery winners go broke', 'windfall', 'sudden wealth', 'personal finance'],
   'hashtags': '#LotteryWinners #PersonalFinance #Shorts',
   'pinned': 'What would you do first with a windfall?',
   'facts': 'TMI-B rows 12, 13'},
]
