// The endings. Each has its own scene, background, expression and title.
// Zo (the rival) adds two outcomes and a short epilogue line to every other ending, based on your history with him.
const H = (h, f, e) => ({ h, f, e });
const N = (n) => ({ n });
const Z = (z, f, e) => ({ z, f, e });

export function determineEnding(run) {
  const h = run.hin; const z = run.zo || {};
  if (h.stage >= 5) return 'marriage';
  if (h.stage === 4) return 'engaged';
  if (h.stage === 3) return 'dating';
  if (run.flags.hin_with_zo) return 'zo_route';                                     // earned by Zo, never the default
  if (z.met && z.pz >= 30 && run.flags.zo_honest_good) return 'mutual';
  if (h.stage === 2) return 'first_love';
  if (h.ap >= 140 || h.trust >= 28) return 'good_friends';
  return 'missed';
}

// Married players get one of five epilogues, chosen by the stat they grew the most this year.
export const STAT_ORDER = ['int', 'cha', 'fit', 'cre', 'con'];
export function topStat(run) {
  let best = 'int'; for (const k of STAT_ORDER) if ((run.stats[k] || 0) > (run.stats[best] || 0)) best = k; return best;
}
const FIVE_YEARS = [{ show: null }, { bg: 'shrine_dawn' }, N('— Five years later —')];
const WEDDING_CLOSE = (end) => [
  H('I love you. Every version of you. In every version of that year.', 'love', 'heart'),
  { cg: 'kiss' }, N('The shutter clicks. The second before you both smile.'), { cg: null }, { show: null }, N(end),
];
export const MARRIAGE_VARIANTS = {
  int: { title: 'The Scholar\'s Sunrise', stat: 'Intelligence', lines: [...FIVE_YEARS,
    N('You did the reading, the late nights, the scholarship. Now you lecture at the same Tokyo university she studied at.'),
    N('Her first photo book sits on your office shelf. Your name is in the acknowledgements: "for the junior who checked every caption twice."'),
    { cg: 'kimono' }, H('Professor {jr}. Ehehe. It still sounds fake. You\'re still my junior.', 'heart', 'heart'),
    N('The wedding is at Hikari Shrine. Half your students came. All of them are taking notes.'),
    ...WEDDING_CLOSE('THE END — The Scholar\'s Sunrise.')] },
  cha: { title: 'The Talk of the Town', stat: 'Charm', lines: [...FIVE_YEARS,
    N('Everyone on the shopping street knows your name. You took over the front of Kurosaki-do, and the line goes round the corner.'),
    N('Upstairs is "Hinode Photo Studio". Downstairs, customers come for daifuku and stay to hear you tell the story of the pond.'),
    { cg: 'kimono' }, H('You charmed my dad, the whole street, and the cat. Leave some charm for the vows, okay?', 'heart', 'heart'),
    N('The whole shotengai closed early. Mr. Kurosaki gives the speech and cries through all of it.'),
    ...WEDDING_CLOSE('THE END — The Talk of the Town.')] },
  fit: { title: 'Running Toward the Sunrise', stat: 'Fitness', lines: [...FIVE_YEARS,
    N('Every weekend for four years you made the three-hour trip. Twice, when the trains stopped, you ran the last station.'),
    N('Now you coach the school track team, and she photographs every race from the same corner of the field.'),
    { cg: 'kimono' }, H('You were late to our wedding rehearsal because you "warmed up". Who warms up for a rehearsal?!', 'heart', 'heart'),
    N('You marry at dawn, after a run up the shrine steps. You beat her to the top. She lets you think you did.'),
    ...WEDDING_CLOSE('THE END — Running Toward the Sunrise.')] },
  cre: { title: 'Developing Together', stat: 'Creativity', lines: [...FIVE_YEARS,
    N('The studio above Kurosaki-do has two names on the door now. Her photographs, your designs — the posters, the books, the shop sign.'),
    N('Your joint exhibition, "The Second Before", toured three cities. The last picture is the two of you, by the pond, laughing.'),
    { cg: 'kimono' }, H('You designed the invitations, the lanterns AND my hairpin. Did you leave anything for the florist?', 'heart', 'heart'),
    N('Every guest gets a print developed in her grandfather\'s darkroom. On the back: "One year. One heart."'),
    ...WEDDING_CLOSE('THE END — Developing Together.')] },
  con: { title: 'The Bravest Junior', stat: 'Confidence', lines: [...FIVE_YEARS,
    N('The junior who froze in front of the class now stands in front of hundreds. You started your own company; she shoots all its campaigns.'),
    N('At her graduation show you asked her, in front of everyone, with no notes and steady hands.'),
    { cg: 'kimono' }, H('You used to apologise to doors. Now look at you, proposing in public. I created a monster. A cute one.', 'heart', 'heart'),
    N('At the shrine you give the speech yourself. Her father nods once, firmly. From him, that is a standing ovation.'),
    ...WEDDING_CLOSE('THE END — The Bravest Junior.')] },
};
/** What became of Zo, added near the end of each ending (before the title line). */
export function zoCoda(run, id) {
  const z = run.zo; if (!z || !z.met || id === 'zo_route' || id === 'mutual') return [];
  const f = run.flags; const friend = z.pz >= 25, hostile = z.pz <= -20;
  if (['marriage', 'engaged', 'dating'].includes(id)) {
    if (friend) return [N('Zo was the first to congratulate you. He stood a little apart, then shook your hand like he meant it.'), Z('...Look after her. Or I\'ll find out. I always find out.', 'smile')];
    if (hostile) return [N('Zo sent a short message: "Congratulations." Nothing else. You hope, one day, there will be more.')];
    if (f.zo_rejected) return [N('Zo left for Tokyo a week early. On his desk he left one print for Hinode: her, laughing, slightly out of focus. "For the album," the note said.')];
    return [N('Somewhere in Tokyo, a quiet boy with an unruly curl opens a letter with a photo inside, and smiles.')];
  }
  if (id === 'missed') return z.hz >= 55 ? [N('You hear Zo saw her off. That he carried her suitcase all the way to the platform, and never said a word about how he felt.')] : [];
  if (id === 'good_friends' || id === 'first_love') return friend ? [N('Later, Zo sits beside you on the riverbank. Neither of you says much. You don\'t need to.'), Z('...Same time next year? I\'ll bring onigiri.', 'content')] : [];
  return [];
}
function withCoda(lines, coda) {
  if (!coda.length) return lines;
  let i = lines.length - 1; while (i > 0 && !(lines[i].n && /ENDING|THE END/.test(lines[i].n))) i--;
  if (i <= 0) return [...lines, ...coda];
  return [...lines.slice(0, i), { show: null }, ...coda, ...lines.slice(i)];
}
/** The ending to play: Marriage is split into five stat-based epilogues; Zo adds his epilogue line. */
export function endingFor(run, id) {
  const base = ENDINGS[id];
  if (id !== 'marriage') return { ...base, id, lines: withCoda(base.lines, zoCoda(run, id)) };
  const v = run.endingVariant || topStat(run); const mv = MARRIAGE_VARIANTS[v];
  const opening = base.lines.slice(0, base.lines.findIndex((l) => l.n === '— Five years later —') - 2);
  return { ...base, id, variant: v, title: mv.title, subtitle: `Marriage Ending · ${mv.stat}`, lines: withCoda([...opening, ...mv.lines], zoCoda(run, id)) };
}

