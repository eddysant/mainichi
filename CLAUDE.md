# Mainichi — notes for agents

A daily Japanese micro-puzzle, built as vanilla JS in an IIFE with no dependencies and
no backend. `README.md` is the human-facing description; this file is the brief: how to
work on it, and the reasoning behind the parts that look arbitrary.

## Working on it

```sh
node tools/make-tiles.js && node tools/check-content.js && ./build.sh
```

Run that after touching `content.js`, and commit the generated files with the source.
`tiles.js`, `index.html` and everything in `docs/` are generated — never hand-edit them.

| path | what it is |
| --- | --- |
| `content.js` | the whole curriculum — hiragana, katakana, loanwords, kanji words, sentences, grouping puzzles. The one file to edit to change material. |
| `_game.js` | game logic, spaced repetition, streak, storage |
| `_head.html` | title, styles, markup |
| `tiles.js` | **generated** — round-three tile puzzles |
| `_legacy-ids.js` | **frozen** — the old positional curriculum order, for migrating `v:1` saves; never regenerate, never reorder |
| `tools/make-tiles.js` | generates `tiles.js` from the example sentences |
| `tools/check-content.js` | validates the content set *and* the generated tiles |
| `_standalone-head.html`, `_standalone-foot.html`, `_sw.js` | the PWA wrapper and offline shell |
| `build.sh` | builds both targets: single-file `index.html` for the Claude artifact, `docs/` for GitHub Pages |
| `.claude/launch.json` | dev-server config, serving `docs/` on port 4175; its path is relative, so run from the project root |

Two live targets: **https://eddysant.github.io/mainichi/** and the private Claude
artifact **https://claude.ai/artifact/FwKif2pUHtcNjvyPJiaiWb**. Both need republishing.

The content set carries 46 hiragana, 46 katakana, 75 katakana loanwords, 415 words,
25 hand-written sentences, 490 generated sentence puzzles and 28 grouping puzzles: 582
items on the four streams. How long that lasts is no longer a division — intake follows
the review backlog, so it is years, not 415 days. See *Capacity* below.

## Item ids, and why the curriculum can be edited

An item's id is the item itself: `w水`, `kあ`, `vコーヒー`. It used to be the position in
the array — `w0`, `w200` — and that quietly made the whole curriculum append-only.
Inserting 降る beside the other verbs shifted every id after it, so every saved review
schedule from that point on pointed at a different word: something mastered would come
back as new, and something never seen would be treated as scheduled. Appending instead
kept saves intact but put a word needed by day 20's example sentence at day 390.

So faces are the identity. They are unique within each stream and `check-content.js`
enforces it, because a repeated face would be two items sharing one schedule. Where an
item sits in the curriculum is still needed — the flashback means "the last ten days" —
but that is *ordering*, looked up when wanted, and it is no longer identity.

`_legacy-ids.js` holds the curriculum order as it stood under the old scheme. It is the
only record of what `w200` meant, so it is frozen. A save still marked `v:1` is remapped
through it once, on load, and rewritten as `v:2`. Every load also drops ids that name
nothing in the current content set, so removing a word can no longer leave a schedule
pointing at something that is not there.

**Where a new word goes.** Not at the end, and not next to a relative: a word is
inserted immediately before the earliest existing word whose sentence uses it, so it is
always taught before it is shown. Anchoring by topic instead put 浴びる on day 2 and
調べる on day 6, ahead of 猫 and 本.

## How the schedule works

Lessons advance by *plays*, not by calendar date, so a missed day never skips material —
it only breaks the streak. Review gaps are 1, 1, 2, 4, 8, 16, 32, 64, 120 plays. Schedule
entries are `{box, due, seen}` — the field is `box`, never `b`. `seen` counts *cold*
answers only, which is what makes it usable as "met on an earlier day": the check that a
new item's card was read does not raise it.

