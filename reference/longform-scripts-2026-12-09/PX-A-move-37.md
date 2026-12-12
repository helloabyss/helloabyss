# PX-A · "Move 37" — PARADOCS10X long-form documentary (16:9, ~8.9 min, ~1,477 words)

Evergreen. No ticker, no valuation, so **no financial disclaimer**; on-frame sourcing strip instead
(`DEEPMIND · NATURE · PNAS · SOURCES BELOW`). Narrator: PX voice (ElevenLabs eleven_v3,
`AyRP76uqZQgTZhqjfr3D`). Faceless: Lee Sedol appears only in real archival match footage, never as a host.

---

## SEO PACKAGE

**Primary title (A):** AlphaGo Move 37: The Move No Human Would Play (Lee Sedol vs AI)
**Test title (B):** AlphaGo vs Lee Sedol: The 1 in 10,000 Move That Changed AI Forever
**Test title (C):** Lee Sedol Beat AlphaGo Once. This Is the Move That Did It.

| Target keyword (vidIQ, 2026-12-09) | Est. monthly searches | Trend | Competition |
|---|---|---|---|
| alphago | 80,692 | +79% | 41 |
| lee sedol | 36,437 | — | 43 |
| alphago lee sedol | 24,375 | — | 26 (low) |
| alphago documentary | 18,974 | −48% | 37 |
| alphago move 37 | 14,073 | — | 39 |
| alphago vs lee sedol | 6,790 | **+90%** | 35 |

Rule followed: the exact phrases "AlphaGo", "Move 37" and "Lee Sedol" sit in the first 40 characters of
the title and again in the description's first line, and the narrator says them aloud in the first 30s
(YouTube transcribes the audio).

**Description, first two lines (what search shows):**
> AlphaGo's Move 37 had a 1 in 10,000 chance of being played by a human. It beat Lee Sedol, the
> 18-time world champion. Then Lee found a 1-in-10,000 move of his own. This is the full story, and the twist nobody expected.

**Tags:** alphago, alphago move 37, lee sedol, alphago vs lee sedol, alphago lee sedol, deepmind,
alphago documentary, move 37, go game, artificial intelligence, ai documentary, alphago zero,
god's touch move 78, reinforcement learning explained, how ai learns

**Chapters (paste into description):**
```
0:00 Seoul, March 10, 2016
1:03 The game computers could not play
2:35 How AlphaGo learned
3:37 Move 37
4:45 Game 4: the human move
5:47 AlphaGo Zero: 100 to 0
6:17 The man who stopped playing
6:37 The twist: humans got better
7:55 What Move 37 means for you
```

**Thumbnail A:** a top-down Go board in near-black, one white stone isolated in red light, everything else
falling to dark. Type: `1 IN 10,000` (white, lead ≥200px). No faces.
**Thumbnail B:** two stones on the board, one white and one black, each with a thin red ring. Type: `MOVE 37` (white) / `MOVE 78` (red).
Both open a loop ("what move?", "who played 78?") and both are paid off in the video.

**Pinned comment / last line of the description:** Did AlphaGo take something from us, or give something back?

---

## RETENTION MAP

| Time | Device |
|---|---|
| 0:00–0:08 | Cold open in the moment: date, place, one stone. A number on screen by 0:05 (`1 IN 10,000`) |
| 0:29 | **Three-part promise** (the move, the human comeback, "the twist nobody expected"), an open loop held to 6:37 |
| 1:03 | Stakes: 2×10^170 positions against 10^80 atoms. Awe early |
| 3:37 | The title moment, re-explained so the viewer finally *understands* it |
| 4:45 | Emotional peak (Game 4), then a **mid CTA** while the feeling is high |
| 5:47 | Reversal (100–0), then grief (the retirement) |
| 6:37 | **Payoff of the 0:29 loop**: the twist (humans got better) |
| 7:55 | Value close: three things to take away, the debate question, the end CTA |

---

## SCRIPT

### 0:00 · COLD OPEN
[VISUAL: black. One white stone clicks onto a wooden board, macro, slow push-in. Dateline strip: `SEOUL · MARCH 10, 2016`.]