export const ENDINGS = {
  zo_route: {
    title: 'Someone Else\'s Sunrise', subtitle: 'Rival Ending · Zo', bg: 'station', face: 'calm', sprite: 'stand_smile', music: 'bittersweet',
    lines: [
      { bg: 'station' },
      N('March 31st. Asahigaoka Station. Two suitcases on the platform, not one.'),
      N('Zo got into a university in Tokyo too. Twenty minutes from hers by train. He says that\'s a coincidence. Nobody believes him.'),
      { show: 'stand_smile' },
      H('{JR}! You came!', 'smile'),
      H('I wanted to say thank you. For this whole year. For being my junior. For being honest with me, even when it was hard.', 'calm'),
      Z('...Thank you. For not making it ugly. I know it would have been easy to.', 'gentle'),
      H('Take care of the club, okay? And send me photos of the cherry trees. Every year. That\'s an order.', 'grin'),
      N('The train pulls in. She waves until she\'s a dot. Zo just lifts one hand, the way he does.'),
      { show: null },
      N('It wasn\'t your sunrise this time. But you were there for it. That counts for something.'),
      N('RIVAL ENDING — SOMEONE ELSE\'S SUNRISE.'),
    ],
  },
  mutual: {
    title: 'Two Paths, One Sunrise', subtitle: 'Mutual Understanding Ending', bg: 'riverside', face: 'neutral', sprite: 'stand_smile', music: 'bittersweet',
    lines: [
      { bg: 'riverside' },
      N('March 31st. The riverbank, where the year began. Three people sit on the grass instead of one.'),
      { show: 'stand_smile' },
      H('Look at you two. Sitting next to each other on purpose. A year ago you couldn\'t say ten words to each other!', 'grin'),
      Z('...We still don\'t. We just understand the silence now.', 'content'),
      { if: { flag: 'zo_rejected' }, then: [
        H('I\'m going to Tokyo with no boyfriend and two best friends. Honestly? Best possible outcome.', 'smile'),
      ], else: [
        H('I don\'t know what happens next. With anyone. And for the first time, that\'s okay.', 'calm'),
      ] },
      H('Promise me you\'ll look after each other when I\'m gone. Weekly reports. With photos.', 'wink'),
      Z('...Fine. But he\'s writing them.', 'smile'),
      N('Click. Three faces squinting into the sun. The best photo of the year, and nobody planned it.'),
      { show: null },
      N('MUTUAL UNDERSTANDING ENDING.'),
    ],
  },
  marriage: {
    title: 'One Year, One Heart', subtitle: 'Marriage Ending', bg: 'shrine_dawn', face: 'love', sprite: 'cheer', cg: 'kiss', music: 'wedding',
    lines: [
      { bg: 'station' },
      N('March 31st. Platform 2. Her suitcase is covered in stickers. She\'s wearing the promise ring.'),
      { show: 'stand_front' },
      H('Three hours, {jr}. Every weekend. You promised.', 'love'),
      H('And when I come back for good... you\'d better be waiting at this exact spot.', 'love', 'heart'),
      N('The train pulls away. You don\'t stop waving until it\'s gone.'),
      { show: null },
      { bg: 'shrine_dawn' },
      N('— Five years later —'),
      N('Hikari Shrine, at dawn on the first day of spring. Cherry petals drift over the stone steps.'),
      N('The Kurosaki-do sign has a new addition underneath it, in elegant brush strokes: "Hinode Photo Studio — upstairs".'),
      { cg: 'kimono' },
      H('Hey, {jr}. You\'re staring again.', 'heart', 'heart'),
      N('She\'s wearing a pale floral kimono, a flower pinned where her ribbon used to be. Both her eyes are shining.'),
      H('...Five years ago, a startled junior fell into that pond over there. Look at you now.', 'love'),
      H('I love you. Every version of you. In every version of that year.', 'love', 'heart'),
      N('Somewhere in the crowd, her father is crying into a handkerchief. Captain the cat is wearing a tiny bow tie.'),
      { cg: 'kiss' },
      N('The shutter clicks. The second before you both smile.'),
      { cg: null },
      { show: null },
      N('THE END — One Year, One Heart.'),
    ],
  },
  engaged: {
    title: 'A Promise Kept', subtitle: 'Engaged Ending', bg: 'station', face: 'love', sprite: 'stand_smile', music: 'romance',
    lines: [
      { bg: 'station' },
      N('March 31st. Platform 2. The ring on her finger catches the evening light.'),
      { show: 'stand_front' },
      H('I\'m going to miss you so much it\'s stupid. I\'m already crying and the train isn\'t even here.', 'love', 'drops'),
      H('But we promised, right? Someday. For real.', 'love', 'heart'),
      N('She kisses your cheek, fast, before she can lose her nerve, and steps onto the train.'),
      N('Through the window she mouths something. You\'re fairly sure it\'s "wait for me".'),
      { show: null },
      N('You will. The promise ring says so.'),
      N('ENGAGED ENDING — A Promise Kept.'),
    ],
  },
  dating: {
    title: 'Three Hours Apart', subtitle: 'Dating Ending', bg: 'station', face: 'wink_heart', sprite: 'stand_happy', music: 'romance',
    lines: [
      { bg: 'station' },
      N('March 31st. Platform 2.'),
      { show: 'stand_happy' },
      H('Okay! Rules! Phone call every night. Visit once a month minimum. No falling for any new senpai!', 'grin'),
      H('...And don\'t forget me, okay? I\'m serious. A little.', 'blush'),
      N('You promise. She hugs you like she\'s trying to memorise the shape of you.'),
      { show: null },
      N('Long distance will be hard. But you\'ve had a whole year of practice at being brave.'),
      N('DATING ENDING — Three Hours Apart.'),
    ],
  },
  first_love: {
    title: 'First Love', subtitle: 'First Love Ending', bg: 'riverside', face: 'blush', sprite: 'shy', cg: 'hands_clasped', music: 'bittersweet',
    lines: [
      { bg: 'riverside' },
      N('March 31st. The riverside, under the first cherry blossoms of a new spring.'),
      { show: 'shy' },
      H('Hey, {jr}... I\'m leaving tomorrow.', 'sad'),
      H('There was something I wanted to say this year. I never found the right moment. I guess you didn\'t either, huh?', 'blush'),
      H('...Maybe next time we meet, one of us will be brave enough.', 'blush', 'drops'),
      N('She takes one last photo of you — the second before you smile — and waves goodbye.'),
      { show: null },
      N('Some loves bloom in a season. Some take years. Yours, at least, has begun.'),
      N('FIRST LOVE ENDING.'),
    ],
  },
  good_friends: {
    title: 'Good Friends', subtitle: 'Friendship Ending', bg: 'riverside', face: 'neutral', sprite: 'stand_smile', music: 'bittersweet',
    lines: [
      { bg: 'riverside' },
      N('March 31st. You bump into Hinode by the river, exactly where the year began.'),
      { show: 'stand_smile' },
      H('{JR}! Perfect. I wanted one last photo of my favourite junior before I leave.', 'wink_heart'),
      H('This year was fun. You were fun. Text me sometime, okay? Send me pictures of the cherry trees.', 'neutral'),
      N('Click. She grins, ruffles your hair, and is gone.'),
      { show: null },
      N('A good friend, and a good year. And yet you can\'t help wondering what might have been.'),
      N('GOOD FRIENDS ENDING.'),
    ],
  },
  missed: {
    title: 'Missed Connection', subtitle: 'Missed Connection Ending', bg: 'station_night', face: 'sad', sprite: 'back', music: 'bittersweet',
    lines: [
      { bg: 'station_night' },
      N('March 31st. You hear from a classmate that Hinode Kurosaki left for Tokyo this evening.'),
      N('You walk to the station anyway. The platform is empty. A train\'s tail lights fade into the dark.'),
      { show: 'back' },
      N('You remember a girl with a camera under the cherry blossoms, daring you to keep up.'),
      N('You didn\'t. Not this time.'),
      { show: null },
      N('But somewhere, a year is waiting to begin again.'),
      N('MISSED CONNECTION ENDING.'),
    ],
  },
};