**A miss drops two boxes; a soft miss, one. Neither resets to the start** — and this is
load-bearing, not kindness. Resetting to box 0 meant reaching the last gap took eight
consecutive passes, which at any real accuracy never happens, so items churned forever in
the one-to-four-play boxes. Each one then demanded a review every couple of days, and the
demand summed past what the round could ask. See the next section.

A word can come up three times in one run once all five rounds are open — recall, writing
and listening — so an item is graded only once per run, and a later failure overrides an
earlier pass. Failing to *write* a word you recognised is the truer signal. The catch-up
round grades softly because six seconds is not long enough for a blank to mean the word
is gone.

Each day introduces the lowest item of each stream not yet seen. Taking the lowest unseen
item rather than the one at the lesson index means a stream added part-way through starts
at the beginning rather than skipping to wherever the learner had got to. On a day when
intake is throttled it is the streams with the fewest items so far that advance, or a
stream would starve for as long as the debt lasted.

Hiragana has no word stream of its own because it already has one: the kanji words are
drilled in both directions, and the reading direction is hiragana.

## Capacity: why intake follows the backlog

**The schedule used to compute due dates the round had no capacity to honour, which is
the same as having no schedule.** Four new items a day, eight question slots, two per
stream: the new ones took four slots and the other four had to cover everything ever
learned. Measured over 180 simulated days, it did not fall behind so much as diverge —

| day | met | due | asked | dropped | worst overdue |
| --- | --- | --- | --- | --- | --- |
| 14 | 56 | 50 | 8 | 46 | 5 plays |
| 30 | 120 | 113 | 8 | 109 | 13 plays |
| 180 | 347 | 310 | 8 | 303 | 88 plays |

An item met once on a card and next asked three months later cannot be answered, only
guessed — and the guess then drove the schedule, so a lucky one pushed the word further
out. That is the whole of "it's a lot of trial and error".

Three things hold it now, and all three are needed:

- **Intake follows the debt**, not the calendar: four new items while the backlog is under
  `EASE_AT`, two under `STOP_AT`, none above it. The start card says so in words, because
  a day that silently stops teaching looks broken.
- **The round grows when there is debt**, `SLOT_MIN` to `SLOT_MAX` questions.
- **Fill is by most-overdue globally**, after one guaranteed slot per stream. A flat two
  per stream kept the day a tidy shape and made the backlog undrainable: a stream behind
  by thirty could not borrow a slot from a stream that was straight.

The result is a bounded queue — backlog flat around 20, and **nothing more than a
fortnight past its date**, against 375 such items on the old rules. The cost is honest and
should not be "fixed" by loosening the gate: new material arrives at roughly 1–1.5 items a
day in the long run rather than four, so the curriculum takes years rather than 415 days.
That is the real rate at which a 90-second round can teach something and keep it taught.
The old four-a-day reached 567 items met by day 400 with 435 of them overdue; this reaches
~360 with none rotting.

## Teach before testing

Three rules, each fixing a measured way the round tested what it had never taught:

- **A new item's card names both directions it will be asked in.** 28% of all questions
  used to be the first time that direction had ever come up — a word met as a meaning,
  asked the next day for its reading. Saying so is not a hint; it is the difference
  between being tested and being ambushed.
- **The same-run question after a card does not move the schedule.** The card was ten
  seconds ago, so it is a check the card was read, not a memory of it. It still scores.
  The item joins the schedule in `teach()`, due tomorrow, and `quiz()` marks the question
  `fresh`; the first real test is the next day, in the same direction the card showed.
- **A miss opens the item's card and waits.** It used to show the right answer for 1.9
  seconds and move on, which is the shape of a test and not of a lesson. The item then
  comes round once more before the round ends — not scored and not graded again, since
  the miss already counted.

`renderGloss()` is the reference that did not exist: everything met, by stream, each row
opening to its sentence and next review. It is reachable from the start card, the done
card and a miss. It lists **met items only** — the whole curriculum would be a spoiler,
and a word's sentence uses words not yet taught.

## The test every round has to pass