Seoul. March tenth, twenty sixteen.
More than two hundred million people around the world will watch this match.
On one side of the board sits Lee Sedol, an eighteen-time world champion, and one of the greatest players
the ancient game of Go has ever produced. On the other side sits a machine called AlphaGo.

[VISUAL: archival match footage, wide. Graphic: the board, stones appearing in sequence.]

Thirty-six moves have been played. Then the machine places a single white stone somewhere no professional
would put it.

[VISUAL: the stone lands. Counter animates: `1 IN 10,000`.]

The commentators assume it's a glitch. By the machine's own estimate, a human player would choose that move
about one time in ten thousand.

It wasn't a glitch.

It was Move 37. For the first time, a machine did something nobody had taught it to do.

[VISUAL: title card `MOVE 37`, score swells.]

In the next eight minutes you'll see exactly how that move was made, how Lee Sedol answered it with a
one-in-ten-thousand move of his own, and what happened to human players afterwards. That last part is the
twist almost nobody expected, and it matters to anyone whose job will ever sit next to an AI.

### 1:03 · THE GAME COMPUTERS COULD NOT PLAY
[VISUAL: slow drift over an empty 19×19 board. Graphic: 361 intersections lighting one by one.]

To feel what happened in Seoul, you need to know why Go was the last wall.

In nineteen ninety-seven, IBM's Deep Blue beat the world chess champion. Chess fell to raw calculation:
look far enough ahead, fast enough, and you win.

Go doesn't work that way. And if you've never played it, here's the whole game in sixty seconds.

[VISUAL: an empty board. Stones appear as the narrator names each rule: black, white, a capture, territory shading in.]

Two players, black and white, take turns placing stones where the lines cross. Once a stone is placed, it never
moves. Surround your opponent's stones completely, and you capture them. Surround empty points, and they become
your territory. When both players pass, whoever controls more of the board wins.

That's it. The rules fit on a napkin. A child can learn them in an afternoon.

But every stone changes the meaning of every other stone on the board. A move that looks harmless in one corner
can decide a fight on the far side fifty moves later. That's why Go is easy to learn and almost impossible to master.

The board is nineteen by nineteen. There are about two times ten to the power of
one hundred and seventy legal positions.

[VISUAL: counter running to `10^170`, set beside `10^80 · ATOMS IN THE OBSERVABLE UNIVERSE`.]

The observable universe holds about ten to the eightieth atoms. Go has more possible positions than that
by a margin that doesn't fit in a sentence. You can't search your way through it.

So for thousands of years, the best players talked about Go the way artists talk about painting: shape,
balance, feel. Intuition. That was supposedly the one thing a computer could never have.

### 2:35 · HOW ALPHAGO LEARNED
[VISUAL: dark ground. Live diagram: a board feeding into two glowing networks labelled `WHERE TO LOOK` and `WHO IS WINNING`.]

DeepMind, a London lab owned by Google, built AlphaGo in two stages.

First it studied. Its first network was trained on thirty million positions from games between strong human
players, learning to predict where a good player would move next. Call it a sense of *where to look*.

Then it practised against itself, game after game, millions of them, learning from every win and every loss.
A second network learned to glance at a position and judge *who is winning*.

Put those together with a search that plays out the most promising lines, and you get something that doesn't
calculate everything. It sees a position the way a master does, then checks its hunch.

[VISUAL: dateline `LONDON · OCTOBER 2015`. Scoreboard animates `5 – 0`.]

In October twenty fifteen, behind closed doors in London, AlphaGo played the European champion, Fan Hui,
five times, and won all five. It was the first time a computer had beaten a human professional at full-size
Go. Many experts had thought that was at least a decade away.

Then DeepMind challenged the best in the world.

### 3:37 · MOVE 37
[VISUAL: back to Game 2. The board graphic re-traces to move 36, then freezes. Slow push.]

Now look at Move 37 again, because you finally have what you need to understand it.

Go players learn early where stones belong in the opening. Stones placed low, near the edge, secure territory.
Stones placed high give up territory now for influence later. Move 37 went high, on the fifth line, into a
spot that tradition had taught generations of players to avoid.

