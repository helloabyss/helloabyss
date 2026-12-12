# PX-C · "The Half Second That Saved the Internet" — PARADOCS10X long-form documentary (16:9, ~8.5 min, ~1,414 words)

Evergreen thriller. No ticker, no valuation, so **no financial disclaimer**; sourcing strip `SECURITY ADVISORIES ·
MAILING LISTS · SOURCES BELOW`. Narrator: PX voice. Faceless: no photos of any person. Andres Freund and Lasse
Collin are named from the public record, never shown. "Jia Tan" is never attributed to any country or group:
nobody has proven who it was. Trend hook: December 2026's AI-and-cryptography scare, where the real lesson is that
attacks usually go through people, not maths.

---

## SEO PACKAGE

**Primary title (A):** The xz Backdoor: How One Engineer and Half a Second Saved the Internet
**Test title (B):** A Hacker Spent 2 Years Earning Trust. Half a Second Gave Him Away.
**Test title (C):** The Most Patient Hack Ever Attempted (xz Utils, Explained)

| Target keyword | Monthly searches | Note |
|---|---|---|
| xz backdoor / xz utils backdoor | not measured | vidIQ credits exhausted until 2027-01-03; measure then and re-rank titles |
| cybersecurity, linux, open source, supply chain attack | not measured | head terms; tags |

The title leads with the named thing ("xz backdoor") plus the human hook. The narrator says "xz", "backdoor", "Linux"
and "open source" by 0:34.

**Description, first two lines:**
> In 2024, an engineer noticed his logins were half a second slow, and uncovered a backdoor that someone had spent
> more than two years planting in software running on Linux servers everywhere. This is the full story of the xz backdoor.

**Tags:** xz backdoor, xz utils, cve-2024-3094, jia tan, andres freund, open source, linux, cybersecurity, supply
chain attack, ssh, hacking documentary, open source maintainers, software security, social engineering, backdoor

**Chapters:**
```
0:00 Half a second
0:55 The tiny program everywhere
2:18 The patient stranger
3:07 The pressure
4:05 The trap
4:41 Caught
6:14 Who was Jia Tan?
7:04 What it means for you
```

**Thumbnail A:** a terminal-green line of text on black with one red character. Type: `0.5 SEC` (white lead) /
`SAVED THE INTERNET` (red, small). **Thumbnail B:** a padlock made of code with a hairline crack. Type: `2 YEARS` /
`OF PATIENCE`. Both open a loop.

**Pinned comment / last line of the description:** Would you have noticed half a second?

---

## RETENTION MAP

| Time | Device |
|---|---|
| 0:00 | Sensory cold open: a stopwatch, half a second, CVSS 10. A number by 0:03 |
| 0:38 | Promise: the long con, the pressure campaign, the catch, the mystery that's still open. The loop pays off at 6:14 |
| 0:55 | Stakes: how a tiny tool sits in the path of remote logins |
| 2:18–4:05 | Slow-burn thriller: a timeline spine with the playhead advancing |
| 4:41 | The catch. **Mid CTA** after it |
| 6:14 | The open mystery (honest: unknown) |
| 7:04 | Value close: four lessons, the debate question, the end CTA |

---

## SCRIPT

### 0:00 · HALF A SECOND
[VISUAL: black. A terminal cursor blinks. A stopwatch overlay ticks: `0.3 SEC` ... `0.8 SEC`. Dateline `MARCH 2024`.]

March, twenty twenty-four. An engineer named Andres Freund is doing routine work on a Linux machine. He notices
something tiny. Logging in to his computer remotely is taking about half a second longer than it should.

Half a second. Most people would never notice. Most people who noticed would shrug.

He didn't shrug.

[VISUAL: a red stamp: `CVE-2024-3094 · SEVERITY 10.0 / 10`.]

What he found was a backdoor hidden inside a tiny piece of software used across the Linux world: a secret way in,
planted on purpose, rated ten out of ten for severity, the highest score possible.

And the person who planted it had spent more than two years earning the trust to do it.

[VISUAL: title `THE HALF SECOND`.]

This is the story of the most patient hack ever attempted in the open: how it was built, how one exhausted volunteer
was pressured into opening the door, how half a second gave it away, and why we still don't know who did it.

### 0:55 · THE TINY PROGRAM EVERYWHERE
[VISUAL: a live diagram: a server rack, then zoom inside: dozens of small blocks labelled with plain text. One tiny block lights: `XZ`.]

The software is called xz. It compresses data, making files smaller. It's free and open source, which means anyone
can read its code and anyone can use it. And a huge number of things do.

Modern software is built like a tower of bricks, and most of those bricks are written by volunteers. A program you've
never heard of can sit underneath programs that run banks, hospitals and cloud servers.

[VISUAL: a line draws from `XZ` up through two other blocks to a large block labelled `SSH · REMOTE LOGIN`.]

On some Linux systems, through a chain of connections, xz's code gets loaded by the very program that guards remote
logins, the front door that system administrators use to reach their servers.

