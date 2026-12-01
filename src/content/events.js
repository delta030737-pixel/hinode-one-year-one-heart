// Story, milestone, seasonal, chain, hidden and encounter events.
// phase: 'slot_start' (before choosing an action) | 'arrive' (entering a location) | 'hangout' (spending time with her)
//        'after_action' (after an activity) | 'day_end' (night)
import { dayOf, nthWeekday, dateOf } from '../calendar.js';
import { stageCheck } from '../affection.js';
import { hasMemory, openPromise } from '../memory.js';

const H = (h, f, e) => ({ h, f, e });
const N = (n) => ({ n });
const P = (p) => ({ p });
const S = (s, t) => ({ s, t });

const D = (m, d) => dayOf(m, d);
const ready = (to) => (run) => stageCheck(run, to).ok;

export const EVENTS = [
  // ============================================================ PROLOGUE
  { id: 'prologue', phase: 'slot_start', day: 0, slot: 0, prio: 100, bg: 'riverside', music: 'spring', lines: [
    { bg: 'riverside' },
    N('April 1st. Spring break. The cherry trees along the river are in full bloom.'),
    N('One year from today, everything will be different. You just don\'t know it yet.'),
    N('Click. The sound of a camera shutter, somewhere very close.'),
    { show: 'stand_smile' },
    H('Hehe. Got you. That\'s a great "startled junior" face.', 'grin', 'excite_marks'),
    N('Hinode Kurosaki. Third-year. Photo club. Infamous for teasing anyone younger than her — and, for reasons you have never understood, especially you.'),
    H('Don\'t look so surprised! We met last year, remember? When you fell into the shrine pond chasing my lens cap?', 'wink_heart'),
    { choice: [
      { t: 'How could I forget. My shoes still squeak.', tone: 'joke', r: { great: [H('Ahaha! I still have the photo, you know. It\'s my phone wallpaper.', 'grin')], default: [] } },
      { t: 'I remember. You laughed for ten minutes.', tone: 'honest', r: { good: [H('Eleven. I timed it. ...Then I helped you out. Don\'t forget that part.', 'neutral')] } },
      { t: 'I remember you. Hard to forget.', tone: 'flirt', r: { great: [H('O-oh? Smooth, for someone who was soaking wet.', 'blush')], ok: [H('Ehh? Was that a line? From YOU?', 'surprised', 'question')], bad: [H('Ehh, okay. Bit weird, {jr}.', 'surprised')] } },
    ] },
    H('Anyway! It\'s my last year at Asahigaoka. Third-years have to make every day count, right?', 'neutral'),
    H('So... try to keep up with me, {jr}. If you can.', 'grin'),
    { show: null },
    N('She walks off under the cherry blossoms, camera swinging from her wrist. One year. Three moments a day.'),
    N('[How to play] Each day has three slots: Morning, Afternoon and After School (Evening on days off). Choose where to go and what to do. Find Hinode, learn who she is, and remember what matters to her.'),
    { fx: { met: true, mem: { id: 'first_meeting', cat: 'first', title: 'Under the cherry blossoms', text: 'April 1st. Hinode photographed your startled face by the river and dared you to keep up with her.', weight: 5, album: true, face: 'grin' } } },
  ] },

  { id: 'hanami', phase: 'slot_start', day: D(4, 4), slot: 1, prio: 80, bg: 'park', lines: [
    { bg: 'park' },
    N('Your phone buzzes. A message from an unknown number... no, it\'s the photo club group chat. How did you get added to this?'),
    S('Photo Club', 'Hanami at Kotori Park NOW. Bring snacks. — Hinode (the club president, so this is an order)'),
    { choice: [
      { t: 'Go to the park.', fixed: 'ok', noAp: true, then: [
        { show: 'cheer' },
        H('You came! And you brought... onigiri? Ehehe, good junior!', 'wink_heart', 'note'),
        N('Under the petals, the club eats, laughs and takes far too many photos of the same tree.'),
        H('Hold still, {jr}. Petal on your head. Perfect.', 'grin'),
        { show: null },
        { fx: { met: true, ap: 8, pmood: 8, mem: { id: 'hanami', cat: 'season', title: 'Cherry blossom viewing', text: 'The photo club\'s hanami. She photographed a petal on your head.', weight: 3, album: true, face: 'wink_heart' } } },
      ] },
      { t: 'Stay home (keep your afternoon).', fixed: 'ok', noAp: true, fx: { refund: true }, then: [N('You decide not to go. Maybe next time.')] },
    ] },
  ] },

  { id: 'opening', phase: 'slot_start', day: D(4, 8), slot: 0, prio: 80, bg: 'classroom', lines: [
    { bg: 'classroom' },
    N('First day of the new school year. Class 2-B. New homeroom, same faces.'),
    N('The door slides open in the middle of attendance.'),
    { show: 'stand_happy' },
    H('Excuse me~! Delivering a forgotten lunch to my dear junior!', 'grin', 'excite_marks'),
    N('The entire class turns to stare at you. You did not forget your lunch. You don\'t know what is in this bag.'),
    H('Bye-bye! Study hard, {jr}~', 'wink_heart'),
    { show: null },
    N('Inside the bag: a single strawberry daifuku and a note. "Payment for being my model. — H."'),
    N('At lunch she\'s back, sitting at the empty desk by the window as if she owns it, chin in her hands.'),
    { cg: 'classroom_smile' },
    H('What? Second-years have the best view of the cherry trees. I\'m just borrowing it, {jr}~', 'tease'),
    { cg: null },
    { fx: { met: true, ap: 5, rep: 3, mem: { id: 'lunch_delivery', cat: 'first', title: 'The fake lunch', text: 'She burst into your classroom to "deliver your lunch", then stole the desk by the window at lunch.', weight: 3, album: true, cg: 'classroom_smile' } } },
  ] },

  { id: 'golden_week', phase: 'slot_start', day: D(5, 4), slot: 0, prio: 60, when: { metMin: 2 }, bg: 'wagashi', lines: [
    { bg: 'wagashi' },
    N('Golden Week. Walking past Kurosaki-do, you see a queue out the door — and Hinode, flustered, behind the counter.'),
    { show: 'chibi_head_shock' },
    H('{JR}! Thank god! Can you wrap boxes? Please? Mum\'s back is bad and Dad\'s at the supplier!', 'surprised', 'exclaim'),
    { choice: [
      { t: 'Roll up your sleeves.', tone: 'support', fx: { money: 2000, stat: { cha: 2 }, energy: -15, flag: 'knows_shop', counter: { shop_helped: 1 } }, r: {
        default: [N('Three hours of folding paper and tying string later, the queue finally clears.'), { show: 'stand_happy' }, S('Mrs. Kurosaki', 'Thank you, dear. Hinode talks about you, you know.'), H('MUM!', 'blush', 'swirl'), { fx: { mem: { id: 'gw_help', cat: 'place', title: 'Golden Week rush', text: 'You helped wrap boxes at Kurosaki-do. Her mother said Hinode talks about you.', weight: 3 } } }] } },
      { t: 'Sorry, I have plans. (keep your morning)', fixed: 'ok', noAp: true, fx: { refund: true, flag: 'knows_shop' }, then: [H('Ah— okay! No worries! Go, go!', 'tired')] },
    ] },
    { show: null },
  ] },

  // ============================================================ MILESTONE: STAGE 2 (umbrella)
  { id: 'ms_umbrella', phase: 'slot_start', slot: 2, prio: 95, when: [{ stage: 1, stageMax: 1 }, { fn: ready(2) }, { weather: ['rain', 'storm'] }], forceRain: true, bg: 'station', lines: [
    { bg: 'station' },
    N('A sudden downpour. You take shelter under the station awning. Someone is already there.'),
    { show: 'stand_front2' },
    H('Ah... {jr}. Don\'t tell me you forgot your umbrella too.', 'sad'),
    N('You have one. A small, cheap, convenience-store umbrella. Barely big enough for one.'),
    { choice: [
      { t: '"We can share. If you don\'t mind."', tone: 'sincere', fixed: 'great', r: { default: [
        H('...Sh-share? Like... under the same...?', 'blush', 'swirl'),
        H('...Okay. Just to the shopping street. Don\'t get any ideas.', 'blush'),
        N('Her shoulder presses against yours. The rain drums on the plastic. Neither of you says anything for a long time.'),
        H('...Your shoulder\'s soaked. You\'ve been tilting it toward me this whole time, haven\'t you.', 'blush'),
        H('Idiot. ...Thanks.', 'love', 'heart'),
      ] } },
      { t: 'Hand her the umbrella and run.', tone: 'support', fixed: 'great', r: { default: [
        H('Wait— {jr}! You\'ll get soaked!', 'surprised', 'exclaim'),
        N('You\'re already gone. Behind you, you hear her shout something you can\'t quite make out.'),
        N('The next day, the umbrella is returned to your shoe locker with a note: "Idiot. Thank you. — H ♡". The heart has been scribbled out. Badly.'),
      ] } },
    ] },
    { show: null },
    N('Something has shifted. You both feel it.'),
    { fx: { stageUp: true, met: true, mood: 'shy', moodLock: 2, mem: { id: 'shared_umbrella', cat: 'milestone', title: 'One small umbrella', text: 'The day of the sudden rain. Something shifted between you.', weight: 5, album: true, face: 'blush' } } },
  ] },

  // ============================================================ ARC: her dream & her family
  { id: 'tanabata', phase: 'slot_start', day: D(7, 7), slot: 2, prio: 70, when: { metMin: 4 }, bg: 'shotengai', lines: [
    { bg: 'shotengai' },
    N('Tanabata. Bamboo branches line the shopping street, heavy with paper wishes.'),
    { show: 'stand_smile' },
    H('{JR}! Write a wish! It\'s mandatory. I\'m the wish police.', 'grin'),
    { choice: [
      { t: 'Wish: "To spend more time with Hinode."', tone: 'flirt', r: { great: [H('Y-you can\'t write that where people can SEE it!', 'blush', 'swirl'), N('She ties it as high as she can reach anyway.')], bad: [H('Ehh... that\'s kind of embarrassing, {jr}.', 'surprised')] } },
      { t: 'Wish: "For senpai\'s dream to come true."', tone: 'sincere', r: { great: [H('...You don\'t even know what my dream is.', 'sad'), H('...Thank you, though.', 'blush', 'heart')] } },
      { t: 'Wish: "Infinite money."', tone: 'joke', r: { great: [H('Ahaha! Honest! The gods respect honesty.', 'wink_heart')] } },
      { t: 'Skip it. (keep your evening)', fixed: 'ok', noAp: true, fx: { refund: true }, then: [H('Boo. Fine.', 'annoyed')] },
    ] },
    { if: { fn: (run) => !run._refund }, then: [
      N('You catch a glimpse of hers before she ties it: "Let me be brave enough."'),
      { fx: { met: true, flag: 'future_hint', mem: { id: 'tanabata', cat: 'season', title: 'Tanabata wishes', text: 'Her wish on the bamboo: "Let me be brave enough."', weight: 3, album: true, face: 'neutral' } } },
    ] },
    { show: null },
  ] },

  // Summer festival invitation: by postcard (summer break) if she hasn't asked in person
  { id: 'festival_invite', phase: 'day_end', day: (run) => run.world.festivalDay - 6, prio: 70, when: { notMem: 'promise_festival' }, lines: [
    N('A postcard in your mailbox. A photo of fireworks over the river, with handwriting on the back:'),
    { byStage: {
      1: [N('"Summer festival on the riverside, Saturday! The whole photo club is going. You should come too, {jr}. — H."')],
      2: [N('"Summer festival, Saturday evening. Meet me at the takoyaki stand at 7? Just us. ...If you want. — H."')],
      3: [N('"Our first summer festival as a couple!!! Saturday, 7pm, takoyaki stand. Wear a yukata or I\'ll riot. — Your Hinode ♡"')],
    } },
    { choice: [
      { t: 'Promise to go.', fixed: 'good', noAp: true, fx: { promise: { id: 'festival', text: 'Meet Hinode at the summer festival (Festival Grounds, evening).', day: (run) => run.world.festivalDay, slot: 2, loc: 'festival' } }, then: [N('You put the postcard on your desk where you\'ll see it every day.')] },
      { t: 'You might be busy...', fixed: 'ok', noAp: true, then: [N('You put the postcard in a drawer.')] },
    ] },
  ] },

  { id: 'festival_date', phase: 'arrive', loc: 'festival', prio: 90, when: { fn: (run) => run.day === run.world.festivalDay }, bg: 'festival', music: 'festival', lines: [
    { bg: 'festival' },
    N('Lanterns sway overhead. The air smells like grilled squid and gunpowder.'),
    { if: { promise: 'festival' }, then: [
      { show: 'cheer' },
      { byStage: {
        1: [H('{JR}! Over here! The others went to get kakigori. You came!', 'excited', 'exclaim')],
        2: [H('You came! I mean— of course you came. You promised.', 'blush'), H('...I was kind of worried you wouldn\'t.', 'shy')],
        3: [H('There\'s my date! Let me look at you!', 'love', 'heart')],
      } },
      { if: { fn: (run) => run.outfits.includes('yukata') }, then: [
        H('...Oh. You wore a yukata.', 'blush'),
        H('It suits you. Like, really suits you. Stop looking at me while I\'m saying this!', 'blush', 'swirl'),
        { fx: { ap: 15, mem: { id: 'yukata_noticed', cat: 'moment', title: 'The yukata', text: 'You wore a yukata to the festival. She couldn\'t stop looking.', weight: 3 } } },
      ] },
      N('Goldfish scooping. You catch one. She catches zero and accuses the net of fraud.'),
      { fx: { keep: 'festival', met: true, date: true } },
      N('Then the first firework blooms over the river.'),
      { show: 'stand_smile' },
      H('...Hey, {jr}. Look up.', 'love'),
      { cg: 'festival_night' },
      N('Lanterns sway. The sky over the river cracks open in gold and pink.'),
      { cg: null },
      { if: { fn: (run) => run.hin.stage === 2 && ready(3)(run) }, then: [
        { fx: { flag: 'confess_now' } },
      ], else: [
        N('Gold and red light washes over her face. She forgets to take a single photo.'),
        { fx: { ap: 25, trust: 5, mem: { id: 'fireworks', cat: 'season', title: 'Summer fireworks', text: 'Fireworks over the river. She was so busy watching she forgot to take a photo.', weight: 5, album: true, face: 'love', cg: 'festival_night' } } },
      ] },
    ], else: [
      N('You spot Hinode by the shooting gallery, laughing with the photo club.'),
      { show: 'stand_happy' },
      H('Oh! {jr}! You came after all? Come watch the fireworks with us!', 'surprised'),
      N('You end up standing a little apart from the group, next to her, watching the sky.'),
      { fx: { met: true, ap: 12, mem: { id: 'fireworks_group', cat: 'season', title: 'Festival night', text: 'You ran into Hinode at the festival and watched the fireworks beside her.', weight: 3, album: true, face: 'wink_heart' } } },
    ] },
    { show: null },
  ] },

  // ============================================================ MILESTONE: STAGE 3 (confession)
  { id: 'ms_confession', once: false, phase: 'hangout', prio: 95, when: [{ stage: 2, stageMax: 2 }, { any: [{ fn: ready(3) }, { flag: 'confess_now' }] }, { fn: (run) => run.day - run.hin.confessFailDay >= 2 }], lines: [
    { if: { flag: 'confess_now' }, then: [N('The fireworks keep blooming. Your heart is louder than any of them.')], else: [N('The moment feels right. The words have been sitting in your chest for weeks.')] },
    { show: 'stand_front' },
    H('...{jr}? You\'ve got a weird look on your face. Are you okay?', 'curious', 'question'),
    { choice: [
      { t: '"Hinode. I like you. Not as a senpai."', tone: 'sincere', bias: 1, need: { con: 25 }, r: {
        great: [H('...', 'surprised'), { cg: 'hands_clasped' }, H('...Took you long enough, idiot.', 'shy', 'swirl'), H('I like you too. I\'ve liked you since you fell in that stupid pond.', 'love', 'heart'), { cg: null }, { fx: { stageUp: true, mood: 'romantic', moodLock: 3, mem: { id: 'confession', cat: 'milestone', title: 'Confession', text: '"Took you long enough, idiot. I like you too."', weight: 6, album: true, face: 'love', cg: 'hands_clasped' } } }],
        good: [H('...!', 'surprised'), { cg: 'hands_clasped' }, H('...Me too. Ugh, I can\'t believe you said it first!', 'shy', 'swirl'), { cg: null }, { fx: { stageUp: true, mood: 'romantic', moodLock: 3, mem: { id: 'confession', cat: 'milestone', title: 'Confession', text: 'You told her you liked her. "Me too. Ugh, I can\'t believe you said it first!"', weight: 6, album: true, face: 'blush', cg: 'hands_clasped' } } }],
        ok: [H('I... I need a minute. That\'s not a no. I just... wasn\'t ready today.', 'blush', 'drops'), { fx: { call: (run) => { run.hin.confessFailDay = run.day; } } }],
        bad: [H('W-wait. Not now, {jr}. I\'m not... I can\'t think straight today. Ask me again, okay? Another day.', 'sad'), { fx: { call: (run) => { run.hin.confessFailDay = run.day; } } }],
      } },
      { t: '"So... wanna go out with me? Ha. Kidding. Unless...?"', tone: 'tease', need: { cha: 25 }, r: {
        great: [H('...Unless? Unless WHAT? Finish the sentence, coward!', 'grin'), P('...Unless you\'d say yes.'), H('Pfft. ...Yes. Obviously yes, you idiot.', 'love', 'heart'), { fx: { stageUp: true, mood: 'romantic', moodLock: 3, mem: { id: 'confession', cat: 'milestone', title: 'Confession', text: 'A half-joking confession. "Obviously yes, you idiot."', weight: 6, album: true, face: 'love' } } }],
        bad: [H('...Don\'t joke about stuff like that.', 'annoyed'), { fx: { call: (run) => { run.hin.confessFailDay = run.day; } } }],
      } },
      { t: 'Lose your nerve. "Nothing. Never mind."', fixed: 'ok', noAp: true, fx: { call: (run) => { run.hin.confessFailDay = run.day; } }, then: [H('...Okay. If you say so.', 'sad')] },
    ] },
    { fx: { unflag: 'confess_now' } },
    { show: null },
  ] },

  { id: 'arc_portfolio', phase: 'hangout', loc: 'clubroom', prio: 70, when: [{ stage: 2 }, { flag: 'knows_dream' }, { month: [9, 10] }], lines: [
    N('Prints cover every surface of the club room. Hinode stands in the middle, chewing her thumbnail.'),
    H('Cultural festival exhibit. I need six photos. I have sixty. Help.', 'tired'),
    { choice: [
      { t: 'Pick the ones with people in them. That\'s your thing.', tone: 'sincere', need: { cre: 30 }, fx: { flag: 'helped_portfolio', trust: 5 }, r: { default: [H('...People. The second before they smile. You remembered.', 'blush'), H('Okay. Okay! These six. This is it!', 'excited', 'exclaim'), { fx: { mem: { id: 'portfolio', cat: 'moment', title: 'Choosing six', text: 'You helped her choose six photos for the exhibit: people, the second before they smile.', weight: 4, album: true, face: 'excited' } } }] } },
      { t: 'They\'re all great.', tone: 'support', r: { default: [H('That\'s sweet, but useless, {jr}! Ehehe.', 'grin')] } },
      { t: 'Eeny, meeny, miny...', tone: 'joke', r: { great: [H('That\'s exactly how I\'d do it too. We\'re doomed.', 'grin')], bad: [H('This is serious!', 'annoyed')] } },
    ] },
  ] },

  { id: 'birthday_reveal', phase: 'hangout', prio: 40, when: [{ month: [10, 11, 12] }, { notFlag: 'knows_birthday' }, { metMin: 6 }], lines: [
    H('Everyone\'s talking about New Year plans. I hate New Year.', 'annoyed'),
    H('It\'s my birthday. January first. Nobody remembers because everyone\'s busy with osechi and shrines.', 'sad'),
    H('My parents named me Hinode — "sunrise" — because I was born at dawn on New Year\'s Day. Great name. Terrible birthday.', 'neutral'),
    { choice: [
      { t: 'I\'ll remember. I promise.', tone: 'sincere', r: { great: [H('...Everyone says that.', 'sad'), H('...But you might actually mean it.', 'blush')] } },
      { t: 'You\'re literally the first sunrise of the year? That\'s amazing.', tone: 'support', r: { great: [H('...When you say it like that, it doesn\'t sound so bad.', 'blush', 'heart')] } },
    ] },
    { fx: { flag: 'knows_birthday', mem: { id: 'birthday_reveal', cat: 'talk', title: 'January first', text: 'Her birthday is New Year\'s Day. Hinode means "sunrise". Nobody ever remembers.', weight: 4 } } },
  ] },

  { id: 'sports_day', phase: 'slot_start', day: nthWeekday(10, 1, 6), slot: 0, prio: 70, bg: 'schoolyard', lines: [
    { bg: 'schoolyard' },
    N('Sports Day. The whole school is out on the field. You\'re running anchor in the class relay.'),
    { show: 'cheer' },
    H('{JR}! If you lose, you\'re buying me lunch for a week!', 'excited', 'exclaim'),
    { if: { stat: { fit: 40 } }, then: [
      N('You take the baton in third place. Your legs burn. You pass one runner. Then another. The tape breaks against your chest.'),
      H('YOU DID IT! That\'s my junior! — I mean, that\'s a junior! A junior I know!', 'wink_heart', 'excite_marks'),
      { fx: { ap: 18, rep: 8, stat: { con: 3 }, mem: { id: 'relay_win', cat: 'moment', title: 'Sports Day anchor', text: 'You won the relay. She screamed "That\'s my junior!" in front of the whole school.', weight: 4, album: true, face: 'excited' } } },
    ], else: [
      N('You give it everything. It is not enough. You finish fourth, wheezing.'),
      H('Ahaha! You were so red! ...You did your best, though. I saw.', 'neutral'),
      { fx: { ap: 6, rep: 2, mem: { id: 'relay_lose', cat: 'moment', title: 'Sports Day', text: 'You came fourth in the relay. She said she saw you give it your all.', weight: 2 } } },
    ] },
    { show: null },
    { fx: { met: true } },
  ] },

  { id: 'culture_fest', phase: 'slot_start', day: nthWeekday(11, 1, 6), slot: 1, prio: 70, bg: 'clubroom', lines: [
    { bg: 'clubroom' },
    N('Cultural festival. The photo club exhibit is in the old art room.'),
    { if: { flag: 'helped_portfolio' }, then: [
      N('Six photos on the wall. People, caught the second before they smile. And in the corner, a seventh, not in the catalogue.'),
      N('It\'s you.'),
      { show: 'stand_smile' },
      H('Don\'t make a big deal out of it. It was the best one. Objectively.', 'blush', 'swirl'),
      { fx: { ap: 20, trust: 6, mem: { id: 'exhibit_you', cat: 'moment', title: 'The seventh photo', text: 'At the cultural festival she secretly hung a seventh photo in her exhibit: you.', weight: 5, album: true, face: 'blush' } } },
    ], else: [
      N('Her photos are beautiful: strangers on trains, old men playing shogi, a kid with ice cream.'),
      { show: 'stand_front' },
      H('Well? Be honest.', 'curious'),
      { choice: [
        { t: 'They\'re incredible. You should do this for real.', tone: 'sincere', r: { great: [H('...You think? ...Thanks, {jr}.', 'blush')] } },
        { t: 'Where\'s the one of me?', tone: 'tease', r: { great: [H('In my private collection, obviously~', 'grin')] } },
      ] },
    ] },
    { show: null },
    { fx: { met: true } },
  ] },

  { id: 'autumn_fest', phase: 'slot_start', day: (run) => run.world.autumnFest, slot: 2, prio: 60, when: { trait: 'festival' }, bg: 'festival', lines: [
    { bg: 'festival' },
    N('An unexpected autumn festival at Hikari Shrine. Lanterns again, and the smell of roasted sweet potatoes.'),
    { show: 'stand_happy' },
    H('Two festivals in one year? The gods must like us, {jr}.', 'wink_heart'),
    { choice: [
      { t: 'Share a sweet potato with her.', tone: 'support', fx: { money: -300 }, r: { great: [H('Hot hot hot! ...Mm, perfect.', 'wink_heart', 'heart')] } },
      { t: 'Go home (keep your evening).', fixed: 'ok', noAp: true, fx: { refund: true }, then: [H('Boo. See you, {jr}.', 'neutral')] },
    ] },
    { fx: { met: true, mem: { id: 'autumn_festival', cat: 'season', title: 'Autumn festival', text: 'A surprise autumn festival. You shared a roasted sweet potato.', weight: 2, album: true, face: 'wink_heart' } } },
    { show: null },
  ] },

  // The family argument: her dream is tested
  { id: 'arc_argument', phase: 'slot_start', day: D(12, 12), slot: 2, prio: 85, fallbackUntil: D(12, 22), bg: 'riverside', when: { notFlag: 'argument_seen' }, lines: [
    { bg: 'riverside' },
    { fx: { flag: 'argument_seen' } },
    N('Your phone buzzes. It\'s Hinode. She never calls.'),
    { if: { flag: 'has_number' }, then: [H('...{jr}? Are you busy? Can you come to the river? Sorry. Sorry, I just—', 'sad', 'drops')], else: [N('No — not a call. A message from the photo club chat, sent to you alone: "riverside. please."')] },
    N('You find her on the embankment, knees pulled up, camera in her lap. Her eye is red.'),
    { show: 'sit_tired' },
    { if: { flag: 'knows_dream' }, then: [H('I told Dad. About Tokyo. About the exam.', 'sad', 'drops')], else: [
      H('There\'s a photography course in Tokyo. The exam\'s in February. I never told anyone. I told Dad tonight.', 'sad', 'drops'),
      { fx: { flag: 'knows_dream' } },
    ] },
    H('He said photography is a hobby, not a life. That the shop has been in our family for four generations. That I\'m being selfish.', 'cry', 'drops'),
    H('Maybe he\'s right. Maybe I am.', 'sad'),
    { choice: [
      { t: 'You\'re not selfish. You\'re brave. Take the exam.', tone: 'support', bias: 1, fx: { flag: 'supported_dream', trust: 8 }, r: { default: [H('...Brave.', 'sad'), H('Nobody\'s ever called me that.', 'cry', 'drops')] } },
      { t: 'Let\'s talk to your dad together. Show him your photos.', tone: 'sincere', bias: 1, need: { con: 40 }, fx: { flag: ['supported_dream', 'plan_father'], trust: 10 }, r: { default: [H('...Together? You\'d do that?', 'surprised'), H('Okay. Okay. ...Thank you.', 'love', 'heart')] } },
      { t: 'Maybe he\'s right. The shop is a sure thing.', tone: 'honest', fx: { flag: ['argument_bad', 'argument_active'], trust: -10 }, r: { default: [H('...I see.', 'sad'), H('I thought you of all people would understand. I need to go.', 'sad', 'drops')] } },
    ] },
    { if: { flag: 'supported_dream' }, then: [
      N('She leans against your shoulder. The river keeps flowing. Somewhere a train crosses the bridge.'),
      H('I\'m going to take that exam, {jr}. Even if I fail.', 'neutral'),
      { fx: { mem: { id: 'riverside_night', cat: 'milestone', title: 'The night at the river', text: 'She told her father about Tokyo. You told her she was brave.', weight: 6, album: true, face: 'sad' } } },
    ], else: [
      { fx: { mem: { id: 'argument', cat: 'argument', title: 'The wrong words', text: 'When she needed you to believe in her dream, you told her to be realistic.', weight: 5 } } },
    ] },
    { show: null },
    { fx: { met: true } },
  ] },

  // ============================================================ WINTER
  { id: 'christmas', phase: 'slot_start', day: D(12, 24), slot: 2, prio: 80, bg: 'shotengai', lines: [
    { bg: 'shotengai' },
    N('Christmas Eve. Fairy lights strung across the shopping street. Couples everywhere.'),
    { byStage: {
      1: [
        N('Through the window of Kurosaki-do, you see Hinode selling Christmas-themed wagashi in a Santa hat.'),
        { show: 'stand_front2' },
        H('Don\'t laugh! Mum made me wear it! ...Want a snowman manju? Staff discount.', 'blush', 'anger'),
        { fx: { met: true, ap: 6 } },
      ],
      2: [
        { show: 'stand_smile' },
        H('Oh. {jr}. Fancy seeing you here, completely alone, on Christmas Eve. Same as me. Ha.', 'blush'),
        H('...Wanna walk around? As friends! Friends walk around.', 'blush', 'swirl'),
        N('You walk the length of the illuminations twice. Your hands keep almost touching.'),
        { fx: { met: true, ap: 18, mem: { id: 'christmas_walk', cat: 'season', title: 'Christmas Eve walk', text: 'You "happened" to meet on Christmas Eve and walked under the lights. As friends.', weight: 4, album: true, face: 'blush' } } },
      ],
      3: [
        { show: 'stand_happy' },
        H('Merry Christmas, {jr}! Our first Christmas! I made you something!', 'love', 'heart'),
        N('A scarf. Hand-knitted. Very lumpy. One end is noticeably wider than the other.'),
        H('Don\'t look at it too closely. Just wear it. Forever.', 'blush'),
        { if: { fn: (run) => Object.keys(run.inventory).some((id) => ['cosmos', 'film_roll', 'star_map', 'ribbon', 'cat_plush', 'chocolate', 'daifuku'].includes(id)) }, then: [
          N('You give her the present you prepared. Her eye goes wide.'),
          H('You got me something too?! ...You\'re the worst. I\'m going to cry.', 'love', 'drops'),
          { fx: { ap: 15, call: (run) => { const id = ['star_map', 'film_roll', 'ribbon', 'cosmos', 'cat_plush', 'chocolate', 'daifuku'].find((x) => run.inventory[x]); if (id) { run.inventory[id]--; if (!run.inventory[id]) delete run.inventory[id]; } } } },
        ], else: [
          H('...You didn\'t get me anything? Ehehe, it\'s fine. Being here is enough. ...Mostly.', 'neutral'),
        ] },
        { fx: { met: true, date: true, ap: 25, mem: { id: 'christmas_date', cat: 'season', title: 'Our first Christmas', text: 'She knitted you a very lumpy scarf. "Just wear it. Forever."', weight: 5, album: true, face: 'love' } } },
      ],
    } },
    { show: null },
  ] },

  { id: 'newyear_invite', phase: 'day_end', day: D(12, 29), prio: 70, when: { any: [{ stage: 2 }, { ap: 220 }] }, lines: [
    N('A message from Hinode.'),
    { if: { stage: 2 }, then: [H('Hey. New Year\'s morning. The hill behind Hikari Shrine. Before dawn. Come watch the first sunrise with me? ...It\'s kind of important to me.', 'blush')], else: [H('Photo club tradition: we shoot the first sunrise of the year from the shrine hill. Wanna come? It\'s at like 6am, sorry~', 'neutral')] },
    { choice: [
      { t: 'I\'ll be there.', fixed: 'good', noAp: true, fx: { promise: { id: 'sunrise', text: 'Watch the first sunrise with Hinode (Hikari Shrine, New Year\'s morning).', day: D(1, 1), slot: 0, loc: 'shrine' } }, then: [N('You set three alarms.')] },
      { t: 'That\'s too early for me.', fixed: 'ok', noAp: true, then: [N('You send back a sleepy emoji. She doesn\'t reply.')] },
    ] },
  ] },

  { id: 'hatsuhinode', phase: 'arrive', loc: 'shrine', prio: 95, when: { fn: (run) => run.day === dayOf(1, 1) && run.slot === 0 }, bg: 'shrine', music: 'romance', lines: [
    { bg: 'shrine' },
    N('January 1st, 6:41am. The sky behind the hill is turning from navy to pink.'),
    { show: 'stand_front' },
    { if: { promise: 'sunrise' }, then: [
      H('You actually came. In the cold. At dawn.', 'surprised'),
      { fx: { keep: 'sunrise', met: true } },
    ], else: [
      H('{jr}?! What are you doing up here? ...Did you come to see the sunrise too?', 'surprised', 'question'),
      { fx: { met: true } },
    ] },
    N('The sun breaks over the rooftops. Hatsuhinode. The first sunrise of the year.'),
    { cg: 'kimono' },
    N('She\'s wearing a kimono for the New Year, a flower pinned in her hair. The light turns everything gold.'),
    { cg: null },
    { if: { flag: 'knows_birthday' }, then: [
      P('Happy birthday, Hinode.'),
      H('...', 'surprised'),
      H('You remembered. You actually remembered.', 'love', 'drops'),
      { if: { fn: (run) => ['daifuku', 'film_roll', 'star_map', 'cosmos', 'ribbon', 'cat_plush'].some((x) => run.inventory[x]) }, then: [
        N('You give her the present you\'ve been hiding in your coat.'),
        H('A present too? On New Year? Nobody has ever... I...', 'love', 'drops'),
        { fx: { ap: 30, trust: 8, call: (run) => { const id = ['star_map', 'film_roll', 'ribbon', 'cosmos', 'cat_plush', 'daifuku'].find((x) => run.inventory[x]); run.inventory[id]--; if (!run.inventory[id]) delete run.inventory[id]; } } },
      ] },
      H('Best birthday ever. And it\'s only 6:45 in the morning.', 'love', 'heart'),
      { fx: { ap: 30, trust: 10, mem: { id: 'birthday', cat: 'birthday', title: 'The first sunrise', text: 'Her birthday, at dawn on New Year\'s Day. You remembered. She cried a little.', weight: 6, album: true, face: 'love', cg: 'kimono' } } },
    ], else: [
      H('...Today\'s my birthday, actually. Nobody ever remembers. Ha.', 'sad'),
      { choice: [
        { t: 'Happy birthday. I\'m glad I\'m here for it.', tone: 'sincere', r: { default: [H('...Yeah. Me too.', 'blush')] } },
      ] },
      { fx: { ap: 10, mem: { id: 'birthday_late', cat: 'birthday', title: 'First sunrise', text: 'You saw the first sunrise with her. You didn\'t know it was her birthday until she told you.', weight: 3, album: true, face: 'neutral' } } },
    ] },
    { show: null },
  ] },

  { id: 'birthday_missed', phase: 'day_end', day: D(1, 1), prio: 60, when: { notMem: ['birthday', 'birthday_late'], flag: 'knows_birthday' }, lines: [
    N('Late at night, you realise: it was Hinode\'s birthday today. You didn\'t see her. You didn\'t message.'),
    N('Your phone is silent.'),
    { fx: { trust: -8, apRaw: -25, mem: { id: 'birthday_forgotten', cat: 'missed', title: 'A forgotten birthday', text: 'She told you nobody ever remembers her birthday. You didn\'t either.', weight: 4 } } },
  ] },

  { id: 'meet_family', once: false, phase: 'hangout', loc: 'wagashi', prio: 85, when: [{ stage: 3 }, { flag: 'supported_dream' }, { notFlag: 'met_family' }, { fn: (run) => run.day - (run.flags.family_fail || -99) >= 7 }], lines: [
    N('Behind the counter of Kurosaki-do stands a tall, silent man with flour on his forearms. Hinode\'s father.'),
    S('Mr. Kurosaki', 'So you\'re the one filling my daughter\'s head with Tokyo.'),
    { show: 'stand_front2' },
    H('Dad—!', 'annoyed'),
    { choice: [
      { t: 'Show him her photos. Let them speak.', tone: 'sincere', need: { cre: 40 }, fx: { flag: 'met_family' }, r: { default: [N('He looks through them for a long time. The photo of the shop at dawn. Of his own hands, shaping anko.'), S('Mr. Kurosaki', '...She has her grandfather\'s eye.'), S('Mr. Kurosaki', 'Take care of her in Tokyo. She forgets to eat.')] } },
      { t: '"She\'s not abandoning the shop. She\'s carrying it with her."', tone: 'support', need: { con: 45 }, fx: { flag: 'met_family' }, r: { default: [S('Mr. Kurosaki', '...'), S('Mr. Kurosaki', 'You have a spine. Good. She needs someone with a spine.')] } },
      { t: 'Bow deeply. "I\'ve helped here. I respect what you\'ve built."', tone: 'honest', when: { fn: (run) => (run.flags.shop_helped || 0) >= 3 }, fx: { flag: 'met_family' }, r: { default: [S('Mr. Kurosaki', 'I know. My wife told me. You wrap boxes badly but you never complain.'), S('Mr. Kurosaki', '...Fine. Fine. Go to Tokyo, Hinode. But you come home for Obon.')] } },
      { t: 'Freeze under his glare.', fixed: 'ok', noAp: true, fx: { call: (run) => { run.flags.family_fail = run.day; } }, then: [S('Mr. Kurosaki', 'Hmph.'), H('...Sorry. He\'s like this. Let\'s try again another day.', 'sad')] },
    ] },
    { if: { flag: 'met_family' }, then: [
      H('...Did that just happen? Did my dad just... say yes?', 'surprised', 'exclaim'),
      { fx: { ap: 25, trust: 10, mem: { id: 'family_blessing', cat: 'milestone', title: 'Her father\'s blessing', text: 'Mr. Kurosaki gave his blessing for Tokyo. "She has her grandfather\'s eye."', weight: 6, album: true, face: 'love' } } },
    ] },
    { show: null },
  ] },

  { id: 'sendoff_invite', phase: 'day_end', day: D(2, 7), prio: 80, when: { any: [{ stage: 2 }, { flag: 'knows_dream' }] }, lines: [
    N('A message from Hinode: "The exam train leaves at 7:10 on Wednesday the 9th. Platform 2. I\'m so nervous I could throw up."'),
    { choice: [
      { t: '"I\'ll be there to see you off."', fixed: 'good', noAp: true, fx: { promise: { id: 'sendoff', text: 'See Hinode off at the station before her exam (morning, Feb 9).', day: D(2, 9), slot: 0, loc: 'station' } }, then: [H('...Really? Okay. Okay. Thank you.', 'blush', 'heart')] },
      { t: '"You\'ll do great! Good luck!"', fixed: 'ok', noAp: true, then: [H('Thanks, {jr}.', 'neutral')] },
    ] },
  ] },

  { id: 'sendoff', phase: 'arrive', loc: 'station', prio: 95, when: { fn: (run) => run.day === dayOf(2, 9) && run.slot === 0 }, bg: 'station', lines: [
    { bg: 'station' },
    N('7:02am. The platform is cold enough to see your breath. She\'s there, clutching her portfolio.'),
    { show: 'stand_front2' },
    { if: { promise: 'sendoff' }, then: [{ fx: { keep: 'sendoff' } }] },
    H('{jr}! You came. My hands won\'t stop shaking.', 'surprised'),
    { choice: [
      { t: 'Hold her hands until they stop.', tone: 'sincere', fixed: 'great', r: { default: [N('You hold her hands between yours. Slowly, the shaking stops.'), H('...Okay. I can do this.', 'love')] } },
      { t: 'Give her hand warmers.', tone: 'support', fixed: 'great', when: { item: 'hand_warmer' }, fx: { item: { hand_warmer: -1 } }, r: { default: [H('You thought of everything, didn\'t you. Dummy.', 'love', 'heart')] } },
      { t: '"Go show them the second before people smile."', tone: 'sincere', fixed: 'great', when: { mem: 'portfolio' }, r: { default: [H('...Yeah. Yeah! I will!', 'excited', 'exclaim')] } },
    ] },
    N('The train doors close. She presses her palm against the window until the train is out of sight.'),
    { fx: { flag: 'sent_off', met: true, ap: 20, trust: 8, mem: { id: 'sendoff', cat: 'milestone', title: 'Platform 2, 7:10am', text: 'You saw her off to her entrance exam. She pressed her palm to the window until she was gone.', weight: 6, album: true, face: 'love' } } },
    { show: null },
  ] },

  { id: 'valentine', phase: 'slot_start', day: D(2, 14), slot: 1, prio: 75, interlude: true, bg: 'rooftop', lines: [
    { bg: 'rooftop' },
    N('Valentine\'s Day. At lunch, someone yanks you onto the rooftop by your collar.'),
    { show: 'stand_front2' },
    { byStage: {
      1: [H('Here! Obligation chocolate! Giri-choco! Very obligatory! Don\'t get the wrong idea!', 'grin'), N('A konbini chocolate bar with "GIRI" written on it in marker.'), { fx: { ap: 5, met: true } }],
      2: [H('This is... um. I made it. It\'s not giri. It\'s also not NOT giri. It\'s... just take it!', 'blush', 'swirl'), N('Handmade chocolates, slightly lopsided, in a box tied with white ribbon.'), { fx: { ap: 15, met: true, mem: { id: 'valentine', cat: 'season', title: 'Not-not-giri', text: 'Handmade Valentine chocolates. "It\'s not giri. It\'s also not NOT giri."', weight: 4, album: true, face: 'blush' } } }],
      3: [H('Honmei-choco. True feelings chocolate. For my boyfriend. Who I love. Okay I said it, eat it before I die.', 'love', 'heart'), N('A heart-shaped chocolate with "♡ {jr} ♡" piped across it in pink.'), { fx: { ap: 20, met: true, mem: { id: 'valentine', cat: 'season', title: 'True feelings', text: '"Honmei-choco. For my boyfriend. Who I love."', weight: 5, album: true, face: 'love' } } }],
    } },
    { fx: { flag: 'got_valentine' } },
    { show: null },
  ] },

  { id: 'results', phase: 'slot_start', day: D(2, 29), slot: 2, prio: 80, interlude: true, when: { flag: 'knows_dream' }, bg: 'riverside', lines: [
    { bg: 'riverside' },
    N('February 29th. A day that only exists once every four years. Your phone rings.'),
    H('{JR}. {JR}. I passed. I PASSED!', 'excited', 'exclaim'),
    N('She\'s laughing and crying at the same time. You can hear her mother cheering in the background.'),
    { byStage: {
      1: [H('Thanks for... I don\'t know, being around this year. It helped.', 'neutral'), { fx: { ap: 10 } }],
      2: [H('I wanted you to be the first person I told. Is that weird? That\'s weird. I don\'t care!', 'blush', 'heart'), { fx: { ap: 15 } }],
      3: [H('I start in April. Tokyo. ...Three hours away from you.', 'sad'), H('But you said three hours is nothing. I\'m holding you to that.', 'love', 'heart'), { fx: { ap: 18 } }],
    } },
    { fx: { flag: 'passed_exam', mem: { id: 'passed', cat: 'milestone', title: 'Leap day', text: 'February 29th. She passed the exam. You were the first person she told.', weight: 5, album: true, face: 'excited' } } },
  ] },

  { id: 'graduation', phase: 'slot_start', day: D(3, 1), slot: 0, prio: 85, bg: 'schoolyard', lines: [
    { bg: 'schoolyard' },
    N('March 1st. Graduation. The third-years file out of the gym holding diploma tubes, crying and laughing.'),
    { show: 'stand_smile' },
    { byStage: {
      1: [H('Well, {jr}. That\'s me done. Don\'t let the next senpai tease you as well as I did.', 'neutral'), H('...It was a fun year. Thanks.', 'neutral'), { fx: { ap: 8 } }],
      2: [H('Here. A photo. The best one I took this year.', 'blush'), N('It\'s the riverside at sunset — and you, small in the corner, looking at the camera. At her.'), { fx: { ap: 15, mem: { id: 'grad_photo', cat: 'milestone', title: 'Graduation photo', text: 'At graduation she gave you her best photo of the year. You were in it.', weight: 5, album: true, face: 'blush' } } }],
      3: [
        H('Close your eyes and hold out your hand.', 'love'),
        N('Something soft and smooth. You open your eyes. Her white ribbon — the one she\'s worn every single day.'),
        H('People give their second button at graduation. I don\'t have buttons. So... this. Keep it safe for me.', 'love', 'heart'),
        N('Without the ribbon, her hair falls loose. For just a moment, the wind lifts her fringe and you see both her eyes, wet and smiling.'),
        { fx: { ap: 25, trust: 8, mem: { id: 'ribbon', cat: 'milestone', title: 'The white ribbon', text: 'At graduation she gave you her white ribbon. For a moment, you saw both her eyes.', weight: 6, album: true, face: 'love' } } },
      ],
    } },
    { fx: { met: true, flag: 'graduated' } },
    { show: null },
  ] },

  { id: 'white_day', phase: 'slot_start', day: D(3, 14), slot: 2, prio: 70, interlude: true, when: { flag: 'got_valentine' }, bg: 'wagashi', lines: [
    { bg: 'wagashi' },
    N('White Day. One month after Valentine\'s. Time to return the favour.'),
    { show: 'stand_front' },
    { if: { fn: (run) => ['daifuku', 'chocolate', 'cosmos', 'ribbon', 'cat_plush', 'star_map', 'film_roll', 'melon_pan', 'ramune'].some((x) => run.inventory[x]) }, then: [
      N('You hand her your White Day gift.'),
      H('You remembered White Day? Most boys forget! ...Thank you, {jr}.', 'love', 'heart'),
      { fx: { ap: 15, trust: 4, call: (run) => { const id = ['star_map', 'film_roll', 'ribbon', 'cosmos', 'cat_plush', 'chocolate', 'daifuku', 'ramune', 'melon_pan'].find((x) => run.inventory[x]); run.inventory[id]--; if (!run.inventory[id]) delete run.inventory[id]; }, mem: { id: 'white_day', cat: 'season', title: 'White Day', text: 'You remembered White Day. She pretended not to be thrilled.', weight: 3 } } },
    ], else: [
      H('...It\'s White Day, you know. Just saying. No reason.', 'annoyed'),
      { fx: { apRaw: -10 } },
    ] },
    { show: null },
  ] },

  // ============================================================ MILESTONE: STAGE 4 (promise ring)
  { id: 'ms_promise', once: false, phase: 'hangout', prio: 95, when: [{ stage: 3, stageMax: 3 }, { fn: ready(4) }, { moodNot: ['annoyed', 'sad', 'jealous'] }], bg: 'shrine', lines: [
    N('The promise ring has been in your pocket for days. Today, you finally take it out.'),
    { show: 'stand_front' },
    H('{jr}? What\'s that? Is that— is that a—', 'surprised', 'exclaim'),
    { choice: [
      { t: '"It\'s a promise. Wherever you go, I\'ll be there. Someday, for real."', tone: 'sincere', fixed: 'great', r: { default: [
        H('...', 'surprised'),
        H('You can\'t... you can\'t just do that at a shrine on a Tuesday...', 'love', 'drops'),
        H('Yes. Obviously yes. Put it on me, idiot, my hands are shaking.', 'love', 'heart'),
        { fx: { stageUp: true, item: { promise_ring: -1 }, flag: 'engaged', mood: 'romantic', moodLock: 4, mem: { id: 'promise_ring', cat: 'milestone', title: 'The promise ring', text: '"Wherever you go, I\'ll be there." She said yes before you finished.', weight: 7, album: true, face: 'love' } } },
      ] } },
      { t: 'Not yet. Put it away.', fixed: 'ok', noAp: true, then: [H('Hm? What was that? ...Okay, keep your secrets.', 'curious')] },
    ] },
    { show: null },
  ] },

  // ============================================================ MILESTONE: STAGE 5 (the vow)
  { id: 'ms_wedding_vow', once: false, phase: 'hangout', prio: 96, when: [{ stage: 4, stageMax: 4 }, { fn: ready(5) }], bg: 'shrine', lines: [
    N('Hikari Shrine at dusk. The same stone steps, the same red torii, the same pond you fell into a lifetime ago.'),
    { show: 'stand_front' },
    H('Soon I\'ll be in Tokyo. And you\'ll be here, being a third-year. Teasing some poor junior.', 'sad'),
    H('So I need to ask you something properly. Senpai privilege.', 'love'),
    H('When I graduate — really graduate, university and everything — will you still be there? Will you marry me, {jr}?', 'love', 'heart'),
    { choice: [
      { t: '"Yes. In every version of this year, yes."', tone: 'sincere', fixed: 'great', r: { default: [H('...Every version. Ehehe. You say the weirdest, best things.', 'love', 'drops')] } },
      { t: '"Only if you stop calling me junior." ', tone: 'tease', fixed: 'great', r: { default: [H('Never! ...Fine. Husband-junior. Final offer.', 'love', 'heart')] } },
    ] },
    { fx: { stageUp: true, flag: 'vow', mem: { id: 'the_vow', cat: 'milestone', title: 'The vow', text: 'At the shrine where you met, she asked you to marry her someday. You said yes.', weight: 8, album: true, face: 'love' } } },
    { show: null },
  ] },

  // ============================================================ DATES (stage 3+)
  { id: 'beach_invite', phase: 'hangout', prio: 50, when: [{ stage: 2 }, { month: [7, 8] }, { notFlag: 'beach_planned' }], lines: [
    H('Hey. Next Saturday. The beach. Shiosai, an hour by train. ...With me?', 'blush'),
    { choice: [
      { t: 'It\'s a date.', fixed: 'good', noAp: true, fx: { flag: 'beach_planned', call: (run) => { let sat = run.day + 1; while (dateOf(sat).dow !== 6) sat++; run.promises.push({ id: 'beach', text: 'Beach day with Hinode (Station, Saturday morning).', day: sat, slot: 0, loc: 'station', state: 'open', made: run.day }); run.hinOverride[sat * 3] = 'station'; } }, then: [H('A d-date?! I mean— yes. Okay. Bring sunscreen.', 'blush', 'swirl')] },
      { t: 'Maybe another time.', fixed: 'ok', noAp: true, fx: { flag: 'beach_planned' }, then: [H('Oh. Okay. No worries!', 'sad')] },
    ] },
  ] },
  { id: 'beach_day', phase: 'arrive', loc: 'station', prio: 90, when: { promise: 'beach', fn: (run) => { const p = run.promises.find((x) => x.id === 'beach' && x.state === 'open'); return p && p.day === run.day && run.slot === 0; } }, bg: 'beach', lines: [
    { bg: 'beach' },
    N('An hour of rattling train later: Shiosai Beach, glittering and loud.'),
    { show: 'cheer' },
    H('SEA! {jr}, the SEA!', 'excited', 'exclaim'),
    N('You build a lopsided sandcastle. She photographs it like it\'s a cathedral. You buy shaved ice and get matching blue tongues.'),
    H('Today was perfect. Don\'t you dare forget it.', 'love', 'heart'),
    { fx: { keep: 'beach', met: true, date: true, ap: 30, trust: 4, money: -2500, energy: -15, mem: { id: 'beach', cat: 'place', title: 'Shiosai Beach', text: 'A day at the sea. Matching blue tongues. "Today was perfect."', weight: 5, album: true, face: 'excited' } } },
    { show: null },
  ] },

  // ============================================================ SPECIAL CHAINS
  { id: 'cat_1', phase: 'after_action', act: 'cats', prio: 50, when: { chain: 'cat', notFlag: 'cat_1' }, lines: [
    N('A scrawny grey cat with one torn ear watches you from under the bench. It won\'t come close.'),
    N('You leave a little extra food and step away. It eats, watching you the whole time.'),
    { fx: { flag: 'cat_1' } },
  ] },
  { id: 'cat_2', phase: 'hangout', loc: 'park', prio: 60, when: { chain: 'cat', flag: 'cat_1', notFlag: 'cat_2' }, lines: [
    N('The one-eared cat is back. This time, it walks straight up to Hinode and sits on her shoe.'),
    H('Oh! Who\'s this little pirate? He needs a name. You pick!', 'excited'),
    { choice: [
      { t: '"Captain."', tone: 'joke', r: { default: [H('Captain! Perfect! Aye aye, Captain!', 'wink_heart')] } },
      { t: '"Kurosaki Junior."', tone: 'tease', r: { great: [H('Ehh?! Naming him after me?! ...I approve.', 'grin')], default: [H('Pfft. Fine.', 'neutral')] } },
    ] },
    { fx: { flag: 'cat_2', ap: 10, mem: { id: 'cat_named', cat: 'moment', title: 'Naming the stray', text: 'You and Hinode named the one-eared stray cat together.', weight: 3 } } },
  ] },
  { id: 'cat_3', phase: 'slot_start', slot: 2, prio: 65, when: [{ chain: 'cat' }, { flag: 'cat_2' }, { notFlag: 'cat_3' }, { weather: ['rain', 'storm'] }, { fn: (run) => run.day - (run.flags.cat_2 - 1) >= 10 }], bg: 'park', lines: [
    { bg: 'park' },
    N('A message from Hinode: "Captain is missing. It\'s pouring. Please help me look."'),
    { choice: [
      { t: 'Grab an umbrella and run.', tone: 'support', fixed: 'great', r: { default: [
        N('You search for an hour. Finally, a tiny meow from inside the shrine\'s storage shed.'),
        { show: 'stand_front2' },
        H('CAPTAIN! You stupid, stupid cat!', 'love', 'drops'),
        H('...Mum says he can live at the shop. As the official shop cat. ...Thank you for coming, {jr}.', 'love', 'heart'),
        { fx: { flag: 'cat_3', met: true, ap: 20, trust: 8, mem: { id: 'cat_adopted', cat: 'moment', title: 'Captain comes home', text: 'You found Captain in the rain. He is now the official cat of Kurosaki-do.', weight: 5, album: true, face: 'love' } } },
        { show: null },
      ] } },
      { t: 'You can\'t go tonight. (keep your evening)', fixed: 'ok', noAp: true, fx: { refund: true, flag: 'cat_3', trust: -3 }, then: [N('Later, a message: "Found him. He\'s okay." Just that.')] },
    ] },
  ] },

  { id: 'film_1', phase: 'after_action', act: 'explore', prio: 55, when: { chain: 'film', notFlag: 'film_1' }, lines: [
    N('In the bargain bin of a junk shop: an old, undeveloped roll of film. The canister has "K. 1998" scratched into it.'),
    N('You buy it for ¥50. Hinode would know what to do with it.'),
    { fx: { flag: 'film_1', money: -50 } },
  ] },
  { id: 'film_2', phase: 'hangout', loc: 'clubroom', prio: 60, when: { chain: 'film', flag: 'film_1', notFlag: 'film_2' }, lines: [
    N('You show Hinode the mysterious film roll. She develops it with trembling care.'),
    N('Under the red light, images bloom. A riverside. A younger Kurosaki-do. A man with a camera — and a tiny girl with a big white ribbon on his shoulders.'),
    H('...That\'s Grandpa. And that\'s... that\'s me. I was three.', 'surprised', 'drops'),
    H('He must have lost this roll before he died. He never knew how these turned out.', 'sad', 'drops'),
    H('...Thank you, {jr}. I don\'t know how you found this. But thank you.', 'love'),
    { fx: { flag: 'film_2', ap: 25, trust: 10, mem: { id: 'grandpa_film', cat: 'moment', title: 'K. 1998', text: 'A lost roll of film: her grandfather\'s last photos, of a three-year-old Hinode on his shoulders.', weight: 6, album: true, face: 'sad' } } },
  ] },

  { id: 'rival_1', phase: 'after_action', act: 'rhythm', prio: 50, when: { chain: 'rival', notFlag: 'rival_1' }, lines: [
    N('The high-score table: 1st place — NEKO. 2nd — NEKO. 3rd — HINODE. The machine seems to mock you.'),
    { fx: { flag: 'rival_1' } },
  ] },
  { id: 'rival_2', phase: 'after_action', act: 'rhythm', prio: 55, when: [{ chain: 'rival' }, { flag: 'rival_1' }, { notFlag: 'rival_2' }, { fn: (run) => run.lastMinigame?.score >= 85 }], lines: [
    N('Your score flashes: NEW RECORD. Behind you, someone gasps.'),
    S('Mrs. Kurosaki', 'My my! Someone finally beat NEKO!'),
    N('Hinode\'s mother. Holding a shopping bag. Looking extremely competitive.'),
    S('Mrs. Kurosaki', 'Don\'t tell Hinode. She\'s been trying to beat me for three years. Ohohoho!'),
    { fx: { flag: 'rival_2', rep: 2, mem: { id: 'neko_reveal', cat: 'moment', title: 'NEKO\'s identity', text: 'The arcade legend NEKO is Hinode\'s mother. You promised not to tell.', weight: 3 } } },
  ] },
  { id: 'rival_3', phase: 'hangout', loc: 'arcade', prio: 60, when: { chain: 'rival', flag: 'rival_2', notFlag: 'rival_3' }, lines: [
    H('Someone beat NEKO\'s score! I need to find this person and challenge them!', 'excited', 'exclaim'),
    { choice: [
      { t: 'Tell her the truth about NEKO.', tone: 'honest', fx: { flag: 'rival_3', trust: 2 }, r: { default: [H('...MY MUM?!', 'surprised', 'exclaim'), H('...That explains SO much. I\'m going home to duel her right now.', 'grin', 'anger')] } },
      { t: 'Keep the secret. "No idea who it was."', tone: 'tease', fx: { flag: 'rival_3' }, r: { default: [H('Hmm. You\'re making a weird face, {jr}...', 'curious', 'question')] } },
    ] },
    { fx: { ap: 8 } },
  ] },

  { id: 'busstop_1', phase: 'arrive', loc: 'station', prio: 40, when: [{ chain: 'busstop' }, { notFlag: 'busstop_1' }, { weather: ['rain', 'storm'] }], lines: [
    N('An old navy umbrella leans against the bench, left behind. A faded name tag: "Tomoe".'),
    N('You hand it to the station master, who smiles strangely. "Ah. Tomoe-san comes by every rainy Thursday."'),
    { fx: { flag: 'busstop_1' } },
  ] },
  { id: 'busstop_2', phase: 'hangout', prio: 45, when: [{ chain: 'busstop' }, { flag: 'busstop_1' }, { notFlag: 'busstop_2' }, { stage: 2 }], lines: [
    N('You tell Hinode about the umbrella. She goes very still.'),
    H('Tomoe... that\'s Grandma\'s name. Grandpa proposed to her at that station. In the rain. With that umbrella.', 'surprised'),
    H('She still goes to the station when it rains. To remember him, I think.', 'sad'),
    H('...That\'s the kind of love I want. The kind that still goes to the station.', 'love'),
    { fx: { flag: 'busstop_2', ap: 15, trust: 6, mem: { id: 'tomoe_umbrella', cat: 'moment', title: 'Tomoe\'s umbrella', text: 'Her grandmother still waits at the station when it rains, remembering a proposal.', weight: 4, album: true, face: 'love' } } },
  ] },

  { id: 'recipe_1', phase: 'after_action', act: 'wagashi_help', prio: 50, when: { chain: 'recipe', notFlag: 'recipe_1' }, lines: [
    S('Mrs. Kurosaki', 'Oh, I wish I could find Grandmother\'s recipe book. She had a sunrise manju nobody can recreate...'),
    { fx: { flag: 'recipe_1' } },
  ] },
  { id: 'recipe_2', phase: 'after_action', act: 'explore', prio: 55, when: { chain: 'recipe', flag: 'recipe_1', notFlag: 'recipe_2' }, lines: [
    N('In a box of donated books outside Hondana Books: a stained, hand-sewn notebook. "Kurosaki — recipes — 1961".'),
    { fx: { flag: 'recipe_2', item: { daifuku: 1 } } },
  ] },
  { id: 'recipe_3', phase: 'hangout', loc: 'wagashi', prio: 60, when: { chain: 'recipe', flag: 'recipe_2', notFlag: 'recipe_3' }, lines: [
    N('You hand the notebook to Hinode. She flips to a page marked "Hinode Manju — for the first sunrise".'),
    H('...She named a sweet after me? Before I was born? Before Mum was born?!', 'surprised', 'exclaim'),
    H('No — it\'s named after the sunrise. But... still. Let\'s make it. Together. Right now.', 'excited'),
    N('Three failed batches later, a golden manju with a pale orange centre. It tastes like morning.'),
    { fx: { flag: 'recipe_3', ap: 20, trust: 6, mem: { id: 'hinode_manju', cat: 'moment', title: 'Hinode Manju', text: 'You recreated her great-grandmother\'s lost "sunrise manju" together. It tastes like morning.', weight: 5, album: true, face: 'excited' } } },
  ] },

  { id: 'letter_1', phase: 'hangout', loc: 'rooftop', prio: 50, when: [{ chain: 'letter' }, { notFlag: 'letter_1' }, { metMin: 8 }], lines: [
    H('Hey, wanna hear something embarrassing? In first year I buried a time capsule under the cherry tree by the gym.', 'blush'),
    H('A letter to "me, at graduation". I\'m scared to dig it up.', 'sad'),
    { choice: [
      { t: 'Let\'s dig it up together. When you\'re ready.', tone: 'sincere', fx: { flag: 'letter_1' }, r: { default: [H('...Okay. Before graduation. Promise?', 'blush')] } },
      { t: 'Some things are better buried.', tone: 'space', fx: { flag: 'letter_1' }, r: { default: [H('Ha. Maybe.', 'neutral')] } },
    ] },
  ] },
  { id: 'letter_2', phase: 'hangout', prio: 60, when: [{ chain: 'letter' }, { flag: 'letter_1' }, { notFlag: 'letter_2' }, { month: [2, 3] }, { stage: 2 }], lines: [
    N('Under the gym\'s cherry tree, you dig up a rusty biscuit tin. Inside, a letter in younger handwriting.'),
    H('(reading) "Dear me at graduation. Did you become brave? Did you take the pictures you wanted? Did anyone see the real you?"', 'sad', 'drops'),
    H('...', 'love', 'drops'),
    H('Tell her yes. Tell her yes to all three, {jr}.', 'love', 'heart'),
    { fx: { flag: 'letter_2', ap: 20, trust: 8, mem: { id: 'time_capsule', cat: 'moment', title: 'Dear me at graduation', text: '"Did anyone see the real you?" She asked you to tell her younger self: yes.', weight: 6, album: true, face: 'love' } } },
  ] },

  { id: 'obs_1', phase: 'hangout', loc: 'observatory', prio: 60, when: { chain: 'observatory', notFlag: 'obs_1' }, lines: [
    N('The broken dome of the old observatory frames a perfect circle of stars.'),
    H('How did you find this place?! This is the best spot in the whole prefecture!', 'excited', 'exclaim'),
    H('That\'s Orion. That\'s Sirius. And that... is the most romantic thing anyone\'s ever shown me. Ehehe.', 'love', 'heart'),
    { fx: { flag: 'obs_1', ap: 20, pref: 'stars', mem: { id: 'observatory', cat: 'place', title: 'The broken dome', text: 'You showed her the abandoned observatory. A perfect circle of stars.', weight: 5, album: true, face: 'love' } } },
  ] },

  // ============================================================ HIDDEN EVENTS
  { id: 'hid_shooting_star', phase: 'hangout', prio: 70, when: [{ fn: (run) => Math.abs(run.day - run.world.hidden.shootingStar) <= 2 }, { slot: 2 }, { loc: ['riverside', 'observatory', 'park', 'shrine'] }], lines: [
    N('The Perseids. A streak of light tears across the sky. Then another.'),
    H('Make a wish! Quick!', 'excited', 'exclaim'),
    { choice: [
      { t: 'Wish out loud: "This, forever."', tone: 'flirt', r: { great: [H('...You\'re not supposed to say it out loud, dummy. ...Same wish, though.', 'love', 'heart')], default: [H('Ehehe. Cheesy.', 'blush')] } },
      { t: 'Close your eyes and wish silently.', tone: 'sincere', r: { default: [N('When you open them, she\'s watching you instead of the sky.')] } },
    ] },
    { fx: { mem: { id: 'shooting_star', cat: 'moment', title: 'Shooting stars', text: 'Meteor shower night. When you opened your eyes, she was watching you, not the sky.', weight: 4, album: true, face: 'love' } } },
  ] },
  { id: 'hid_cat_nap', phase: 'arrive', loc: 'park', prio: 60, when: [{ fn: (run) => run.day >= run.world.hidden.catNap && run.day <= run.world.hidden.catNap + 10 }, { slot: 1 }, { weather: ['sunny', 'cloudy'] }, { notFlag: 'hid_catnap' }, { metMin: 3 }], bg: 'park', lines: [
    { bg: 'park' },
    N('On a bench in the dappled shade: Hinode, fast asleep, with three stray cats curled on her lap.'),
    { show: 'sleep_pillow' },
    { choice: [
      { t: 'Take a photo with your phone.', tone: 'tease', r: { default: [N('Click. She stirs.'), H('...Did you just... DELETE THAT.', 'annoyed', 'anger'), N('You do not delete it.')] } },
      { t: 'Sit beside her and wait.', tone: 'sincere', r: { default: [N('Twenty minutes later she wakes up, sees you, and goes bright red.'), H('...How long have you been there?!', 'blush', 'swirl')] } },
    ] },
    { fx: { flag: 'hid_catnap', met: true, ap: 12, mem: { id: 'cat_nap', cat: 'moment', title: 'Cat nap', text: 'You found her asleep on a park bench under a pile of stray cats.', weight: 3, album: true, face: 'sleepy' } } },
    { show: null },
  ] },
  { id: 'hid_snow_day', phase: 'slot_start', slot: 0, prio: 70, when: [{ fn: (run) => run.day === run.world.hidden.snowDay }, { metMin: 4 }], weatherForce: 'snow', bg: 'park', lines: [
    { bg: 'park' },
    N('Heavy snow overnight. School is cancelled! The whole town is white and silent.'),
    N('A snowball hits your window. Hinode is standing in your street, grinning.'),
    { show: 'cheer' },
    H('SNOW DAY! Snowman contest! Loser buys hot cocoa!', 'excited', 'exclaim'),
    N('Her snowman has a camera made of a matchbox. Yours has a startled expression. She says it\'s a self-portrait.'),
    { fx: { met: true, ap: 18, energy: -10, mem: { id: 'snow_day', cat: 'season', title: 'Snow day', text: 'School was cancelled for snow. Her snowman had a matchbox camera. Yours looked like a startled hamster.', weight: 4, album: true, face: 'excited' } } },
    { show: null },
  ] },

  // ============================================================ FINAL
  { id: 'finale', phase: 'slot_start', day: D(3, 31), slot: 2, prio: 100, bg: 'station', lines: [
    { bg: 'station' },
    N('March 31st. The last evening of the year that started under the cherry blossoms.'),
    { fx: { call: (run) => { run.pendingEnding = 'auto'; } } },
  ] },
];

