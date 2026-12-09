// School-year events in the spirit of 90s dating sims (Tokimeki Memorial): exams with a posted ranking,
// study sessions, the culture festival (class booth + the bonfire dance), the photo club Christmas party,
// the end-of-summer homework panic and a New Year's Eve phone call.
import { dayOf, nthWeekday } from '../calendar.js';
import { effStat } from '../state.js';
import { streamFor } from '../rng.js';

const H = (h, f, e) => ({ h, f, e });
const N = (n) => ({ n });
const D = (m, d) => dayOf(m, d);
const FEST = nthWeekday(11, 1, 6);

// ---- exams: where your name lands on the board (out of 240 second-years)
export const EXAMS = [
  { term: 1, day: D(7, 1), results: D(7, 6), studyFrom: D(6, 21), label: 'Term 1 finals' },
  { term: 2, day: D(12, 1), results: D(12, 6), studyFrom: D(11, 21), label: 'Term 2 finals' },
];
export function examRank(run, term) {
  const studied = run.flags['exam_study_' + term] ? 12 : 0;
  const crammed = run.flags['exam_cram_' + term] ? 5 : 0;
  const r = streamFor(run.seed, 'exam', term);
  const tired = run.energy < 25 ? -6 : 0;
  const score = effStat(run, 'int') + studied + crammed + tired + (r.next() * 14 - 7);
  const p = Math.max(0, Math.min(1, (score - 8) / 82));
  return Math.max(1, Math.min(240, Math.round(240 * Math.pow(1 - p, 1.35)) || 1));
}
const SUBJ = ['Japanese', 'Maths', 'English', 'Science', 'Social Studies'];
export function examCard(run, term) {
  const rank = run.flags['exam_rank_' + term] || examRank(run, term);
  const r = streamFor(run.seed, 'subjects', term);
  const avg = 97 - (rank - 1) * 0.3;
  const sc = SUBJ.map(() => Math.max(4, Math.min(100, Math.round(avg + r.next() * 16 - 8))));
  const total = sc.reduce((a, b) => a + b, 0);
  return { title: 'Exam Results', sub: term === 1 ? 'Term 1 finals' : 'Term 2 finals', rows: SUBJ.map((label, i) => ({ label, value: sc[i], max: 100 })),
    total: { label: 'Class rank', show: ['{0} of {1}', rank, 240] }, verdict: ['Total {0} / 500', total] };
}
const tier = (term, lo, hi) => (run) => { const k = run.flags['exam_rank_' + term]; return k >= lo && k <= hi; };