**The learner is a beginner who cannot reliably read kana. For every screen, ask what
someone who knows no Japanese sees, and whether they can do anything with it but guess.**
Reviewed that way (2026-11-09) most rounds failed, and all for one reason: kana were put
on screen as though being shown a character once meant being able to read it.

| round | what a non-reader saw | now |
| --- | --- | --- |
| find the thread | kana, romaji and (briefly) English | kana and romaji; English only after solving — by request |
| recall, word → meaning | 水 over みず; コーヒー with nothing under it | the romaji, while any character is unknown |
| recall, kanji → reading | a bare kanji over four hiragana options | the meaning, and romaji under each option |
| recall, meaning → word | four options in katakana | romaji under each option |
| build the sentence | a tray of kana tiles, meanings shown only *after a wrong tap* | every tile: kana, romaji, meaning |
| write it | the reading in kana only, unlabelled keys | reading in kana and romaji, keys that say their sound |
| hear it | four options in hiragana | romaji under each option |
| catch-up | a bare word, two options, six seconds | no clock; asked like recall |
| example sentences | kana and English | kana, romaji, English |

Reading is earned per character and everything leans on that. `reads(c)` is true once the
character's own schedule entry reaches `READ_BOX` (box 4 — right four times running);
`needsAid(text)` is true while any character in it has not. Romaji appears wherever
`needsAid` says so and nowhere else, so the help fades at the speed the learner actually
learns and comes back after a miss. **Do not add a round, a prompt or an option list that
prints kana without going through `needsAid`.** The character questions themselves (あ →
which sound) are the only place it cannot apply, because there the sound is the answer.

Rules that follow from the same review:

- **Round three shows romaji on every tile, always** — not gated by `needsAid`. The
  learner reported it "useless" once the romaji had faded: knowing characters one at a
  time is not reading a whole word at a glance, and the round is about word order, not
  decoding. Placed tiles keep their romaji too, so the finished sentence reads back.
- **No tile repeats its own slot.** Particles and endings (を, です, ください) used to print
  their role, word for word what the slot above says, so 39% of tiles were placed by
  matching identical labels. They now print only kana and romaji, and a legend above the
  puzzle says what each one does (`PARTICLES`, and `ENDINGS` for endings that mark no
  word). The checker enforces both: no gloss equal to its role, and a legend line for
  every tile without a meaning, in the generated puzzles and the hand-written ones.
- **Katakana words wait until their katakana can be read.** Their romaji is nearly the
  English answer (koohii → coffee), so a right answer proved nothing and pushed the word
  out as "known". `aidedOnly(id)` parks such a word: introduced on its card, then left out
  of review, the backlog, the catch-up and the flashback until `needsAid` clears. A
  two-play ceiling was tried first and simulated at roughly half the pace (118 items by
  day 180 against 201) because the capped words hogged the slots the characters needed;
  parking keeps the pace (195) with nothing falsely known. Do not reintroduce the cap.
- **A clue must never cost a mistake.** Round three used to reveal tile meanings on a
  wrong tap and the write round gave its hint after three slips. Both made failing the
  only way to be taught. Meanings are on the tiles from the start; the write round has an
  "I don't know — show me" button.
- **"I don't know" is an answer.** Recall has a button for it. It counts as a miss and
  opens the card, and unlike a guess it cannot be right by luck — so it cannot push an
  unknown word out of the schedule.
- **Copying is not recalling.** When the write round shows the reading, the points still
  count (a beginner has to be able to win the day) but the word's review date is left
  alone, the same way a `fresh` question's is.
- **No clock on anything that teaches.** The catch-up was a coin toss against a timer; it
  now runs through `nextQ` as `run.mode="recap"`. Only the lightning round is timed, and
  it is a reward that can be skipped ("Not today"), scores only upward and never grades.
- **Every card can be heard, on a tap.** The teach card, the look-again card and each
  glossary entry carry "▶ Hear it" (a character as itself, a word by its kana — a kanji
  handed to the synthesiser can come back in the wrong reading) and "▶ Sentence". Romaji
  is a poor guide to the sound, and the device voice was already there for round five.
  Never auto-play: a card that speaks by itself is a phone making noise on a train. No
  Japanese voice on the device, no buttons — `jaVoice()` decides, as it does for round five.