So if you could hide something inside xz, and it travelled all the way up that chain, you'd have a key to a lot of
front doors.

For years, xz was looked after mostly by one person: a volunteer in Finland named Lasse Collin.

[VISUAL: a tall tower of blocks. Near the bottom, one small block is held up by a single thin figure-shaped line.]

That's more common than you'd think. A lot of the software the world runs on is maintained by one or two people, often
unpaid, often in their spare time. The maintainer is the person who decides which changes get in. They review other
people's code, fix bugs, answer questions, and make new releases. It's slow, invisible work, and when it's done well,
nobody notices at all.

That's the weak point this story is about. Not a flaw in the code. A gap in the people.

### 2:18 · THE PATIENT STRANGER
[VISUAL: a timeline spine across the frame: `2021 · 2022 · 2023 · 2024`. The playhead starts moving.]

Around twenty twenty-one, a new contributor appears. The name on the account is Jia Tan.

Jia Tan does what good open source contributors do. Sends small fixes. Answers questions. Shows up, again and again,
for more than two years.

[VISUAL: a counter of contributions ticks upward, small and steady, like a heartbeat.]

Nothing about it looks unusual. Open source runs on exactly this kind of quiet, generous help from strangers on the
internet. Most of them are what they seem.

[VISUAL: a ladder of trust, rung by rung: `FIRST PATCH` · `REGULAR FIXES` · `REVIEWS OTHERS' CODE` · `TRUSTED VOICE`.]

That's how trust works in open source. You don't get keys on day one. You earn them, one useful contribution at a time,
until the people running the project start relying on you. It's a beautiful system. Strangers who will never meet build
things together that the whole world uses.

And it's exactly the system Jia Tan was climbing, one rung at a time.

This one wasn't.

### 3:07 · THE PRESSURE
[VISUAL: dateline `2022`. Email-shaped cards slide in, text blurred except short phrases: `PROGRESS WILL NOT HAPPEN` · `NEW MAINTAINER`.]

In twenty twenty-two, other accounts start appearing on the project's mailing list. One of them, under the name Jigar
Kumar, complains that Jia Tan's improvements aren't being added fast enough, and pushes for a new maintainer.

Researchers who later pieced the story together believe some of these accounts were likely fake, sock puppets
working together to pile on pressure. That's never been proven, and the account behind Jigar Kumar was never seen again.

[VISUAL: the timeline dims. One small lit window in a dark building. Score drops to a single low note.]

Lasse Collin replied honestly. He wrote that his ability to help was fairly limited, mostly because of long-term
mental health issues. He said his resources were too limited, and that Jia Tan might have a bigger role in the project
in the future.

Sit with that for a second. A volunteer, keeping a piece of the internet running in his spare time, struggling, and
being leaned on by strangers to hand over the keys.

Eventually, Jia Tan became a co-maintainer, someone who could add code without anyone else approving it.

### 4:05 · THE TRAP
[VISUAL: dateline `FEBRUARY–MARCH 2024`. Two version tags light in red: `5.6.0` · `5.6.1`.]

In early twenty twenty-four, two new versions of xz are released: five point six point zero, and five point six point one.

Hidden inside them, in a place few people would think to look, is the backdoor. On the systems where xz's code is
loaded by the remote-login program, it would let someone holding the right secret key get in.

[VISUAL: the line from `XZ` to `SSH · REMOTE LOGIN` turns red and pulses.]

It was clever, careful work. And it was on its way into new versions of major Linux distributions, the systems that
would eventually run on servers around the world.

Two years of patience. A few weeks from paying off.

### 4:41 · CAUGHT
[VISUAL: back to the terminal. The stopwatch: `0.3 → 0.8 SEC`. A magnifying sweep across lines of code.]

And then Andres Freund noticed his logins were slow.

He also noticed the login program using more processor time than it should. So he dug. He traced the slowdown back,
step by step, through the chain, until he found it.

[VISUAL: dateline `MARCH 29, 2024`. A single post appears: `oss-security mailing list`.]

On March twenty-ninth, twenty twenty-four, he published what he'd found. Within hours, the alarm went around the world.
The affected versions were pulled. Users were told to go back to older versions.

[VISUAL: dozens of terminal windows opening across a world map, each with a magnifying sweep.]

Over the following days, security researchers everywhere took the hidden code apart, line by line, piecing together how
it worked and how long it had been in the making. What they found was careful, patient engineering, built to stay quiet.

[VISUAL: a green check: `STABLE RELEASES OF MOST MAJOR DISTRIBUTIONS: NOT AFFECTED`.]

Because he caught it so early, the backdoored versions hadn't reached the stable releases of most major Linux
distributions, the versions most servers actually run.

Half a second, and one person who cared enough to ask why.

[VISUAL: two paths branch from the stopwatch: one lit `NOTICED`, one dark `IGNORED`.]

Think about how thin that line was. He wasn't hunting for a backdoor. He was doing other work, and something felt off.
If he'd been busier that week, or more tired, or less stubborn, the backdoored versions could have kept moving toward the
stable releases that servers everywhere rely on.

