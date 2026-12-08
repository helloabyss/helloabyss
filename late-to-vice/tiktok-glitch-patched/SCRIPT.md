# Glitch File 001, patched: script and sources

## Facts (checked 8 Dec 2026)
| Claim | Confidence | Sources |
|---|---|---|
| Stash bag glitch stopped working after the Dec 8 update (1.003.001) | High: several outlets tested it; viewers report the same | [Insider Gaming](https://insider-gaming.com/gta-6-glitch-quietly-patched-rockstar-games-seems/), [GTA Boom](https://www.gtaboom.com/update-1003001-rockstar-finally-fixed-the-gta-6-stash-bag-money-glitch-2640), [VICE](https://www.vice.com/en/article/gta-6-update-1-003-001-money-glitch/), [ComicBook](https://comicbook.com/gaming/news/new-gta-6-update-just-removed-the-games-infinite-money-glitch-but-players-are-already-scrambling-to-find-another/) |
| Not listed in Rockstar's patch notes (notes cover mission/autosave fixes) | High | [Sirus Gaming](https://sirusgaming.com/gta-6-update-1-0-3-1-patch-notes/), [VGTimes](https://vgtimes.com/gaming-news/177231-rockstar-quietly-patches-out-infinite-money-glitch-in-gta-6.html) |
| Illegal Operations (gang hideouts) ~$1–2k per site, Ch1 | Medium, community-reported | [GTA Boom guide](https://www.gtaboom.com/how-to-make-money-fast-and-early-in-gta-6-725c), [Dot Esports](https://dotesports.com/gta/guides/best-ways-to-make-money-early-in-gta-6) |
| Kenton's treasure dives ~$1.4k first wreck, after Island Dreams, no combat | Medium | [G2A](https://www.g2a.com/news/gta-6-news/gta-6-money-making-guide/), [MMO Culture](https://mmoculture.com/tips-guides/gta-6-money-guide/) |
| Moses buys untracked cars ~$1k+, no daily limit, Ch2 | Medium | same guides |
| Jewelry stores $10–25k, Ch3 | Medium (also in our Ch3 money video) | `../tiktok-ch3-money/SCRIPT.md` |
| Pocket cash lost on death/arrest; bank it (BuckMe) | Medium | same guides |

## Voiceover (ElevenLabs eleven_v4, Liam, 41.2s, 677 credits)
You told me it got patched. You were right. Rockstar killed the stash bag glitch in the December eighth update,
and it's not even in the patch notes. So here's what still makes real money, chapter by chapter. Chapter one:
clear illegal operations, the gang hideouts, for one to two grand each. Or do Kenton's treasure dives. About
fourteen hundred for the first wreck, and nobody shoots at you. Chapter two: sell untracked cars to Moses.
Around a grand each, no daily limit. Chapter three: jewelry stores. Ten to twenty-five grand a hit. And bank
your cash. You lose pocket money when you die. Found a new glitch? Drop it in the comments. I'll test it for
the next Glitch File.

## Build
`node render.js <money-glitch raw.mp4> <work-dir>` (runs `cut.py`, then composites `overlay.html`).