- **A character card teaches the shape, not just names it.** It was the character, its
  romaji and "the sound 'a'" — a shape to be remembered by staring. `KANA_HOOKS` gives all
  92 a picture tying shape to sound, written for this app (none quoted from a course;
  keep it that way); katakana lean on the hiragana taught the same day where the two are
  related, since カ really is か without its spark. `TELL_APART` exists because the recall
  round deliberately offers look-alikes as wrong answers (ツ against シ) and nothing taught
  how to tell them apart — testing before teaching. Each entry is a **pair**, shown on a
  character's card, look-again card and glossary entry once the other has been met, so a
  note never names a character not yet taught; groups of three were split for that
  reason. Every pair also joins `LOOKALIKE`, so what the cards teach is what gets asked.
  The checker requires a hook for every character and only pairs of taught characters,
  each named in its own note.
- **The marks are taught where they appear.** ゛, ゜, small ゃゅょ, small っ and ー are in
  163 of the 490 words, and `reads()` counts が as readable as soon as か is — so once the
  romaji faded, the learner was expected to know that ゛ turns k into g without ever
  having been told. `baseMarks()` puts what the marks do on the base character's card
  (か: "with ゛ it becomes が"), and `wordMarks()` explains each mark a word carries on its
  card, look-again card and glossary entry (っぷ is "ppu", ジュー is "juu"). Both are
  derived from `DAKU`, `HANDAKU` and `romaOf()` rather than hand-written, so they cannot
  drift from the write round. A beat may be two characters — っしょ, ジュー — and both
  helpers take the whole beat; the first version said っし is "sshi" in 一緒に. Checked
  across all 582 items in a full-curriculum save: no empty romaji, and every small-っ note
  quotes a sound found in the word's own romaji.
- **Kanji get a hint too, in batches.** `KANJI_HOOKS` ties each kanji's shape to its
  meaning (the word teaches the reading) and shows on word cards, look-again cards and the
  glossary. A part is named only where it really is in the character; otherwise the hint
  says what it *looks like*. There are 385 kanji, so they are written in curriculum order,
  about a hundred at a time being what can be written carefully at once: batch one
  (2026-12-14, 110 kanji) covers the first 101 words, batch two (same day, 88 more) the
  first 200. **`check-content.js` prints the
  first word without full coverage — write the next batch well before a learner gets
  there**; at the documented pace (~195 items of all kinds by day 180) word 200 is well
  over a year away. A missing hint shows nothing rather than a placeholder.
- Sentence romaji comes from the sentence's own tiles (`sentRoma`), so は, へ and を are
  written wa, e and o exactly where they are particles. `romaOf()` was checked against
  all 415 stored readings with no mismatch; words with stored romaji use that instead.

## Two rounds that a beginner could not win

Both were reported as "entirely guessing", and both were, for reasons that measured
cleanly. Neither is a difficulty setting to be tuned back up.

**Round one shows the sound, not the meaning — the learner's call, do not reverse it.**
A clue row is `["ねこ","neko","cat"]`. Showing the English with each clue was tried
(2026-11-04) and rejected by the learner a week later as too easy: with "shirt, trousers,
coat" on screen there is nothing left to work out. Each clue turns over with its romaji
only, and the meanings appear together once the thread is named. This is the one round
where less help is the deliberate setting.

**Its distractors could be true.** Most categories describe meaning, but "Katakana
loanwords" and "The five vowels" describe the writing, and those cut across the rest:
Clothing, Sports, Things with a screen and Things on a desk are each made entirely of
katakana loanwords, so offering that category against them put two true answers on screen
and marked one wrong. `alsoTrueOf()` in `r1()` filters them out, and `check-content.js`
prints which groups have the clash so the filter cannot silently stop covering them.

