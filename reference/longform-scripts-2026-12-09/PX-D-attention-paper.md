# PX-D · "The Paper That Created ChatGPT" — PARADOCS10X long-form documentary (16:9, ~8.5 min, ~1,416 words)

Evergreen origin story with real value: viewers come away understanding how modern AI reads. No ticker or valuation,
so **no financial disclaimer**; sourcing strip `ARXIV · GOOGLE RESEARCH · SOURCES BELOW`. Narrator: PX voice.
Faceless: the eight authors are named from the public record only, with no photos. Companies appear as plain text
name-tags, no logos.

---

## SEO PACKAGE

**Primary title (A):** The Paper That Created ChatGPT: "Attention Is All You Need", Explained
**Test title (B):** Google Invented the T in ChatGPT. Then All 8 Inventors Left.
**Test title (C):** How AI Actually Reads: The 2017 Paper That Changed Everything

| Target keyword | Monthly searches | Note |
|---|---|---|
| attention is all you need / transformer explained / how chatgpt works | not measured | vidIQ credits exhausted until 2027-01-03; measure then |
| chatgpt, ai, artificial intelligence | very high (earlier vidIQ: "ai" 293M; "artificial intelligence" 1.76M) | head terms in tags and the first 40 seconds |

**Description, first two lines:**
> In June 2017, eight Google researchers published a paper called "Attention Is All You Need". It introduced the
> transformer, the T in ChatGPT. Here's how it works, in plain English, and why every one of its authors left Google.

**Tags:** attention is all you need, transformer, transformer explained, how chatgpt works, chatgpt, gpt, google,
openai, ai explained, artificial intelligence, large language models, neural networks, ai history, ai documentary,
self attention

**Chapters:**
```
0:00 November 30, 2022
0:46 The T in GPT
1:20 The problem with reading in order
2:10 Attention, explained
3:08 Built for translation
4:05 What "predict the next word" means
5:17 Eight authors, eight exits
6:10 Did Google lose?
7:12 What it means for you
```

**Thumbnail A:** a single sheet of paper glowing on black, one word in red: `ATTENTION`. Type: `2017` (white lead)
/ `→ CHATGPT` (red). **Thumbnail B:** eight empty chairs at a long table. Type: `8 INVENTORS` / `ALL LEFT`.

**Pinned comment / last line of the description:** Should Google have kept the transformer secret?

---

## RETENTION MAP

| Time | Device |
|---|---|
| 0:00 | Cold open: ChatGPT's launch and growth, then "the T came from somewhere else" |
| 0:33 | Promise: the paper, attention explained simply, the eight exits, "did Google lose?". The loop pays off at 6:10 |
| 1:20–3:08 | **The value core**: a live demo of attention (words linking to "it") |
| 5:17 | Human story: eight people, eight paths. **Mid CTA** after it |
| 6:10 | Mandatory counter: Google didn't simply lose |
| 7:12 | Value close: four things the paper teaches, the debate question, the end CTA |

---

## SCRIPT

### 0:00 · NOVEMBER 30, 2022
[VISUAL: a blank chat window on black. A cursor blinks. Dateline `NOVEMBER 30, 2022`. A counter climbs: `100,000,000 USERS · ~2 MONTHS (ESTIMATE)`.]

November thirtieth, twenty twenty-two. OpenAI releases a chatbot called ChatGPT.

Within about two months, analysts at UBS estimate it has around a hundred million monthly users, one of the
fastest-growing consumer apps the world had ever seen.

[VISUAL: the letters `G · P · T` appear large. The `T` turns red.]

The name stands for Generative Pre-trained Transformer. And that last word, transformer, didn't come from OpenAI.

It came from a paper written five years earlier, by eight researchers at Google, with one of the most memorable titles
in the history of science.

[VISUAL: title card: `ATTENTION IS ALL YOU NEED`.]

In the next eight minutes, I'll show you what that paper discovered, in plain English. You'll come away understanding
how the AI on your phone actually reads. And I'll show you what happened to the eight people who wrote it, because
every one of them left Google.

### 0:46 · THE T IN GPT
[VISUAL: dateline `JUNE 12, 2017`. A paper page on a dark desk, slow push. A plain card: `ARXIV 1706.03762`.]

June twelfth, twenty seventeen. A paper appears online, with the title "Attention Is All You Need".

Its authors: Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan Gomez, Łukasz Kaiser
and Illia Polosukhin.

[VISUAL: eight plain name-tags fade in along a line, evenly spaced.]

It was presented that December at NIPS, the biggest conference in the field. It introduced a new design for AI
language models. They called it the transformer.

It has since been cited more than a hundred thousand times, making it one of the most cited papers in machine
learning. To understand why, you need to know what it replaced.

### 1:20 · THE PROBLEM WITH READING IN ORDER
[VISUAL: a sentence crawls across the screen one word at a time, left to right. A small box follows it, labelled `MEMORY`, and earlier words fade as it moves.]

Before the transformer, the best language AI read the way you'd read through a keyhole: one word at a time, in order,
carrying a summary of everything so far in a kind of running memory.

That had two big problems.