const examEvents = EXAMS.flatMap(({ term, day, results, studyFrom }) => [
  // a week before: she drags you to the library (TokiMemo's "study together" invitation)
  { id: 'exam_study_' + term, phase: 'hangout', prio: 66, when: [{ dayMin: studyFrom, dayMax: day - 1 }, { metMin: 3 }], lines: [
    { show: 'pose' },
    H(term === 1 ? 'Finals are next week, {jr}. And by the look on your face, you haven\'t opened a single book.' : 'Term finals again. December exams are the worst. Cold hands, cold brain.', 'tease'),
    H('I\'m studying for my entrance exam anyway. Want to suffer together? Library. Right now.', 'happy'),
    { choice: [
      { t: 'Yes, please. Teach me your ways, senpai.', tone: 'sincere', fx: { flag: 'exam_study_' + term, stat: { int: 4 }, energy: -8, met: true },
        r: { great: [N('Two hours at the long table by the window. She explains things with her pencil in her mouth, which shouldn\'t be that distracting.'), H('See? You\'re not hopeless. Just lazy. ...Same time tomorrow?', 'love', 'heart')],
          default: [N('Two hours of quiet studying. She keeps stealing your eraser.'), H('Not bad, {jr}. I expect a good rank.', 'smile')] } },
      { t: 'Only if you buy the snacks.', tone: 'tease', fx: { flag: 'exam_study_' + term, stat: { int: 3 }, energy: -6, met: true },
        r: { great: [H('Deal. But every wrong answer costs you one melon pan.', 'grin'), N('You lose four melon pans. It\'s worth it.')], default: [H('Ugh, fine. Bribery accepted.', 'annoyed')] } },
      { t: 'I\'ve got it covered. I\'ll study alone.', tone: 'space', fx: { counter: { exam_alone: 1 } },
        r: { great: [H('Ooh, confident. I\'ll be checking the board, you know.', 'tease')], default: [H('...Okay. Suit yourself.', 'neutral')] } },
    ] },
    { show: null },
  ] },
  // the exam itself takes the morning
  { id: 'exam_day_' + term, phase: 'slot_start', day, slot: 0, prio: 75, bg: 'classroom', lines: [
    { bg: 'classroom' },
    N(term === 1 ? 'Term 1 finals. The classroom smells of pencil shavings and panic.' : 'Term 2 finals. The radiator ticks. Somebody\'s pencil snaps in the silence.'),
    { if: { flag: 'exam_study_' + term }, then: [N('The first question is one she drilled you on. You can almost hear her: "See? Not hopeless."')], else: [N('You stare at question one. Question one stares back.')] },
    { choice: [
      { t: 'Work through it carefully, one question at a time.', tone: 'honest', fixed: 'good', noAp: true, fx: { flag: 'exam_cram_' + term, energy: -15 } },
      { t: 'Trust your gut and finish early.', tone: 'joke', fixed: 'ok', noAp: true, fx: { energy: -5, pmood: 5 } },
    ] },
    N('The bell rings. Pencils down.'),
    { fx: { call: (run) => { run.flags['exam_rank_' + term] = examRank(run, term); } } },
  ] },
  // results on the board in the entrance hall
  { id: 'exam_results_' + term, phase: 'slot_start', day: results, slot: 0, prio: 74, interlude: true, bg: 'entrance', lines: [
    { bg: 'entrance' },
    { fx: { call: (run) => { if (!run.flags['exam_rank_' + term]) run.flags['exam_rank_' + term] = examRank(run, term); } } },
    N('Exam results are posted in the entrance hall. A crowd of second-years presses against the board.'),
    N('You find your name: rank {f:exam_rank_' + term + '} of 240.'),
    { card: (run) => examCard(run, term) },
    { if: { fn: tier(term, 1, 10) }, then: [
      N('People are whispering your name. Somebody takes a photo of the board.'),
      { show: 'stand_happy' },
      H('Top ten?! {JR}! Who are you and what have you done with my lazy junior?', 'surprised', 'excite_marks'),
      H('...I\'m kind of proud. A lot proud. Don\'t let it go to your head.', 'love', 'heart'),
      { fx: { rep: 6, pmood: 12, money: 5000, ap: 10, stat: { con: 3 }, mem: { id: 'exam_top_' + term, cat: 'moment', title: 'Top ten', text: 'Your name was in the top ten on the exam board. She said she was proud of you. "A lot proud."', weight: 3, album: true, face: 'love' } } },
      N('Your parents are so pleased they hand you an envelope. ¥5,000 "for books". You are fairly sure that\'s not what it\'s for.'),
    ], else: [{ if: { fn: tier(term, 11, 60) }, then: [
      { show: 'stand_smile' },
      H('Ooh, not bad, {jr}. Upper half and everything.', 'smile'),
      H('Next time, top ten. I\'m setting the goal. You\'re welcome.', 'tease'),
      { fx: { rep: 3, pmood: 6 } },
    ], else: [{ if: { fn: tier(term, 61, 170) }, then: [
      { show: 'stand_front' },
      H('Right in the middle. The most... average junior in the whole school.', 'tease'),
      { choice: [
        { t: '"Average is a perfectly respectable place to live."', tone: 'joke', r: { great: [H('Ahaha! True. I\'ll visit sometimes.', 'happy')], default: [H('Mm. Lazy philosophy.', 'neutral')] } },
        { t: '"Help me do better next time?"', tone: 'sincere', fx: { flag: 'exam_tutor' }, r: { great: [H('...Okay. Library, every Thursday. No excuses.', 'blush')], default: [H('If you actually show up, sure.', 'neutral')] } },
      ] },
    ], else: [
      N('You have to look near the bottom. Quite near the bottom.'),
      { show: 'stand_front2' },
      H('...Oh no. Oh, {jr}. Oh no no no.', 'surprised', 'drops'),
      H('That\'s it. You\'re getting tutored. Mandatory senpai lessons. I won\'t have my junior failing.', 'annoyed', 'anger'),
      { fx: { rep: -3, pmood: -8, flag: 'exam_tutor', stat: { int: 2 } } },
    ] }] }] },
    { if: { flag: 'zo_met' }, then: [N('At the very top of the third-year board, as always: ZO. He walks past it without looking.')] },
    { show: null },
  ] },
]);