**Round four asked for characters never taught.** It picks a kanji word and asks for its
reading on a kana keyboard. Measured against the hiragana stream's one-a-day:

| day | hiragana taught | words it could ask | fully spellable | kana known in them |
| --- | --- | --- | --- | --- |
| 5 | 5 | 4 | 0% | 13% |
| 10 | 10 | 9 | 11% | 32% |
| 30 | 30 | 29 | 45% | 71% |
| 46 | 46 | 45 | 100% | 100% |

So for the first six weeks it asked learners to produce characters they had never seen,
and it had been promoted to day one on the argument that production beats recognition —
true, but not of a task that cannot be attempted. Two changes, which work together:

- **The keyboard is the kana you have met, plus any the word needs, one tap each.** It
  was the whole gojūon in two taps, consonant row then vowel, which demands knowing which
  row a character lives in before you can type it — a later lesson than this round is
  for. Day two is a three-key keyboard. Keys for characters not yet met are dashed.
  Marks stay a second tap, because ず really is す with a mark.
- **The reading is on screen while any character in the word is still unmet**, so the job
  is finding the keys. Once every character has been taught it comes off and the word is
  produced from its meaning, which is the real test. Scoring is identical either way — a
  beginner has to be able to win the day, and the scaffold retires itself per word.
  ("Unmet" was later tightened to "not yet readable" — see `needsAid` above.)

## Example sentences

Every word carries one — all 415 words and all 75 loanwords, 490 in total, with no two
sharing a sentence. A gloss says what a word points at; only a sentence says what it
does — 好き takes が and not を, a hat is かぶる but trousers are はく, medicine is drunk,
and no English equivalent will ever tell you that. 49 of them carry a note saying so, the
ones where the English alone would mislead. Characters have none, because a character is
not used in a sentence, it is spelled with.

Coverage is complete and the checker holds it there: a word added without a sentence
fails the check, because it would be taught as a bare gloss.

## Why the wrong answers are the ones they are

Every round but the writing round shows you the answer somewhere on the screen, so the
wrong answers decide whether a question measures anything. They used to be drawn
uniformly at random, and that quietly made the day guessable: **96% of questions carried
no near-miss at all**, and for kanji words **the right answer was the only option the
learner had ever seen 72% of the time**. So a day could be scored 16/16 by spotting which
word came up on today's card — and because a correct answer advances the review box, each
lucky guess pushed that word from tomorrow out to two plays, then four, then eight. The
score was lying to the schedule, which is the worst thing it could do: it removed from
the rotation exactly the words that had not been learned.

Two rules fix it. Options are drawn from **what the learner has already met**, so being
the only familiar word on screen is no longer a cue. And they are chosen for being
**close to the answer**: kana that look alike (ツ/シ, あ/お) or share a consonant or a
vowel, words from the same grouping category or of the same kind, readings scored by the
same soundalike function the listening round uses.

**Both rules had to be applied three times, because a fix to one round is not a fix to
the others — grep for the other callers.** The rounds that only come round on certain days
had never been played. The listening round drew its options from the whole word set and
scored equal length as a resemblance worth three points, which put every two-mora word in
contention: だれ scored 132 words alike, so the round offered ねこ and いぬ against it, and
56% of a day-75 learner's options were words never met. Sharing no kana with the answer
now scores zero, and the options come from met words first. The catch-up and the
lightning round picked their single wrong answer uniformly at random, so on day seven the
catch-up asked 猫 against "to begin", a word from day 340. With two options an unmet
answer is not a distractor but a pointer at the other one; the lightning round now uses
the same scored, met-first pool as round two, and the catch-up is no longer a two-option
round at all.

Recognition still cannot prove recall, which is why one word a day is spelled out with
nothing on screen to recognise. Writing used to be gated behind a streak, until the gate
turned out to be the mistake: a day of guessing right feels like learning and is not, so
the round that cannot be guessed is the one that should never have waited.