[VISUAL: a long sentence; by the end, the first words in the `MEMORY` box have faded almost to nothing.]

First, it was forgetful. By the end of a long sentence, the early words had faded. Connections between words far apart
were hard to keep.

Second, it was slow. If you have to read word by word, you can't read all the words at once. And modern AI chips are
built to do thousands of things at the same time. The old design couldn't use that.

So the researchers asked a radical question. What if the model didn't read in order at all? What if it looked at every
word at once, and learned which words matter to each other?

### 2:10 · ATTENTION, EXPLAINED
[VISUAL: the sentence `The animal didn't cross the street because it was too tired` appears in full. Thin lines draw from `it` to every other word; the line to `animal` thickens and glows red.]

Here's the idea, in one sentence.

"The animal didn't cross the street because it was too tired."

When you read the word "it", you instantly know it means the animal, not the street. You paid attention to the right word.

The transformer does something similar. For every word, it looks at every other word in the sentence and scores how
relevant each one is. Those scores are the attention. Then it builds its understanding of each word from the words
that matter most to it.

[VISUAL: swap one word: `...because it was too wide`. The thick line jumps from `animal` to `street`.]

Change one word, "tired" to "wide", and now "it" means the street. A good attention model shifts with it.

[VISUAL: dozens of words lighting at once, many lines drawing in parallel. Label: `ALL AT ONCE · IN PARALLEL`.]

And because every word looks at every other word at the same time, the work can be split across thousands of chip
cores in parallel. That's the breakthrough within the breakthrough: the transformer could be scaled up. Bigger models,
more text, more chips.

That's what lets ChatGPT keep track of what you said three paragraphs ago.

### 3:08 · BUILT FOR TRANSLATION
[VISUAL: two languages on either side of the frame, attention lines arcing between words.]

The funny thing is, the paper wasn't trying to build a chatbot. Its main test was translation: English into German and
French. And it beat the previous best systems while taking less time to train.

[VISUAL: dateline `2018`. Plain name-tag: `OPENAI · GPT`.]

But others saw what it could become. In twenty eighteen, OpenAI released its first GPT model, built on the transformer.
Train a transformer on enormous amounts of text, and ask it to predict the next word, again and again, and something
surprising happens. It starts to write. To answer. To reason, or at least to look like it.

[VISUAL: a model icon growing in steps: `SMALL` · `BIGGER` · `ENORMOUS`, beside a stack of text that grows with it.]

What changed between twenty seventeen and twenty twenty-two wasn't a new idea. It was scale. Because transformers could
be trained in parallel, researchers could make them bigger and feed them more text than ever before. And as they grew,
they got better at things nobody had explicitly taught them: summarising, answering questions, writing code.

Five years after a translation paper, it was the engine inside ChatGPT.

### 4:05 · WHAT "PREDICT THE NEXT WORD" REALLY MEANS
[VISUAL: a sentence with a blank: `The capital of France is ____`. Below it, a few candidate words appear as bars of different lengths: `Paris` (long), `a` (short), `beautiful` (short). Caption: `ILLUSTRATION`.]

You've probably heard that these models just predict the next word. Here's what that actually means.

Give a trained model "The capital of France is", and it doesn't look up an answer. It scores every possible next piece
of text by how likely it is, given everything it has learned. "Paris" scores very high. Then it adds that word, and does
it again, and again, one piece at a time.

[VISUAL: a word splits into chunks: `straw` · `berry`. Plain card: `≈ 4 CHARACTERS PER TOKEN · 100 TOKENS ≈ 75 WORDS (OPENAI)`.]

Those pieces aren't always whole words. They're tokens, chunks of text. OpenAI's own rule of thumb is that a token is
about four characters, and a hundred tokens is roughly seventy-five words. That's why these models can stumble on
spelling: they often don't see individual letters at all.

[VISUAL: the attention lines from earlier light up over the whole sentence as each new word is chosen.]

And this is where attention matters. Every time the model chooses the next token, it pays attention to everything that
came before: your question, its own earlier answer, the instructions at the top. Prediction, plus attention, at enormous
scale. That's the whole trick, and it's why the same machinery can write an email, explain a joke or translate a menu.

It's also why it can sound sure of itself and still be wrong. It's choosing what's likely, not checking what's true.

### 5:17 · EIGHT AUTHORS, EIGHT EXITS
[VISUAL: the eight name-tags again. One by one, each slides out of a box labelled `GOOGLE` toward its own plain text tag.]

And here's the human story. By twenty twenty-four, every one of the eight authors had left Google.

Noam Shazeer co-founded Character.AI. Aidan Gomez co-founded Cohere. Llion Jones co-founded Sakana AI, in Tokyo. Jakob
Uszkoreit co-founded Inceptive. Ashish Vaswani and Niki Parmar co-founded Essential AI. Illia Polosukhin co-founded NEAR.
Łukasz Kaiser went to OpenAI.

[VISUAL: the `GOOGLE` box, now empty. Hold.]

Eight people wrote the paper that started the biggest technology wave in a generation. Then they went off to build it
themselves.

