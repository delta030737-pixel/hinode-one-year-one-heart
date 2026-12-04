# Zo — the rival (v1.1)

Zo is Hinode's classmate since first year: quiet, observant, library committee, family runs Hondana Books,
plays Satie on the music-room piano when nobody is listening. He is a real competitor, not a villain.

## Relationships (all independent of your own Affection / Trust)

| Value | Meaning | Grows from |
|---|---|---|
| `hz` | Hinode's feelings for Zo (0–100) | time they spend together (once a day, slowly), his story events |
| `zh` | Zo's feelings for Hinode | time together, events |
| `ztrust` | trust between them | time together, events |
| `compat` | how well they fit (seeded per run, 38–72) | fixed per run, some events |
| `pz` | you ↔ Zo (−100 hostile … +100 friends) | talking, studying, how you treat him in events |
| `tension` | rivalry heat | being seen with Hinode near him; cools daily (faster once you're dating) |
| `conf` | Zo's confidence | time with her; drops when he sees you two close |
| Zo's mood | calm, thoughtful, happy, flustered, bothered, unsure, determined, hurting | daily from the above |

**Caps (no "time passes, Zo wins"):** Hinode's feelings for Zo stop at 49 until *A Small Promise*, at 69 until
*The Unspoken Feeling*, never above `25 + compat×0.8` (in some runs they are simply best friends), and at 55 while
she is dating you. Gains are slower while you see her often and faster when you've been away for days.

**Her decision** (*The Rival's Confession*) is `accept` only if she is not dating you, his promise and unspoken
feeling have happened, her feelings for him are ≥70, their trust ≥45, and what draws her to him clearly outweighs
what draws her to you (Affection, Trust, Understanding, time together, how you behaved at the turning point,
recent neglect). Otherwise she turns him down kindly.

Missed scenes still happen: if you aren't around, *A Small Promise* and *The Unspoken Feeling* happen off-screen
after a while and you hear about them (diary, Status ▸ Zo ▸ Things you heard).

## Events (`src/content/zo_events.js`)

First Encounter (+ fallback: he finds you) · The Familiar Face · A Quiet Conversation · Unexpected Invitation ·
The Empty Seat · After-School Encounter · A Small Promise (+ Promise Kept) · The Unspoken Feeling ·
A Moment of Jealousy · The Awkward Encounter · A Difficult Choice (his birthday present for her) ·
The Honest Conversation · Her Dream (joins the existing dream arc without replacing your part) ·
The Turning Point · The Rival's Confession · The Final Decision · Exam Results · Festival Night · Hatsumode.
Plus 9 conversations with Zo and 8 Hinode talks about him (absence, jealousy, friendship, conflict…).

## Interactions (when he's at your location)

Talk with Zo · Ask Zo about Hinode (free, once a day: a preference, her mood or where she'll be — if he trusts
you) · Study / Spend Time with Zo · Challenge Zo (quiz, race, piano, rhythm game, free throws, shogi) · Observe (free).
Relationship labels: Acquaintances, Mutual Respect, Friendly Rivals, Awkward Rivals, Competitive Rivals, Genuine Friends.

## Endings

New: **Someone Else's Sunrise** (Rival Ending — Hinode chose Zo) and **Two Paths, One Sunrise** (Mutual
Understanding — you and Zo respect each other, Pz ≥ 30 and an honest talk, without a romance past Crush).
Every original ending keeps its scene and gains a line about what became of Zo. Your romance (Dating and above)
always takes precedence. 12 endings in total.

## Save compatibility

Save version 4. Older saves load unchanged; `run.zo` is created from the run's seed on first load
(`ensureZo`), so Zo is reproducible. Exports include Zo; imports validate his values.