// ---- culture festival: the class booth, and the bonfire dance (the legend every dating sim has)
const festEvents = [
  { id: 'fest_prep', phase: 'slot_start', day: FEST - 7, slot: 0, prio: 72, bg: 'classroom', lines: [
    { bg: 'classroom' },
    N('Homeroom. One week to the culture festival, and class 2-B still hasn\'t decided what to do.'),
    N('The class rep writes three ideas on the board and looks at you, because you made the mistake of making eye contact.'),
    { choice: [
      { t: 'A maid & butler café. Everyone loves a café.', tone: 'joke', fixed: 'good', noAp: true, fx: { flag: 'booth_cafe', stat: { cha: 3 } } },
      { t: 'A haunted house. Maximum screaming.', tone: 'tease', fixed: 'good', noAp: true, fx: { flag: 'booth_haunted', stat: { cre: 2, fit: 1 } } },
      { t: 'A photo studio with backdrops. Retro instant photos.', tone: 'sincere', fixed: 'good', noAp: true, fx: { flag: 'booth_photo', stat: { cre: 3 } } },
    ] },
    N('The vote is unanimous, mostly because everyone wants to go home. Six days of cardboard, tape and paint follow.'),
    { fx: { stat: { cre: 2 }, energy: -10 } },
  ] },
  { id: 'fest_booth', phase: 'slot_start', day: FEST, slot: 0, prio: 72, bg: 'classroom', lines: [
    { bg: 'classroom' },
    N('Culture festival, morning. The school is unrecognisable: streamers, music, families, food stalls in the courtyard.'),
    { if: { flag: 'booth_cafe' }, then: [
      N('You\'re on the first shift at the 2-B café, in a borrowed butler jacket that is slightly too big.'),
      { show: 'pose' },
      H('One cream soda, please, Mister Butler~ And say "welcome home, my lady."', 'tease', 'note'),
      { choice: [
        { t: '"Welcome home, my lady." (deep bow)', tone: 'flirt', r: { great: [H('...!! I-I wasn\'t ready for you to actually do it!', 'blush', 'swirl')], ok: [H('Ehehe! Ten out of ten. I\'m tipping.', 'happy')], bad: [H('...You\'re too good at that. Suspicious.', 'neutral')] } },
        { t: '"That\'ll be ¥3,000 for the attitude, my lady."', tone: 'tease', r: { great: [H('Ahaha! Worth it!', 'happy')], default: [H('Rude butler. One star.', 'annoyed')] } },
      ] },
    ], else: [{ if: { flag: 'booth_haunted' }, then: [
      N('You\'re the ghost behind the third curtain of the 2-B haunted house. Your job: jump out. Your costume: a sheet.'),
      N('A familiar voice in the dark: "It\'s fine, it\'s FINE, it\'s just cardboard—"'),
      { choice: [
        { t: 'Jump out with your best "BOO".', tone: 'tease', r: { great: [N('She screams, grabs your sheet, and then recognises your shoes.'), H('{JR}!!! I\'m going to haunt YOU!', 'annoyed', 'anger'), H('...Ahaha. Okay, that was good. Do it to the next couple.', 'happy')], default: [H('Kyaa— ...Seriously?! Seriously?!', 'surprised', 'drops')] } },
        { t: 'Lift the sheet. "It\'s only me."', tone: 'support', r: { great: [H('...Thanks. I\'m not scared. My legs are just doing a thing.', 'blush')], default: [H('Ehh, you ruined the immersion.', 'neutral')] } },
      ] },
    ], else: [
      N('You run the 2-B photo studio: painted backdrops and a borrowed instant camera. A queue forms by mid-morning.'),
      { show: 'stand_happy' },
      H('A photo studio?! You stole my whole personality! ...Take my picture. With you. For quality control.', 'happy', 'heart'),
      N('The instant photo develops slowly in her hands: the two of you, both blinking. She keeps it anyway.'),
      { fx: { mem: { id: 'fest_photo', cat: 'moment', title: 'Quality control', text: 'At the culture festival she had her picture taken with you at the 2-B photo studio. You both blinked. She kept it.', weight: 3, album: true, face: 'happy' } } },
    ] }] },
    { show: null },
    N('At four o\'clock the student council announces the visitor vote for the best class booth.'),
    { card: (run) => boothCard(run) },
    { if: { fn: (run) => run.flags.booth_rank === 1 }, then: [
      N('"...and the Best Booth award goes to... class 2-B!" Your class screams. Somebody throws a paper streamer at you.'),
      { fx: { rep: 6, stat: { con: 2 }, mem: { id: 'best_booth', cat: 'moment', title: 'Best Booth', text: 'Class 2-B won the Best Booth award at the culture festival.', weight: 3, album: true, face: 'happy' } } },
    ], else: [{ if: { fn: (run) => run.flags.booth_rank <= 3 }, then: [N('Third place or better. Not bad for six days of cardboard.'), { fx: { rep: 3 } }], else: [N('Class 2-B doesn\'t place. The class rep declares it "a moral victory".')] }] },
    { fx: { met: true } },
  ] },
  { id: 'bonfire', phase: 'slot_start', day: FEST, slot: 2, prio: 82, bg: 'schoolyard', lines: [
    { bg: 'schoolyard' },
    N('After the festival, the closing bonfire. Cardboard from every booth goes into the flames, and the folk dance music starts.'),
    N('There\'s a story every student knows: the two who dance the very last song by the bonfire will be together, always.'),
    { show: 'stand_front' },
    { byStage: {
      1: [
        H('Ugh, the last-song legend. It\'s so cheesy. ...Not that anyone\'s asked me, anyway.', 'neutral'),
        { choice: [
          { t: '"Then I\'m asking. Dance with me?"', tone: 'flirt', r: { great: [H('...Okay. Don\'t step on my feet.', 'blush', 'swirl'), N('You\'re both terrible at it. She laughs the whole time.')], default: [H('Ehh? Ahaha, nice try, {jr}. Go practise on someone your own age.', 'tease')] }, fx: { flag: 'bonfire_asked' } },
          { t: 'Watch the fire with her instead.', tone: 'space', r: { default: [N('You stand side by side as the sparks climb into the dark.'), H('...This is nice too.', 'smile')] } },
        ] },
      ],
      2: [
        H('The last song is coming. ...Not that I care about the legend or anything.', 'blush'),
        { choice: [
          { t: 'Hold out your hand. "May I have this dance?"', tone: 'flirt', fx: { flag: 'bonfire_dance' }, r: {
            great: [H('...You\'re really asking? ...Okay.', 'love', 'heart'), N('Her hand is warm. The music slows. Around the fire, couples turn, and the two of you are one of them.'), N('When the last note fades, she doesn\'t let go right away.')],
            default: [H('...Okay. Just once.', 'blush'), N('You dance the last song. Neither of you says a word.')] } },
          { t: '"Want to dance? As friends."', tone: 'honest', r: { great: [H('"As friends." Mm. Sure. As friends.', 'smile')], default: [H('...Friends. Right. Okay.', 'neutral')] } },
          { t: 'Ask a classmate to dance instead.', tone: 'joke', fx: { jealousy: 2 }, r: { default: [N('You dance with the class rep. Over her shoulder you see Hinode watching the fire, very still.'), H('...Have fun?', 'neutral')] } },
        ] },
      ],
      3: [
        H('So. Last song. Are you going to ask me, or do I have to ask you?', 'tease'),
        N('You take her hand before she finishes. The music slows.'),
        H('...Everyone\'s looking.', 'blush', 'swirl'),
        N('She rests her forehead against your shoulder for the final turn.'),
        { fx: { flag: 'bonfire_dance' } },
      ],
    } },
    { if: { flag: 'bonfire_dance' }, then: [
      { fx: { met: true, ap: 22, trust: 6, mem: { id: 'bonfire', cat: 'season', title: 'The last song', text: 'You danced the last song by the culture festival bonfire. The legend says those two will be together, always.', weight: 6, album: true, face: 'love' } } },
      { if: { flag: 'zo_met' }, then: [N('On the far side of the fire, Zo watches for a moment, then turns and helps the teachers stack chairs.'), { fx: { zo: { tension: 4, conf: -3 } } }] },
    ], else: [
      { fx: { met: true } },
      { if: [{ flag: 'zo_met' }, { notFlag: 'bonfire_asked' }, { stageMax: 2 }], then: [
        N('When the last song starts, Zo appears at her side and says something you can\'t hear. She laughs, surprised, and takes his hand.'),
        { fx: { zo: { hz: 4, tension: 6 }, jealousy: 2 } },
      ] },
    ] },
    { show: null },
  ] },
];

