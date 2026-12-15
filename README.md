# Mainichi 毎日

A daily Japanese micro-puzzle. Five rounds, about ninety seconds, one day at a time.

**Play it: https://eddysant.github.io/mainichi/**

Add it to your home screen and it runs full screen and offline. On iOS you should:
Safari clears site data for ordinary websites after about a week away, installed
home-screen apps are exempt, and the streak is the whole point.

## The day

1. **Find the thread** — five words turn over one at a time, each with how it is said;
   name what they share. The meanings appear once you have.
2. **Recall** — today's new items first, then whatever is due for review. Everything is
   asked both ways round, so a kanji word comes up for its meaning and for its reading,
   and the card that teaches it says so. Get one wrong and it opens up to be read
   properly, then comes back before the round ends.
3. **Build the sentence** — tap the words into the order Japanese says them. Every tile
   shows what it means and how it is said; the order is the puzzle.
4. **Write it from memory** — one word a day, spelled on a kana keyboard holding the
   characters you've met, one tap each. A wrong kana is refused where you tap it. While a
   word still contains a character you haven't been taught, its reading is on screen and
   the job is finding the keys; once you know every character in it, the reading comes off.
5. **Hear it** — the word is spoken by the device's Japanese voice and you pick it from
   words chosen for sounding close. Opens at a 21-day streak, or day 75.

Three extra rounds drop in on their own schedule: a **catch-up** every seventh day, which
asks the things nearest the edge of forgetting rather than the things due today; a **flashback** every tenth day sweeping the block you have just lived through; and
a **lightning round** you earn by scoring 85% or better three days running. The last two
add to your score but not to the maximum, so they are pure upside.

Each round gets a card explaining it the first time it appears, and the start screen lists
the locked ones with the day they open — the thing you are building towards is visible
from day one. **Everything you've met** is a tap away from the start screen, from the
day's card, and from any answer you got wrong: the whole list, each item opening to its
example sentence and when it comes round next.

## Built for someone who can't read it yet

Nothing on screen assumes you can read kana. Anything written in a character you haven't
shown you know carries its romaji — question prompts, answer options, sentence tiles,
keyboard keys, example sentences — and the romaji drops away character by character as
you get each one right, and comes back if you start missing it. Every recall question has
an **I don't know — show me** button, which is always a better answer than a guess.
Every new card, every missed one and every glossary entry has **▶ Hear it** and
**▶ Sentence**, read by your phone's Japanese voice — only when you tap.
Every character comes with a picture that ties its shape to its sound, and once you have
met a look-alike — ツ and シ, あ and お — its card says how to tell the two apart.
Marks are taught where they turn up: か's card says that with ゛ it becomes が, and a
word with っ, ゃ or ー says what each one does to its sound.
Kanji words show a hint for each kanji — 明 is sun and moon together, bright — written
so far for the first two hundred words, with more to come before you reach them.

## It teaches as fast as it can keep taught

The day takes as much new material as the review queue can carry — four items when you
are on top of it, two when you are behind, none when the backlog is deep, and it tells
you which. The recall round grows a little on the days you have ground to make up.

This is the one thing worth knowing about how it behaves: it would rather teach you one
word a day that stays learned than four a day that quietly rot. Nothing in the schedule
ever goes more than a fortnight past its review date, and a wrong answer no longer sends
an item back to the very beginning — it drops a couple of steps and comes round soon.

## Streaks

Lessons advance by plays, not by dates, so a missed day never skips material. It does
break the streak — unless you have a freeze: one is earned every ten days played and you
can hold three. Frozen days show as 雪 in the seven-day row instead of the 日 seal.

## Privacy

No cookies, no tracking, no analytics. One `localStorage` key holds your progress, and
clearing site data erases it — so **Back up** on the start screen turns it into a line of
text for Notes or an email, and **Restore** puts it back, on this phone or a new one. The
app says so when your last backup is more than a week old. Exactly one request leaves for a third party — the Google
Fonts stylesheet — and GitHub keeps its own server logs, as any host does.

## Contents

46 hiragana, 46 katakana, 75 loanwords and 415 kanji words, each with its own example
sentence, plus 490 sentence puzzles and 28 grouping puzzles — 582 items in all, which at
the rate it hands them out is a long way further than it sounds.

## Development

```sh
./build.sh && python3 -m http.server 4174 --directory docs
```

Edit `content.js` to change the material, then:

```sh
node tools/make-tiles.js && node tools/check-content.js && ./build.sh
```

`tiles.js`, `index.html` and `docs/` are generated — don't hand-edit them.
[CLAUDE.md](CLAUDE.md) has the architecture and the reasoning behind the parts that look
arbitrary.