[VISUAL: the `WHERE TO LOOK` network shows the move as a faint, tiny dot: `1 IN 10,000`. Then the `WHO IS WINNING` meter swings.]

Here's the beautiful part. AlphaGo's first network, the one that learned from *us*, rated that move as
something a human would almost never play. One in ten thousand. But when it played the position forward,
again and again, it found the move was good. So it played the move we had taught it not to play.

Fan Hui was watching. He said afterwards he had never seen a human play a move like it. He called it beautiful.

[VISUAL: archival footage, Lee at the board. Dateline strip.]

Lee Sedol left the room. When he came back, he spent well over ten minutes on his reply.

AlphaGo won Game 2. Then it won Game 3. Three games to none. The match was over, and so, people said, was an
idea about what makes us special.

### 4:45 · GAME 4: THE HUMAN MOVE
[VISUAL: dateline `SEOUL · MARCH 13, 2016`. Score dims. Music drops to a single low note.]

Lee Sedol came back for Game 4 anyway. Nothing was riding on it except the thing that had always ridden on it.

Deep into the game, behind and out of options, he placed a white stone in the middle of AlphaGo's position.
Move 78.

[VISUAL: the stone lands. Counter: `1 IN 10,000`, this time in red.]

DeepMind later calculated that a human would play that move about one time in ten thousand. Go fans gave it
a name: God's Touch.

The machine didn't see it coming. Its play began to unravel, move after move. And then AlphaGo did something
it had never done against him.

It resigned.

[VISUAL: `GAME 4 · LEE SEDOL WINS`. Hold two full seconds in silence. Then the score returns.]

It was the only game a human would win in that match. In the same week that a machine showed us a
one-in-ten-thousand move, a human found one too.

[CTA, MID: narrator, warm, not salesy. No animation, no button graphic.]
If that moment hit you the way it hit me, tap like. It tells YouTube that stories with real stakes deserve to
be seen. And if you want more of the moments where technology changed what it means to be human, subscribe.
That's what this channel is for.

### 5:47 · ALPHAGO ZERO: 100 TO 0
[VISUAL: ground darkens. New graphic: a blank board labelled `0 HUMAN GAMES`.]

The final score was four games to one. But the story didn't stop.

In October twenty seventeen, DeepMind published a new version called AlphaGo Zero. It was never shown a single
human game. It started from random moves and taught itself, by playing against itself.

[VISUAL: calendar `DAY 1 · DAY 2 · DAY 3`. Then a scoreboard runs `100 – 0`.]

After three days, it played the version that had beaten Lee Sedol, a hundred times.

It won all hundred.

Everything humans had learned about Go in thousands of years, the machine had not needed. It went past it.

### 6:17 · THE MAN WHO STOPPED PLAYING
[VISUAL: a quiet, empty board. Slow drift. No score.]

In November twenty nineteen, Lee Sedol retired from professional Go. He was thirty-six.

He told a Korean news agency that even if he became number one, there was now an entity that could not be
defeated.

Sit with that for a second. He spent his life climbing a mountain, and then a machine moved the summit.

### 6:37 · THE TWIST: HUMANS GOT BETTER
[VISUAL: dateline `PNAS · 2023`. Live chart: a line of human decision quality, flat for decades, then rising after a vertical marker labelled `SUPERHUMAN AI`.]

This is where the story turns, and it's the part I promised you at the start.

In twenty twenty-three, researchers published a study in the journal PNAS. They took five point eight million
moves made by professional Go players between nineteen fifty and twenty twenty-one, and used an AI to score
how good each decision was.

For decades, human play barely improved. Then, after superhuman AI arrived, human decisions got significantly
better.

[VISUAL: a second line, `NOVEL MOVES`, rising with it.]

And not only because players copied the machine. Moves no one had played before started appearing more often,
and those new moves were linked to better play. The machine hadn't ended human creativity. It broke a ceiling
we didn't know we'd built.

Think about what that means. For generations, Go teachers passed down lists of moves you should never play.
After the machines arrived, players started finding moves those lists would have forbidden, and winning with them.
The ceiling had never been the game. It had been us.