function boothCard(run) {
  const booth = run.flags.booth_cafe ? 'cafe' : run.flags.booth_haunted ? 'haunted' : 'photo';
  const skill = booth === 'cafe' ? effStat(run, 'cha') : booth === 'haunted' ? (effStat(run, 'cre') + effStat(run, 'fit')) / 2 : effStat(run, 'cre');
  const r = streamFor(run.seed, 'booth');
  const luck = Math.round(r.next() * 30);
  const score = Math.round(skill * 0.7 + luck);
  const rank = score >= 60 ? 1 : score >= 48 ? 2 : score >= 38 ? 3 : score >= 28 ? 5 : 7;
  run.flags.booth_rank = rank;
  return { title: 'Culture Festival', sub: booth === 'cafe' ? 'Class 2-B: Maid & Butler Café' : booth === 'haunted' ? 'Class 2-B: Haunted House' : 'Class 2-B: Photo Studio',
    rows: [{ label: 'Your effort', value: Math.round(skill * 0.7), max: 70 }, { label: 'Crowd luck', value: luck, max: 30 }, { label: 'Visitors', value: 60 + score * 5, max: 560, show: String(60 + score * 5) }],
    total: { label: 'Booth ranking', show: ['{0} of {1}', rank, 8] } };
}

// ---- Sports Day: pick your event, your stats and some luck decide the place, she cheers (or laughs)
const SPORTS = {
  sprint: { name: '100m sprint', score: (run) => effStat(run, 'fit') },
  bread: { name: 'Bread-eating race', score: (run) => (effStat(run, 'fit') + effStat(run, 'cha')) / 2, luck: 40 },
  borrow: { name: 'Borrowing race', score: (run) => effStat(run, 'cha') },
  relay: { name: 'Class relay (anchor)', score: (run) => (effStat(run, 'fit') * 2 + effStat(run, 'con')) / 3 },
};
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
function sportsCard(run) {
  const ev = SPORTS[run.flags.sports_event] || SPORTS.sprint;
  const r = streamFor(run.seed, 'sports', run.flags.sports_event);
  const luck = Math.round(r.next() * (ev.luck || 25));
  const bonus = run.flags.borrow_hinode ? 8 : 0;
  const perf = Math.round(ev.score(run) * 0.75 + luck + bonus);
  const place = perf >= 62 ? 1 : perf >= 50 ? 2 : perf >= 40 ? 3 : perf >= 30 ? 4 : perf >= 20 ? 5 : 6;
  run.flags.sports_place = place;
  const rows = [{ label: 'Your form', value: Math.round(ev.score(run) * 0.75), max: 75 }, { label: 'Luck', value: luck, max: ev.luck || 25 }];
  if (bonus) rows.push({ label: 'Running with Hinode', value: bonus, max: 10 });
  if (run.flags.sports_event === 'sprint') rows.push({ label: 'Time', value: 0, max: 1, show: (11.4 + Math.max(0, 80 - perf) * 0.05).toFixed(2) + 's' });
  return { title: 'Sports Day', sub: ev.name, rows, total: { label: 'Place', show: ['{0} of {1}', ORD[place - 1], 6] } };
}
const pickEvent = (id) => ({ call: (run) => { run.flags.sports_event = id; } });