// Hinode-initiated random encounters. She approaches *you*.
export const ENCOUNTERS = [
  { id: 'enc_walk_home', loc: 'entrance', act: ['walk_home'], p: 0.55, lines: [
    N('The gate light flickers on. Footsteps behind you.'),
    { show: 'stand_smile' },
    { byStage: {
      1: [H('Oh, {jr}! Going home? Same direction as me. ...Walk with me, then. It\'s getting dark.', 'smile')],
      2: [H('{jr}... are you waiting for someone? Ah— never mind! Let\'s just walk. Together. Since we\'re both here.', 'shy')],
      3: [H('There you are! I waited ages. Hold my bag— I mean, hold my hand. Either. Both.', 'heart', 'heart')],
    } },
    N('You walk home the long way, past the river. The streetlights come on one by one.'),
    { show: null },
    { fx: { ap: 8, met: true, mem: { id: 'walk_home', cat: 'place', title: 'Walking home together', text: 'She found you waiting at the school gate and you walked home the long way, past the river.', weight: 3 } } },
  ] },
  { id: 'enc_entrance_morning', loc: 'entrance', slot: 0, p: 0.2, lines: [
    N('Somebody bumps into you at the lockers. On purpose.'),
    { show: 'stand_happy' },
    H('Morning, sleepyhead! Your tie is crooked. ...Here. Fixed. You\'re welcome.', 'grin'),
    { show: null },
    { fx: { ap: 4, met: true } },
  ] },
  { id: 'enc_classroom', loc: 'classroom', slot: 0, p: 0.14, lines: [
    N('The classroom door slides open. A familiar face peeks in.'),
    { show: 'stand_happy' },
    { byStage: {
      1: [H('Oh, {jr}! I was just passing by. Definitely not looking for you. Hehe, your hair\'s sticking up.', 'grin')],
      2: [H('Ah— {jr}. I, um, borrowed your eraser last week. Here. Bye!', 'blush', 'swirl')],
      3: [H('Morning, {jr}~ Just came to say hi. Hi! Okay bye, homeroom!', 'love', 'heart')],
    } },
    { show: null },
    { fx: { ap: 4, met: true } },
  ] },
  { id: 'enc_konbini_night', loc: 'konbini', slot: 2, p: 0.25, lines: [
    N('The door chimes. Hinode, in a hoodie and sandals, freezes when she sees you.'),
    { show: 'stand_front2' },
    H('You saw nothing. I am not here buying three puddings at 10pm.', 'blush'),
    { show: null },
    { fx: { ap: 5, met: true } },
  ] },
  { id: 'enc_library_poke', loc: 'library', slot: [1, 2], p: 0.15, lines: [
    N('Something pokes the back of your head. A pencil eraser.'),
    { show: 'stand_smile' },
    H('(whisper) Studying hard, {jr}? Boring~', 'grin'),
    N('She sits two seats away and pretends to read. You catch her looking twice.'),
    { show: null },
    { fx: { ap: 5, met: true } },
  ] },
  { id: 'enc_run_cheer', loc: ['riverside', 'park', 'schoolyard'], p: 0.12, act: ['run_river', 'jog_park', 'run_track', 'sports_club'], lines: [
    N('Halfway through your run you hear a shutter click.'),
    { show: 'stand_happy' },
    H('Ooh, sweaty junior! Very dramatic! I\'m calling this one "Struggle".', 'grin', 'excite_marks'),
    { show: null },
    { fx: { ap: 4, met: true } },
  ] },
  { id: 'enc_cafe_shift', loc: 'cafe', p: 0.18, act: ['job_cafe'], lines: [
    N('A new customer sits at your table. Of course it\'s her.'),
    { show: 'stand_smile' },
    H('One cream soda, please. And service with a smile, waiter-kun~', 'grin'),
    N('She leaves a ¥10 tip and a napkin drawing of your "waiter face".'),
    { show: null },
    { fx: { ap: 6, met: true } },
  ] },
  { id: 'enc_bookstore', loc: 'bookstore', p: 0.12, lines: [
    N('Two hands cover your eyes from behind.'),
    H('Guess who~', 'grin'),
    { show: 'stand_happy' },
    H('Wrong! Wait, you didn\'t guess. ...Right, it\'s me. Whatcha reading?', 'wink_heart'),
    { show: null },
    { fx: { ap: 5, met: true } },
  ] },
  { id: 'enc_jealous', loc: 'classroom', act: ['class_social'], p: 0.25, when: { stage: 2 }, lines: [
    N('While you chat with your classmate Mina, you notice Hinode in the corridor. She sees you laughing. She walks away fast.'),
    { fx: { jealousy: 4 } },
  ] },
];