The listening round stays shut until the habit is there, because it needs a device voice
and would be a reason to quit on day three. The streak it checks is the *best* one, never
the current one: a round earned by three weeks of showing up should not slam shut again on
the first day missed.

## Where the sentence puzzles come from

`tools/make-tiles.js` turns the example sentences into round-three puzzles and writes
`tiles.js`. Japanese is written without spaces, so the tiles have to be recovered by
parsing, and the danger is not failing to parse — it is parsing confidently and wrongly.
くるまでいきます ("I go by car") also reads as くる・まで・いき ("came-until-go"), and a
wrong split in the one round whose whole job is word order would teach the opposite of
the truth.

So the tool never guesses. A sentence earns a puzzle only when exactly **one**
grammatically valid parse exists; ambiguity is a rejection. Uniqueness alone is not
enough, because it still accepted そら・は・あお・い・です — い is the stem of いる, and
いです is not Japanese. So every generated form carries the shape it is (dictionary form,
polite stem, て-form, past adjective) and every ending states which shapes may precede
it: ます takes a stem, ください and います take a て-form, です takes a noun or an adjective
and never a verb stem. Two particles may not sit side by side, since をの is a parse and
not a sentence.

**The ending cannot be settled before the parse.** ねこがいます is ねこ・が・い + ます,
while こまっています is こまって + います: the same characters split two ways, and only a
successful parse of what comes before can say which. Taking the longest ending first got
it wrong in both directions. So every possible ending is tried and they all feed one
uniqueness test.

**Fewest tiles decides between valid parses**, because a whole word beats the same
characters in pieces: はなします is はなし・ます, not はな・し・ます. That tie-break is only
safe once the shape rules are in place — it is what made くる・まで・いき win on an earlier
attempt, when nothing yet refused a dictionary-form verb mid-sentence. A tie is still a
rejection.

**Conjugation class comes from the word's own example sentence.** A る verb could be
either class, and the difference matters: 知る is godan, so its polite form is 知ります and
a stem of し is not a form of it at all — which is what made it collide with する and cost
every noun+します compound. Nothing in the word list says which class a verb is in, but
its sentence does, since the checker guarantees the sentence contains it: 知る's reads
しっています, and って is godan.

**Licensing is by name, not by inference.** A noun in front of する is one verb (勉強 +
します), and a て-form hands straight on to another verb (かさを もって いきます) — the one
place a verb may stand mid-sentence. Adjectives before their noun, time words, adverbs,
counters, pre-noun words and connectors are the things allowed to stand without a
particle after them, and each is listed rather than inferred: relaxing the rule instead
cost 60 puzzles and four times the ambiguity.

Part of speech comes free from the glosses: every verb and only a verb is glossed
"to ...", and an い-adjective is the one written with its い after a kanji, which 先生 is
not. That last rule needed one correction: a word written in kana alone that happens to
end in い is not an い-adjective, so におい was being called one, and きれい — a な-adjective
— along with it. Calling a noun an adjective both mislabels the tile and licenses it to
stand in front of a noun, which is how a mis-split gets through. The two genuine
kana-only adjectives, やさしい and おいしい, are named in a list; a な-adjective is labelled
by the な that follows it.

**ください and the progressive います are separate tiles**, not inflection riding on the
verb, because the て form before them is the whole lesson. Merging them left こまっています
as a single tile with no order to get right. ください may also follow a noun or a particle,
since はんぶんください and あついコーヒーをください are whole requests with no verb in them.

**When coverage jumps, audit before believing it.** 100% coverage is also what a weakened
rule looks like. The audit of the last pass found a wrong puzzle that had been shipping
since long before it: はじめてにほんへいきます was tiled as はじめて|に|ほん|へ|いきます,
cutting 日本 in half and glossing ほん as "book". It survived because はじめて was not in
the adverb list, so the correct four-tile parse was invalid and the five-tile mis-split
was the only one left standing. An unlicensed word does not merely lose a sentence; it can
hand the prize to a mis-parse. The checker now enforces that no run of tiles may spell a
word the curriculum teaches, with the one genuine coincidence named by hand (つくえのうえ
にほんがあります is "a book on the desk", where に + ほん really is the right split).