const sportsEvents = [
  { id: 'sports_day', phase: 'slot_start', day: nthWeekday(10, 1, 6), slot: 0, prio: 70, bg: 'schoolyard', lines: [
    { bg: 'schoolyard' },
    N('Sports Day. The whole school is out on the field, split into the red team and the white team. Flags snap in the wind.'),
    { show: 'cheer' },
    H('{JR}! Which event are you in? I\'m watching from the third-years\' tent, so don\'t embarrass me!', 'excited', 'exclaim'),
    N('The PE teacher is holding the sign-up sheet. Which event do you enter?'),
    { choice: [
      { t: 'The 100m sprint. (FIT)', fixed: 'good', noAp: true, fx: pickEvent('sprint') },
      { t: 'The bread-eating race. (FIT + CHA, lots of luck)', fixed: 'good', noAp: true, fx: pickEvent('bread') },
      { t: 'The borrowing race. (CHA)', fixed: 'good', noAp: true, fx: pickEvent('borrow') },
      { t: 'Anchor in the class relay. (FIT + CON)', fixed: 'good', noAp: true, fx: pickEvent('relay') },
    ] },
    { show: null },
    { if: { fn: (run) => run.flags.sports_event === 'borrow' }, then: [
      N('Bang. You sprint to the table and flip a card. It says: "Someone you like."'),
      { choice: [
        { t: 'Run to the third-years\' tent and grab Hinode.', tone: 'flirt', fx: { flag: 'borrow_hinode' }, r: {
          great: [{ show: 'stand_happy' }, H('Me?! What does the card say? ...Don\'t tell me. Just RUN!', 'blush', 'heart'), N('You cross the line together, hand in hand. The announcer reads your card aloud. The whole school cheers. She is the colour of a tomato.')],
          default: [{ show: 'stand_front2' }, H('Eh? Me? Okay, okay, I\'m coming!', 'surprised', 'exclaim'), N('She runs with you. When the announcer reads your card out loud, she covers her face.')] } },
        { t: 'Grab the PE teacher.', tone: 'joke', r: { default: [N('The PE teacher is surprisingly fast. The announcer reads your card. The teacher is deeply moved.'), { show: 'stand_happy' }, H('AHAHAHA! I can\'t breathe!', 'happy')] } },
      ] },
      { show: null },
    ], else: [N('On your marks... get set...'), N('BANG.')] },
    { card: (run) => sportsCard(run) },
    { show: 'cheer' },
    { if: { fn: (run) => run.flags.sports_place === 1 }, then: [
      { if: { fn: (run) => run.flags.sports_event === 'relay' }, then: [
        N('You take the baton in third place. Your legs burn. You pass one runner. Then another. The tape breaks against your chest.'),
        H('YOU DID IT! That\'s my junior! — I mean, that\'s a junior! A junior I know!', 'wink_heart', 'excite_marks'),
        { fx: { ap: 18, rep: 8, stat: { con: 3 }, mem: { id: 'relay_win', cat: 'moment', title: 'Sports Day anchor', text: 'You won the relay. She screamed "That\'s my junior!" in front of the whole school.', weight: 4, album: true, face: 'excited' } } },
      ], else: [
        H('FIRST PLACE! {JR}! Did everyone see that? That\'s my junior!', 'excited', 'excite_marks'),
        { fx: { ap: 14, rep: 6, stat: { con: 2 }, mem: { id: 'sports_win', cat: 'moment', title: 'Sports Day winner', text: 'You won your event at Sports Day. She cheered louder than anyone.', weight: 3, album: true, face: 'excited' } } },
      ] },
    ], else: [{ if: { fn: (run) => run.flags.sports_place <= 3 }, then: [
      H('A medal place! Not bad, {jr}. I\'m buying you a sports drink.', 'happy', 'note'),
      { fx: { ap: 8, rep: 4, stat: { con: 1 } } },
    ], else: [
      N('You give it everything. It is not enough. You finish wheezing, well behind.'),
      H('Ahaha! You were so red! ...You did your best, though. I saw.', 'neutral'),
      { fx: { ap: 4, rep: 1, mem: { id: 'relay_lose', cat: 'moment', title: 'Sports Day', text: 'You didn\'t win your event at Sports Day. She said she saw you give it your all.', weight: 2 } } },
    ] }] },
    { if: { flag: 'borrow_hinode' }, then: [{ fx: { ap: 8, mem: { id: 'borrow_race', cat: 'moment', title: 'Someone you like', text: 'In the borrowing race your card said "someone you like". You ran to her.', weight: 4, album: true, face: 'blush' } } }] },
    { show: null },
    { fx: { met: true, energy: -15 } },
  ] },
];