Now the honest part. This is one game, with perfect information and clear rules. Real life is messier. Some of
that improvement surely comes from players memorising AI lines. And for some people, Lee Sedol among them, the
cost was real: the meaning they'd built a life around changed overnight. Both things are true.

### 7:55 · WHAT MOVE 37 MEANS FOR YOU
[VISUAL: three cards build one at a time, over slow footage of the board.]

So here's what Move 37 means for you, whatever you do for a living.

One. A great move can look like a mistake at first. When an AI suggests something that feels wrong, test it
before you dismiss it, and judge it by the result, not by how it looks.

Two. The players who improved didn't obey the machine and didn't ignore it. They studied it. That's the job now:
learn from the tool without handing it your judgement.

Three. Every field has its own fifth line, the place tradition taught you never to go. Ask an AI where that is
in your work. Then decide, as a human, whether to play there.

[VISUAL: the two stones, 37 and 78, side by side. Hold.]

A machine played Move 37. A man played Move 78. Both were one in ten thousand.

So did AlphaGo take something from us, or give something back? Tell me in the comments.

[CTA, END.] If this was worth your time, like it, and subscribe for the next documentary. I'll see you there.

---

## FACT TABLE (verified 2026-12-09 by server-side search; primary sources DNS-blocked here, so graded by corroboration)

| # | Claim | Grade | Sources |
|---|---|---|---|
| 1 | Match in Seoul, March 2016, final score 4–1 to AlphaGo, watched by over 200 million people | HIGH | DeepMind AlphaGo page; NBC; CBC |
| 2 | Lee Sedol, 18-time world champion | HIGH | DeepMind AlphaGo Zero blog (Oct 2017) |
| 3 | Move 37, Game 2: by AlphaGo's estimate a human would play it ~1 in 10,000 | HIGH | DeepMind AlphaGo page; multiple accounts |
| 4 | Commentators first took it for an error | MED | Several match accounts (blogs, consistent) |
| 5 | Lee left the room and took well over 10 minutes to reply | MED | Accounts give 12 or "nearly 15" minutes; script says "well over ten" |
| 6 | Fan Hui said he had never seen a human play it and called it beautiful | MED | Widely reported. **Paraphrased; do not set as an on-screen quotation** |
| 7 | Move 78, Game 4, ~1 in 10,000, nicknamed "God's Touch"; AlphaGo resigned | HIGH (78 / odds), MED (resignation) | DeepMind; match reports |
| 8 | Fan Hui lost 5–0, London, Oct 2015, first computer win over a pro at full-size Go | HIGH | Wikipedia "AlphaGo versus Fan Hui"; Nature 2016; Google Research blog |
| 9 | Trained on 30M positions from strong human games, then millions of self-play games | HIGH | Nature 2016 paper; Scientific American |
| 10 | AlphaGo Zero: no human games, 3 days, beat AlphaGo Lee 100–0 (Oct 2017) | HIGH | DeepMind blog; Nature 2017 |
| 11 | Lee retired Nov 2019, telling Yonhap that even as number one there was "an entity that cannot be defeated" | HIGH | Irish News; Gizmodo; China.org.cn. Said as **attributed indirect speech** in VO |
| 12 | Lee was 36 at retirement | MED | Born March 1983 (Wikipedia); computed |
| 13 | PNAS 2023 (Shin, Kim, van Opheusden, Griffiths): 5.8M moves, 1950–2021; decisions significantly better after superhuman AI; novel moves more frequent and linked to higher quality | HIGH | PNAS 120 e2214840120; arXiv 2303.07462 |
| 14 | ~2×10^170 legal positions; ~10^80 atoms in the observable universe | MED | Tromp–Farnebäck count (standard figure); not re-fetched here |
| 15 | Deep Blue beat Kasparov in 1997 | MED | General record; not re-fetched here |
| 16 | Go rules: alternate black/white stones on intersections; stones never move; surrounded stones are captured; surrounded empty points are territory; most territory wins | HIGH | Standard rules (any rules reference); no figures involved |

**Not used:** the claim that Lee "cried" (unverified); any exact minutes for his reply; "experts said Go
would take 10 years" (only "at least a decade away", attributed to experts in reporting on Fan Hui, used as such).