Imagine being one of them in late twenty twenty-two, watching ChatGPT explode around the world, knowing your name is on
the paper underneath it. Not a product announcement, not a billion-dollar launch. A research paper, and a title that
sounded like a joke.

[CTA, MID.] If you finally understand what the T in ChatGPT means, tap like, so more people do too. And subscribe for
more true stories of the ideas that changed everything.

### 6:10 · DID GOOGLE LOSE?
[VISUAL: split frame: `PUBLISHED IT` (white) and `SHIPPED IT FIRST` (red).]

So, did Google lose? It's tempting to say yes. Google invented the transformer, published it openly, and a startup
turned it into the product that changed the world.

But that story is too simple. Google uses transformers everywhere, in search, translation and its own AI models, and
it remains one of the leaders in the field. Publishing openly is also how science moves fast: the same openness that
helped OpenAI helped thousands of other researchers too.

[VISUAL: a quiet library aisle, slow drift.]

There's a human side to it, too. Big companies have a lot to lose from a product that says something wrong in front of
millions of people. A young company has much less. That difference in appetite for risk may matter as much as any
difference in talent.

The real lesson is about the gap between inventing something and shipping it. Ideas spread the moment they're published.
The advantage goes to whoever turns the idea into something people can use, and who's willing to take the risk of
putting it in front of the world.

### 7:12 · WHAT IT MEANS FOR YOU
[VISUAL: five cards build, one at a time.]

So what does a twenty seventeen research paper mean for you?

One. Now you know how AI reads. It isn't reading like you. It's weighing every word against every other word, and
predicting what comes next. That's why it can be brilliant, and also why it can confidently get things wrong.

Two. Context is everything. Attention works on what's in front of it. The clearer and more complete your question, the
better the answer, because you're giving it better words to pay attention to.

Three. Big things start small. A paper about translation became the foundation of an industry. Don't dismiss an idea
because its first use looks modest.

Four. Inventing isn't enough. The people who changed the world with this idea were the ones who built with it.

Five. Check what matters. Because the model predicts what's likely rather than looking up what's true, treat its
answers like a very fast, very well-read assistant's first draft. For anything important, such as health, money or law,
verify it.

[VISUAL: the sentence again: `The animal didn't cross the street because it was too tired`. The red line from `it` to `animal` glows. Hold.]

One word, paying attention to another. That's what all of this is built on.

So, should Google have kept the transformer secret, or was giving it away the right call? Tell me in the comments.

[CTA, END.] Like the video if it made AI make more sense, and subscribe for the next documentary.

---

## FACT TABLE (verified 2026-12-12; corroboration grading)

| # | Claim | Grade | Sources |
|---|---|---|---|
| 1 | ChatGPT released Nov 30 2022 | HIGH | History.com; MIT Tech Review; Digital Trends; AA |
| 2 | ~100M monthly active users by Jan 2023, a UBS estimate reported by Reuters | HIGH (as an estimate) | Multiple. VO says "estimate" |
| 3 | GPT = Generative Pre-trained Transformer | HIGH | MIT Tech Review; multiple |
| 4 | "Attention Is All You Need" submitted June 12 2017, arXiv 1706.03762; NIPS 2017 | HIGH | arXiv; Google Research publication page |
| 5 | Eight authors: Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin | HIGH | arXiv; Wikipedia |
| 6 | Cited more than 100,000 times (as of 2024); among the most cited ML papers | HIGH | Wikipedia. The 170K/235K figures are NOT used |
| 7 | By Aug 2024 all eight authors had left Google | HIGH | Reuters (Aug 2024), via search |
| 8 | Startups: Character.AI (Shazeer), Cohere (Gomez), Sakana AI (Jones, Tokyo), Inceptive (Uszkoreit), Essential AI (Vaswani, Parmar), NEAR (Polosukhin); Kaiser to OpenAI | HIGH (founding), MED (Kaiser) | Wikipedia; Reuters/MarketScreener; engatica. Later moves (e.g. Shazeer's 2024 Google deal) conflict across sources and are NOT used |
| 9 | Pre-transformer models (RNNs) processed words sequentially; transformers process in parallel with self-attention | HIGH | The paper's abstract; standard ML textbooks |
| 10 | Main experiments: English–German and English–French translation, beating prior state of the art at lower training cost | HIGH | The paper's abstract (arXiv) |
| 11 | OpenAI's first GPT (2018) was built on the transformer | MED-HIGH | MIT Tech Review timeline; general record |
| 12 | The "animal / street / it" example | MED | A classic illustration of self-attention (used in Google's 2017 research blog post). Presented as an illustration |
| 13 | Google uses transformers across products and remains a leader | MED | General record; framed as the counterpoint, not a claim of ranking |

| 14 | OpenAI rule of thumb: 1 token ≈ 4 characters; 100 tokens ≈ 75 words | HIGH | OpenAI Help Center (px-tokens FACTS) |
| 15 | Next-token prediction mechanism; the 'capital of France' example | HIGH (mechanism), illustrative (example) | Standard; labelled ILLUSTRATION |

**Not used:** citation counts above 100K; post-2024 author moves; any valuation of AI companies (that would trigger
the finance treatment); "Google lost billions" claims.