Rejects have unrelated causes — classify them before fixing. The last 37 were five
separate things: six words the sentences used and the curriculum never taught; a dozen
adverbs and time words the parser would not let stand bare; six function-word entries
duplicating real curriculum words, so every sentence using one parsed twice over with two
different glosses and was thrown out as *two readings*; counters and pre-noun words; and
three sentences joined by だから, でも or それから, which now earn a puzzle with a tile for
the full stop between the clauses.

## Validation by re-derivation

`tools/check-content.js` re-tests the committed `tiles.js` rather than trusting the tool
that wrote it: the tiles must rejoin to the exact sentence they came from, every role must
be one the round can describe in words, no puzzle may open with a particle or put two in a
row, and no run of tiles may spell a curriculum word.

It validates the content set the same way: every word's romaji is re-derived from its kana
and compared, readings and meanings must be unique (two words sharing a reading would make
a listening question unanswerable), every reading must be typeable on the round-four
keyboard, every grouping answer must exist as a selectable category, and every example
sentence must contain the word it illustrates — its stem counts, since a conjugated verb
never contains its dictionary form, and 来る and する are named outright because they
change stem completely.

## Verification

The rounds that only come round on certain days are the ones that carry bugs, so drive
them in the browser rather than reasoning about them: seed `localStorage` for the day you
want, unregister the service worker, clear caches, drive the DOM with JS, and hard-reload
with `?v=Date.now()` to defeat caching. Clear the seed afterwards. A seeded save that
behaves oddly is usually the seed — check the field names against `_game.js` before
believing you have found a defect.

## No backend

There is none, deliberately, and that is why the reminder is a downloadable calendar file
rather than a push notification. Real web push would need a server to hold subscriptions
and a key pair; it has been offered and not accepted. Do not add it unprompted.

**The artifact build publishes with `capabilities: {db: {}, user: {}, downloads: true}`.**
A non-empty `capabilities` object is a *full-set* declaration — anything stored but not
restated is revoked — so a publish that passes only `{downloads: true}` silently turns off
cloud sync, and every player's progress stops following them between devices. Restate all
three, or omit `capabilities` entirely to carry the stored set forward.

`db` and `user` are the cloud save (`initCloud` writes `data/users/<id>/progress`).
`downloads` is the reminder. The artifact viewer hands a visitor a file only in a fixed
list of extensions, and until contract 0.2.109 **`.ics` was not on it**, so `zipOne()`
wrapped it in a stored (uncompressed) zip, which is. `saveReminder()` now sends the
`.ics` itself — an iPhone opens it straight into Calendar instead of making you unzip it
in Files — and falls back to the zip on `rejected_extension` or `extension_not_enabled`,
because `.ics` is on the platform's second list, which a view can have switched off. That encoder is forty lines and no dependency —
local header, central directory, EOCD, with a CRC32 table — and its output has been
checked against `unzip -t` and Python's `zipfile`. Keep it that way rather than reaching
for a zip library.

The reminder card opens on the "use the installed version" link and only swaps in the
time picker once `claude.use("downloads")` resolves non-null, because it may resolve late
or never, and a button that turns out to do nothing is worse than a link. Each rejection
code gets its own sentence: `declined` and `rate_limited` leave the control in place,
anything else falls back to the link and offers no retry.