Nobody can say for certain what would have happened next. But the whole plan, years of patience, came down to whether one
person would take half a second seriously.

[CTA, MID.] If you'd never heard this story, tap like, so more people know how close we came. And subscribe for more
true stories of the moments technology almost changed everything.

### 6:14 · WHO WAS JIA TAN?
[VISUAL: a silhouette made of blurred text, no face. A question mark draws slowly.]

So who was Jia Tan?

The honest answer: we don't know. Nobody has publicly proven who was behind the account. The patience, the planning
and the skill have led many security researchers to suspect a well-resourced group rather than one bored hacker. But
suspicion isn't proof, and this video won't pretend otherwise.

What we do know is the method. It didn't break any encryption. It didn't need to. It went through the most trusted
part of open source: people.

The attacker never had to break in. They were invited in, slowly, by being helpful, until the help came with a key.

[VISUAL: dateline `DECEMBER 2026`. A plain card: `AI AND CRYPTOGRAPHY: FEARS`.]

This month, fears about artificial intelligence breaking the maths behind encryption rattled markets. But the xz story
is a reminder that the easiest way in is usually a person: tired, overloaded, and trying to be kind.

### 7:04 · WHAT IT MEANS FOR YOU
[VISUAL: five cards build, one at a time, over slow footage of server lights.]

So what does a half-second delay in twenty twenty-four mean for you?

One. Notice the small wrong things. A strange delay, a login prompt that looks slightly off, a request that feels
rushed. The person who saved the internet just refused to ignore a tiny anomaly.

Two. Security is social. Most attacks don't crack the maths. They exploit trust, pressure and urgency. If someone is
hurrying you to hand over access, slow down.

Three. Boring is safe. The servers that were protected were running older, stable versions. Updates matter, but so
does using well-tested releases rather than the newest thing.

Four. Do the boring basics yourself. Keep your devices updated, use two-factor sign-in on important accounts, and be
suspicious of anyone who suddenly needs access, money or a password from you in a hurry. The xz attacker played a long
game, but most scams play a short one, and the defences are the same: slow down and check.

Five. The internet runs on volunteers. If your business depends on open source, and almost every business does,
supporting the people who maintain it isn't charity. It's security.

[VISUAL: the lit window in the dark building again. Hold. Then the stopwatch: `0.5 SEC`.]

A volunteer who was struggling. A stranger who was patient. And an engineer who wouldn't ignore half a second.

So, would you have noticed? Tell me in the comments.

[CTA, END.] If this changed how you think about the software you use every day, like the video and subscribe.
The next documentary is already on its way.

---

## FACT TABLE (verified 2026-12-12; corroboration grading)

| # | Claim | Grade | Sources |
|---|---|---|---|
| 1 | Andres Freund found the backdoor while investigating slower SSH logins (~0.5s; one account: 0.3s → 0.8s) and higher CPU use; disclosed March 29 2024 | HIGH | Wikipedia "XZ Utils backdoor"; Qualys; Rapid7; JFrog; dev.to |
| 2 | Freund described as a Microsoft engineer / PostgreSQL developer | MED | Some sources. VO calls him "an engineer" only |
| 3 | CVE-2024-3094, CVSS 10.0; affected xz 5.6.0 and 5.6.1 | HIGH | Rapid7; Qualys; Tanium; JFrog |
| 4 | Targeted sshd via liblzma on some distributions | HIGH (target), MED (exact chain) | Wikipedia; Qualys. VO: "on some Linux systems, through a chain of connections" |
| 5 | "Jia Tan" contributed for over two years before becoming co-maintainer | HIGH | Wikipedia; research.swtch.com timeline; Securelist |
| 6 | 2022 pressure campaign: "Jigar Kumar" emails pushing for a new maintainer; likely sock puppets (inferred, not proven); Kumar never seen again | HIGH (emails), MED (sock-puppet inference) | swtch timeline; Securelist; Debian list; arXiv 2404.08987 |
| 7 | Collin said his ability to help was "fairly limited mostly due to longterm mental health issues", resources "too limited", Jia Tan "may have a bigger role" | HIGH | Mailing-list archives via swtch timeline and LWN. **Indirect speech in VO, no on-screen quote** |
| 8 | Jia Tan became co-maintainer and could add code without approval | HIGH | Securelist; Wikipedia |
| 9 | Backdoored versions did not reach the stable branches of most major distributions | HIGH | Rapid7; Wikipedia |
| 10 | Advice was to downgrade to versions before 5.6.0 | HIGH | Rapid7 |
| 11 | The perpetrator is unidentified; suspicion of a well-resourced actor is not proof | HIGH (unidentified) | Multiple; VO is explicit that it is unproven |
| 12 | Dec 2026 AI/cryptography fears moved markets | MED | TMI-D row 16 |
| 13 | Collin, a volunteer in Finland | MED | Widely reported; not re-fetched here |

**Not used:** any country attribution; the exact technical trigger and keys; "hidden in test files" detail (widely
reported but not re-verified this session; VO says "a place few people would think to look"); the number of affected servers.