// ---- holidays
const holidayEvents = [
  // the last weekend of summer break: nobody's homework is done
  { id: 'summer_homework', phase: 'slot_start', day: D(8, 28), slot: 1, prio: 68, when: { ap: 120 }, bg: 'library', lines: [
    { bg: 'home' },
    N('August 28th. Summer break ends in four days. Your homework sits on the desk, untouched, judging you.'),
    N('Your phone buzzes: "status report on your summer homework. be honest. — H"'),
    { choice: [
      { t: '"Done! All of it." (it\'s true)', tone: 'honest', need: { int: 40 }, fx: { flag: 'hw_done' }, r: { default: [N('Three minutes later: "...then come and help ME. library. NOW. i have three essays."')] } },
      { t: '"Define \'done\'."', tone: 'joke', r: { default: [N('"I KNEW IT. library. bring snacks. we\'re doing this together."')] } },
    ] },
    { bg: 'library' },
    N('Four hours in the library, surrounded by other panicking students.'),
    { show: 'stand_front' },
    { if: { flag: 'hw_done' }, then: [
      H('You\'re a lifesaver. I take back every time I called you lazy. ...Most of them.', 'happy', 'heart'),
      { fx: { ap: 10, trust: 4, stat: { int: 2 } } },
    ], else: [
      H('Okay, you do the maths, I\'ll do the reading report, and we never speak of this.', 'tease'),
      N('By sunset, everything is done and you have both forgotten what the sun looks like.'),
      { fx: { ap: 8, stat: { int: 4 }, energy: -15 } },
    ] },
    { fx: { met: true, mem: { id: 'summer_homework', cat: 'season', title: 'Homework panic', text: 'The last weekend of summer break: four hours in the library with her, finishing everything at the last minute.', weight: 2, face: 'happy' } } },
    { show: null },
  ] },
  // the photo club's Christmas party with a present exchange
  { id: 'xmas_party', phase: 'slot_start', day: D(12, 25), slot: 1, prio: 72, when: { ap: 120 }, bg: 'clubroom', lines: [
    { bg: 'clubroom' },
    N('Christmas Day. The photo club\'s Christmas party: fairy lights taped to the enlarger, a cake, and the traditional present exchange.'),
    { show: 'pose' },
    H('Rules: everyone brings one present, we pass them round while the music plays, and you keep whatever you\'re holding when it stops. No complaints!', 'happy', 'note'),
    N('What did you bring?'),
    { choice: [
      { t: 'A handmade card and a roll of film.', tone: 'sincere', fx: { flag: 'xmas_gift_film' }, r: { default: [] } },
      { t: 'A pair of warm gloves.', tone: 'support', fx: { flag: 'xmas_gift_gloves' }, r: { default: [] } },
      { t: 'A rubber chicken. Obviously.', tone: 'joke', fx: { flag: 'xmas_gift_chicken' }, r: { default: [] } },
    ] },
    N('The music stops. Hinode looks down at the parcel in her hands. It\'s yours.'),
    { if: { flag: 'xmas_gift_film' }, then: [
      H('...You made this card yourself? It\'s a drawing of my camera. ...It\'s really good.', 'love', 'heart'),
      { fx: { ap: 14, trust: 5 } },
    ], else: [{ if: { flag: 'xmas_gift_gloves' }, then: [
      H('Gloves! My hands are always freezing in the darkroom. How did you know? ...Don\'t answer that.', 'blush'),
      { fx: { ap: 10, trust: 4 } },
    ], else: [
      H('...A rubber chicken.', 'neutral'),
      N('She squeezes it. It honks. The whole club collapses laughing, and so does she.'),
      H('I\'m naming it Senpai. It\'s the best present here and I hate that.', 'happy', 'excite_marks'),
      { fx: { ap: 8 } },
    ] }] },
    N('In your hands: a small, flat parcel. Inside, a photo of the riverside at dawn. On the back, in familiar handwriting: "for whoever gets this. — H"'),
    { fx: { met: true, mem: { id: 'xmas_party', cat: 'season', title: 'Present exchange', text: 'At the photo club Christmas party, your present ended up with her. Hers ended up with you.', weight: 3, album: true, face: 'happy' } } },
    { show: null },
  ] },
  // New Year's Eve: counting down together on the phone
  { id: 'nye_call', phase: 'day_end', day: D(12, 31), prio: 72, when: { any: [{ flag: 'has_number' }, { stage: 2 }] }, lines: [
    N('December 31st, 11:58pm. The TV is showing the countdown. Your phone lights up: Hinode.'),
    H('{jr}! Are you watching? Two minutes! ...I wanted to hear the year end with you. Is that weird?', 'happy'),
    { choice: [
      { t: '"Not weird. Count down with me."', tone: 'sincere', r: { great: [N('Ten. Nine. Eight... You count together, her voice a little breathless.'), H('...Happy New Year, {jr}. You\'re the first person I said it to.', 'love', 'heart')], default: [N('You count down together. Somewhere far away, a temple bell starts ringing.'), H('Happy New Year!', 'happy')] } },
      { t: '"Only if you promise this year will be better than the last."', tone: 'flirt', r: { great: [H('...It already is. Shut up. Three, two, one— Happy New Year!', 'blush', 'heart')], default: [H('Ehh, that\'s a lot of pressure. Happy New Year anyway!', 'tease')] } },
    ] },
    { fx: { ap: 10, trust: 3, mem: { id: 'nye_call', cat: 'season', title: 'Countdown', text: 'On New Year\'s Eve she called you so you could hear the year end together.', weight: 3, face: 'love' } } },
  ] },
];

export const SCHOOL_EVENTS = [...examEvents, ...festEvents, ...sportsEvents, ...holidayEvents];