**Backup is a text code, because there is nowhere else to put it.** On GitHub Pages the
whole of someone's progress is one `localStorage` key, and deleting the home-screen app,
clearing Safari's data or changing phones loses it — a long streak lost that way is the
likeliest way the habit ends. `backUp()` deflates the save (`CompressionStream`,
`deflate-raw`), base64url-encodes it behind a version tag — `MNC1.` compressed, `MNC0.`
plain JSON where the stream API is missing — and hands it to the share sheet, falling back
to the clipboard and then to a selectable text box. About 1.6k characters at day 30, 7k
with the whole curriculum met. `decodeSave()` finds the tag anywhere in what is pasted and
ignores whitespace, because Notes and mail wrap long lines; it then runs the save through
`readyState()` like any other load. Restoring over existing progress takes a second tap
that states both days, and warns when the code is older. A restore is a snapshot: days
played since the code was made are not in it, so `settleStreak()` runs on it honestly.
The start and done cards say when the last backup is a week or more behind; with cloud
sync on (the artifact) that line is informational only. Verified by backing up a day-30
save, clearing storage, and restoring from a line-wrapped copy: identical, field for field.

Exactly one request goes to a third party: the Google Fonts stylesheet. A German court
held in 2022 that embedding it without consent breaches the GDPR. For a personal site with
one user it is academic; self-hosting the fonts or dropping them for the system stack
already in the font list has been offered and not accepted.

## Dependencies, and keeping them current

There are almost none, on purpose, and each one that exists either updates itself or
is moved by hand on every publish. Check this list rather than assuming.

| dependency | how it stays current |
| --- | --- |
| npm / packages | none — no `package.json`, no lockfile. The tools use Node built-ins only (`fs`, `path`). Keep it that way. |
| Google Fonts | the `css2` URL names no version, so Google always serves the latest. The service worker caches the files per build, and every build retires the old cache. |
| Service worker cache | `build.sh` stamps `sw.js` with the build time, so each deploy installs a new cache and deletes the old one. |
| The app itself, on an installed phone | the page request is **network first** (`pageFirst` in `_sw.js`), with `no-cache` to get past GitHub Pages' ten-minute `max-age`, so a deploy shows on the first launch after it. Offline, or after 3 s with no answer, the cached copy opens. It was cache first, which made every update appear on the *second* launch — do not put the page back under the cache-first branch. |
| GitHub Pages | GitHub's own builder serves `docs/`; there are no workflows to pin. |
| **Artifact runtime contract** | **the one real pin, and it does not move by itself.** See below. |

**Upgrading the artifact contract — do it on every publish.** The artifact runs the
`window.claude` contract it was last published against; a plain republish keeps it. Each
publish result reports the stored contract and the newest. When they differ:

1. Load the `artifact-capabilities` skill; the newer version's `.d.ts` files are
   extracted beside the pinned one.
2. Diff the four surfaces this page calls — `claude.d.ts` (`use`), `user.d.ts`
   (`id()`), `db.d.ts` (`doc()`, `get()`, `set()`, `exists`, `data()`) and
   `downloads.d.ts` (`save()` and its error codes). New error codes get their own
   sentence in `setupReminder()`; anything else falls back to the hosted link.
3. Publish with `contract` set to the exact version you diffed (not `'latest'`, which
   could land on one nobody has read), and with `capabilities` restated in full.

Moved 0.2.89 → 0.2.99 on 2026-11-27: no call changed shape; `downloads` gained
`host_unavailable`, now answered by name. Moved 0.2.99 → 0.2.100 on 2026-12-02: all four
surfaces identical. Moved 0.2.100 → 0.2.109 on 2026-12-08: no call or error code changed;
`.ics` joined the downloads allowlist, so the reminder sends it unzipped (see *No
backend*), and `use()` may now take 60+ s to resolve `null` where no viewer answers,
which the page already tolerates — nothing waits on it. The extracted `.d.ts` files get
cleaned from `/private/tmp`; `describe_capabilities` with `types: true` (and the
artifact's `slug`, for the pinned version) serves both sides of the diff. Moved 0.2.109 →
0.2.110 on 2026-12-14: downloads types identical but for three CAD formats on the
allowlist; the `db` and `user` guides describe the same calls.

## Offered and not accepted — do not build unprompted

- scaling the writing round with the streak, plus an English→Japanese recall direction
- explicit teach cards for conjugations (negatives, past, て-form)
- real web push via a Cloudflare Worker
- self-hosting or dropping Google Fonts
