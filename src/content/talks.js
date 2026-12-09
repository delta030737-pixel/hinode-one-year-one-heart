// Hinode conversation pool. Selected by conditions (stage, mood, location, memories, season...).
// Choice tones are judged against her current mood: the "right" answer changes with how she feels.
const H = (h, f, e) => ({ h, f, e });
const N = (n) => ({ n });
const P = (p) => ({ p });

// Generic reaction snippets reused by many talks
const R = {
  great: [H('Ehehe~ You\'re getting good at this, {jr}.', 'wink_heart', 'heart')],
  good: [H('Heh. Not bad.', 'neutral', 'note')],
  ok: [H('Hmm. Okay then.', 'neutral')],
  bad: [H('...That\'s not really what I wanted to hear.', 'annoyed')],
  awful: [H('Wow. Read the room, {jr}.', 'annoyed', 'anger')],
};

export const TALKS = [
  // ===================== STAGE 1: GETTING TO KNOW HER =====================
  { id: 'following', w: 3, when: { stageMax: 2 }, cd: 20, lines: [
    H('Hehe, are you following me again, {jr}?', 'grin'),
    { choice: [
      { t: 'Maybe I just wanted to see you.', tone: 'flirt', r: {
        great: [H('E-eh?! You can\'t just say that with a straight face!', 'blush', 'swirl'), H('...Fine. You can stay. For a bit.', 'blush')],
        ok: [H('Ooh, smooth. Did you practise that in the mirror?', 'grin')],
        bad: [H('Ehh... that\'s a little forward, isn\'t it?', 'surprised', 'question')] } },
      { t: 'Don\'t flatter yourself.', tone: 'tease', r: {
        great: [H('Ooh! The junior bites back! I like it.', 'grin', 'excite_marks')],
        bad: [H('...Right. Sorry for existing, then.', 'annoyed')] } },
      { t: 'I was actually going to the library.', tone: 'honest', r: {
        good: [H('Studious! Boring, but studious. I respect it.', 'neutral')],
        ok: [H('Ah. Of course. Silly me.', 'neutral')] } },
    ] },
  ] },
  { id: 'nickname', w: 2, once: true, when: { stageMax: 2 }, lines: [
    H('You know what I like about you, {jr}?', 'neutral'),
    H('Your face does this thing when I tease you. Like a startled hamster.', 'grin'),
    { choice: [
      { t: '"At least I\'m a cute hamster."', tone: 'joke', r: { great: [H('Pfft— ahaha! Okay, okay, you win this round.', 'wink_heart', 'note')], bad: [H('Mm. Debatable.', 'annoyed')] } },
      { t: '"Maybe stop teasing me, then."', tone: 'honest', r: { good: [H('Never! It\'s my senpai privilege.', 'grin')], bad: [H('Ehh, so serious. Fine...', 'annoyed')] } },
      { t: 'Make a hamster face on purpose.', tone: 'tease', r: { great: [H('STOP— ahaha! That\'s cheating!', 'wink_heart', 'excite_marks')], bad: [H('...I\'m not in the mood, sorry.', 'sleepy')] } },
    ] },
    { fx: { mem: { id: 'hamster', cat: 'talk', title: 'The hamster face', text: 'She says your face looks like a startled hamster when she teases you.', weight: 2 } } },
  ] },
  { id: 'fav_subject', w: 2, once: true, lines: [
    H('Pop quiz, {jr}! What\'s my best subject?', 'grin'),
    { choice: [
      { t: 'Art, obviously.', tone: 'honest', r: { good: [H('Close! Art is fine, but I\'m actually good at chemistry. Darkroom science!', 'neutral')] } },
      { t: 'Teasing juniors.', tone: 'tease', r: { great: [H('Correct! A+! Gold star!', 'wink_heart', 'note')], bad: [H('Hey. I\'m more than that, you know.', 'annoyed')] } },
      { t: 'I should study you more.', tone: 'flirt', r: { great: [H('S-study me?! What does that even mean?!', 'blush', 'swirl')], ok: [H('Weird way to put it, {jr}.', 'surprised')], bad: [H('...Creepy. A little creepy.', 'annoyed')] } },
    ] },
    H('It\'s chemistry, by the way. Developer, stop bath, fixer. It\'s basically magic.', 'neutral'),
    { fx: { flag: 'knows_chem' } },
  ] },
  { id: 'eyepatch_hair', w: 2, once: true, when: { metMin: 3 }, lines: [
    N('You catch yourself staring at the long fringe that hides half her face.'),
    H('Ah-ah. I saw that. You want to know what\'s under here, don\'t you?', 'grin'),
    { choice: [
      { t: 'A secret third eye?', tone: 'joke', r: { great: [H('Ahaha! Yes! It sees all your lies!', 'wink_heart')], ok: [H('Pfft. Maybe.', 'neutral')] } },
      { t: 'You don\'t have to tell me.', tone: 'sincere', r: { great: [H('...Hm. That\'s a nice answer, actually.', 'blush')], good: [H('Good. Because I wasn\'t going to.', 'grin')] } },
      { t: 'Show me!', tone: 'tease', r: { great: [H('Nope! Earn it first, {jr}~', 'grin', 'excite_marks')], bad: [H('...No.', 'annoyed')] } },
    ] },
    H('It\'s my mystery. Every senpai needs one.', 'neutral'),
    { fx: { mem: { id: 'hair_secret', cat: 'talk', title: 'Her mystery', text: 'She keeps one eye hidden behind her hair. "Every senpai needs a mystery."', weight: 2 } } },
  ] },
  { id: 'weekend_plans', w: 2, cd: 14, lines: [
    H('So, {jr}. What does someone like you even do on weekends?', 'curious'),
    { choice: [
      { t: 'Study, mostly.', tone: 'honest', when: { stat: { int: 20 } }, r: { good: [H('Wow. A real student. I should take notes.', 'surprised')] } },
      { t: 'Wonder what you\'re doing.', tone: 'flirt', r: { great: [H('...Huh?! Th-that\'s—! Don\'t say stuff like that so casually!', 'blush', 'swirl')], ok: [H('Ehh? Pfft. Smooth talker.', 'grin')], bad: [H('...Okay, that\'s a bit much.', 'annoyed')] } },
      { t: 'Sleep until noon. Glorious.', tone: 'joke', r: { great: [H('Ahaha! A person of culture!', 'wink_heart')], ok: [H('Lazy junior.', 'neutral')] } },
    ] },
    H('Me? Saturday mornings I\'m stuck at the family shop. Come buy something sometime!', 'neutral'),
    { fx: { flag: 'knows_saturday' } },
  ] },
  { id: 'clumsy', w: 2, cd: 25, lines: [
    N('Hinode trips over a loose shoelace and grabs your sleeve to steady herself.'),
    H('...You saw nothing.', 'blush'),
    { choice: [
      { t: 'Saw what? I was looking at a bird.', tone: 'support', r: { great: [H('Good junior. Very good junior.', 'wink_heart', 'note')], good: [H('...Thanks.', 'blush')] } },
      { t: 'Graceful as always, senpai.', tone: 'tease', r: { great: [H('Hey! Revenge teasing isn\'t allowed!', 'grin', 'excite_marks')], bad: [H('...Shut up.', 'annoyed', 'anger')] } },
      { t: 'Are you okay?', tone: 'sincere', r: { good: [H('I\'m fine! Totally fine. ...Thanks.', 'blush')] } },
    ] },
  ] },
  { id: 'dare', w: 2, cd: 18, when: { moodNot: ['sad', 'tired'] }, lines: [
    H('Hey {jr}, I dare you to do something embarrassing.', 'grin'),
    H('Like... say "senpai is the coolest" really loud. Right now.', 'grin', 'excite_marks'),
    { choice: [
      { t: '"SENPAI IS THE COOLEST!"', tone: 'joke', need: { con: 20 }, fx: { stat: { con: 1 } }, r: { great: [H('Ahahaha! You actually did it! People are staring!', 'wink_heart', 'excite_marks'), H('...I didn\'t think you would. That was kind of cool.', 'blush')], ok: [H('Pfft. Okay, you have guts.', 'neutral')] } },
      { t: '"Only if you say it about me first."', tone: 'tease', r: { great: [H('Ehh?! That\'s not how dares work!', 'blush', 'swirl')], ok: [H('Nice try.', 'grin')], bad: [H('Boo. Boring.', 'annoyed')] } },
      { t: 'Refuse politely.', tone: 'space', r: { ok: [H('Chicken~', 'grin')], bad: [H('Booo. You\'re no fun today.', 'annoyed')] } },
    ] },
  ] },
  { id: 'future_q', w: 2, once: true, when: { metMin: 4 }, lines: [
    H('Hey. Do you know what you want to be? After school, I mean.', 'neutral'),
    { choice: [
      { t: 'No idea. Is that bad?', tone: 'honest', r: { good: [H('Nah. Most people pretend they know. You\'re just honest.', 'neutral')] } },
      { t: 'Something that makes people happy.', tone: 'sincere', r: { great: [H('...That\'s a really good answer, {jr}.', 'blush')], good: [H('Cheesy! But nice.', 'neutral')] } },
      { t: 'Your personal assistant.', tone: 'joke', r: { great: [H('Hired! Your first task: carry my bag forever.', 'grin')], bad: [H('Mm. Ha. Sure.', 'sleepy')] } },
    ] },
    H('Me...? It\'s complicated. Maybe I\'ll tell you someday.', 'sad'),
    { fx: { flag: 'future_hint' } },
  ] },
  { id: 'compliment', w: 1.5, cd: 12, lines: [
    H('Did you change something? You look... different today.', 'curious'),
    { if: { stat: { cha: 35 } }, then: [
      H('Different in a good way. Don\'t let it go to your head.', 'blush'),
      { choice: [
        { t: 'Thanks. I wanted to look good for you.', tone: 'flirt', r: { great: [H('Wh— I said don\'t let it go to your head!', 'blush', 'swirl')], bad: [H('Ehh... okay.', 'surprised')] } },
        { t: 'Just got a haircut.', tone: 'honest', r: { good: [H('It suits you.', 'neutral')] } },
      ] },
    ], else: [
      H('...Nope. Same old {jr}. Never mind!', 'grin'),
      { fx: { pmood: -2 } },
    ] },
  ] },
  { id: 'lunch_share', w: 2, cd: 10, when: { slot: 1 }, lines: [
    H('Ah! Is that a tamagoyaki? Give it.', 'excited'),
    { choice: [
      { t: 'Hand it over.', tone: 'support', r: { great: [H('Mmm! Sweet, not salty! Your mum has good taste!', 'wink_heart', 'heart')], good: [H('Thanks, {jr}!', 'neutral')] } },
      { t: 'Make her say "please, kind junior."', tone: 'tease', r: { great: [H('...Please, kind junior. Happy now?! Ugh!', 'blush'), H('...Mmm. Worth it.', 'wink_heart')], bad: [H('Forget it.', 'annoyed')] } },
      { t: 'Eat it slowly in front of her.', tone: 'joke', r: { great: [H('Monster! Absolute monster!', 'grin', 'anger')], bad: [H('...Seriously?', 'annoyed', 'anger')] } },
    ] },
  ] },
  { id: 'scary_story', w: 1.5, cd: 30, when: { slot: 2 }, lines: [
    H('Wanna hear a scary story? There\'s a ghost in the photo club darkroom.', 'grin'),
    H('Every night at 6:66 PM, a voice whispers: "your negatives are underexposed..."', 'grin'),
    { choice: [
      { t: '6:66 isn\'t a real time.', tone: 'honest', r: { good: [H('That\'s what makes it scary!', 'wink_heart')], ok: [H('Party pooper.', 'annoyed')] } },
      { t: 'Pretend to be terrified.', tone: 'joke', r: { great: [H('Ahaha! You\'re such a good audience!', 'wink_heart', 'note')] } },
      { t: 'Genuinely shiver.', tone: 'sincere', r: { good: [H('Wait, really? Pfft— you\'re adorable.', 'grin')] } },
    ] },
    { fx: { pref: 'movies' } },
    H('I love that stuff. The cheesier the better. Killer Tanuki 3 is a masterpiece.', 'neutral'),
  ] },

  // ===================== PREFERENCE DISCOVERY =====================
  { id: 'pref_food', w: 3, when: { notPref: 'food', metMin: 2 }, lines: [
    H('Ugh, I\'m starving. I could eat ten strawberry daifuku right now.', 'tired'),
    { choice: [
      { t: 'Ten? Isn\'t your family a sweets shop?', tone: 'honest', r: { good: [H('Exactly! I grew up surrounded by them and I STILL love them. It\'s a curse.', 'grin')] } },
      { t: 'I\'ll remember that.', tone: 'sincere', r: { great: [H('Oh? You\'d better~', 'wink_heart')], good: [H('Good junior.', 'neutral')] } },
      { t: 'Strawberry and mochi? Weird combo.', tone: 'tease', r: { great: [H('How DARE you. It\'s a perfect food.', 'grin', 'anger')], bad: [H('...Fine, I won\'t share then.', 'annoyed')] } },
    ] },
    { fx: { pref: 'food' } },
  ] },
  { id: 'pref_drink', w: 2.5, when: { notPref: 'drink', season: ['spring', 'summer'] }, lines: [
    N('Hinode is struggling with the marble in a ramune bottle.'),
    H('Come on... come ON... there! Ahh, best drink in the world.', 'excited'),
    { choice: [
      { t: 'You look like a kid.', tone: 'tease', r: { great: [H('A kid with excellent taste!', 'grin')], bad: [H('...Thanks a lot.', 'annoyed')] } },
      { t: 'I never get the marble right.', tone: 'honest', r: { good: [H('Here, I\'ll teach you! Palm, push, pop!', 'wink_heart')] } },
    ] },
    { fx: { pref: 'drink' } },
  ] },
  { id: 'pref_flower', w: 2, when: { notPref: 'flower', metMin: 5 }, lines: [
    H('You know cosmos? Those wobbly pink flowers that grow by the river in autumn?', 'neutral'),
    H('They look fragile, but they bounce right back up after a typhoon. I like that.', 'blush'),
    { choice: [
      { t: 'Kind of like you.', tone: 'flirt', r: { great: [H('...You can\'t just say things like that.', 'blush', 'swirl')], ok: [H('Pfft. Cheesy, {jr}.', 'grin')], bad: [H('Ehh, too much.', 'surprised')] } },
      { t: 'I\'ll look for them this autumn.', tone: 'sincere', r: { good: [H('...Okay. Show me when you find some.', 'neutral')] } },
    ] },
    { fx: { pref: 'flower' } },
  ] },
  { id: 'pref_dislike', w: 2, when: { notPref: 'dislike' }, lines: [
    N('A classmate hands Hinode a can of black coffee. Her face crumples.'),
    H('Bleh. Why do people drink this? It tastes like burnt sadness.', 'annoyed', 'anger'),
    { choice: [
      { t: 'It\'s an acquired taste.', tone: 'honest', r: { ok: [H('I refuse to acquire it.', 'annoyed')] } },
      { t: 'Burnt sadness. Accurate.', tone: 'joke', r: { great: [H('Right?! Finally someone gets it.', 'wink_heart')] } },
      { t: 'Swap it for my melon soda.', tone: 'support', r: { great: [H('My hero!', 'wink_heart', 'heart')], good: [H('Thanks, {jr}~', 'neutral')] } },
    ] },
    { fx: { pref: 'dislike' } },
  ] },
  { id: 'pref_stars', w: 2, when: { notPref: 'stars', slot: 2 }, lines: [
    H('See that bright one? That\'s Vega. Well... I think. Maybe it\'s a plane.', 'curious'),
    H('I used to climb onto the shop roof to look at stars. Mum hated it.', 'neutral'),
    { choice: [
      { t: 'Teach me some constellations.', tone: 'sincere', r: { great: [H('Really? Okay! That one\'s Lyra, and over there—', 'excited', 'note')], good: [H('Sure, sometime.', 'neutral')] } },
      { t: 'It\'s definitely a plane.', tone: 'tease', r: { great: [H('Hey! Let me have this!', 'grin')], bad: [H('...Whatever.', 'annoyed')] } },
    ] },
    { fx: { pref: 'stars' } },
  ] },
  { id: 'pref_game', w: 2, when: { notPref: 'game', loc: 'arcade' }, lines: [
    H('Beat Sakura DX. I\'ve got the third-highest score in this whole arcade.', 'grin', 'excite_marks'),
    H('I can\'t walk past a rhythm game. It\'s a sickness.', 'neutral'),
    { fx: { pref: 'game' } },
    { choice: [
      { t: 'Third? Who\'s first?', tone: 'tease', r: { great: [H('Some mystery player called "NEKO". I WILL dethrone them.', 'grin', 'anger')] } },
      { t: 'Teach me sometime?', tone: 'sincere', r: { good: [H('Hmhm, prepare for my harsh training, {jr}!', 'wink_heart')] } },
    ] },
  ] },

  // ===================== HER DREAM ARC (talk-based steps) =====================
  { id: 'arc_camera', w: 5, once: true, when: { metMin: 2, notFlag: 'knows_camera' }, lines: [
    N('Hinode is holding an old, scuffed film camera, winding it with her thumb.'),
    H('Oh, this? It was my grandpa\'s. Asahi Pentax, 1974. Heavier than it looks.', 'neutral'),
    H('Digital is fine, but film... you only get thirty-six shots. So every one matters.', 'blush'),
    { choice: [
      { t: 'Can I see your photos sometime?', tone: 'sincere', r: { great: [H('...Maybe. If you\'re nice to me.', 'blush', 'heart')], good: [H('Sure. When they\'re good enough.', 'neutral')] } },
      { t: 'Thirty-six? That\'s so few!', tone: 'honest', r: { good: [H('That\'s the point! It makes you look harder.', 'excited')] } },
      { t: 'Take one of me!', tone: 'joke', r: { great: [H('Ahaha— okay, hold still... *click*. Wasted a frame on your goofy face.', 'wink_heart')], bad: [H('Not now.', 'sleepy')] } },
    ] },
    { if: { item: 'camera' }, then: [H('Wait, you have one too?! A fellow film nerd! Okay, you just went up in my estimation.', 'excited', 'exclaim'), { fx: { ap: 12 } }] },
    { fx: { flag: 'knows_camera', pref: 'hobby', mem: { id: 'grandpa_camera', cat: 'talk', title: 'Grandpa\'s camera', text: 'She showed you her grandfather\'s 1974 film camera. "Every shot matters."', weight: 3, album: true, face: 'neutral' } } },
  ] },
  { id: 'arc_dream', w: 8, once: true, when: { stage: 2, flag: ['knows_camera', 'knows_shop'], notFlag: 'knows_dream' }, lines: [
    H('Hey, {jr}. Can I tell you something I haven\'t told anyone?', 'sad'),
    H('There\'s a photography course at an art university in Tokyo. The entrance exam is in February.', 'neutral'),
    H('I want to apply. But Mum and Dad think I\'m going to take over the shop. Like Grandpa did. Like everyone did.', 'sad', 'drops'),
    { choice: [
      { t: 'You should go for it. You\'re talented.', tone: 'support', r: {
        great: [H('...You really think so? You\'re not just saying that?', 'blush'), H('Thanks. That... actually means a lot.', 'love', 'heart')],
        ok: [H('Easy for you to say...', 'sad')] } },
      { t: 'What do *you* want, though?', tone: 'sincere', bias: 1, r: {
        great: [H('...I want to take pictures. That\'s all I\'ve ever wanted.', 'sad', 'drops'), H('Nobody ever asked me that before.', 'blush', 'heart')] } },
      { t: 'Maybe the shop is the safer choice.', tone: 'honest', r: {
        ok: [H('Yeah. That\'s what everyone says.', 'sad')],
        bad: [H('...Right. Of course. Forget I said anything.', 'sad', 'drops')] } },
    ] },
    { byQuality: { great: [{ fx: { trust: 6, flag: 'dream_encouraged' } }], good: [{ fx: { trust: 3, flag: 'dream_encouraged' } }], default: [] } },
    { fx: { flag: 'knows_dream', mem: { id: 'her_dream', cat: 'talk', title: 'Her secret dream', text: 'She wants to study photography in Tokyo, but her family expects her to take over Kurosaki-do.', weight: 5, album: true, face: 'sad' } } },
  ] },

  // ===================== MOOD-DRIVEN =====================
  { id: 'mood_tired', w: 4, cd: 6, when: { mood: 'tired' }, lines: [
    H('Hnnngh... sorry, {jr}. I barely slept. Mock exams.', 'doze', 'zz'),
    { choice: [
      { t: 'Want to just sit quietly for a bit?', tone: 'space', r: { great: [N('You sit together without talking. After a while, her head drifts onto your shoulder for a second before she jerks upright.'), H('I— I wasn\'t asleep!', 'blush', 'swirl')], good: [H('...Yeah. That\'d be nice.', 'sleepy')] } },
      { t: 'Here, have my energy drink.', tone: 'support', r: { great: [H('Lifesaver. Seriously. I owe you.', 'wink_heart')], good: [H('Thanks...', 'sleepy')] } },
      { t: 'Wake up, sleepyhead!', tone: 'tease', r: { bad: [H('Not today. Please.', 'annoyed')], awful: [H('{JR}. I will bite you.', 'annoyed', 'anger')] } },
    ] },
  ] },
  { id: 'mood_sad', w: 4, cd: 6, when: { mood: 'sad' }, lines: [
    N('Hinode is quieter than usual. Her smile doesn\'t reach her eye.'),
    H('Ah, {jr}. Sorry, I\'m kind of a dud today.', 'sad'),
    { choice: [
      { t: 'Do you want to talk about it?', tone: 'sincere', r: { great: [H('...Just home stuff. Dad and I don\'t really understand each other.', 'sad', 'drops'), H('But thanks for asking. Really.', 'blush')], good: [H('Not really. But thanks.', 'sad')] } },
      { t: 'I\'ll stay with you anyway.', tone: 'support', r: { great: [H('...Okay. Stay.', 'blush', 'heart')] } },
      { t: 'Cheer up! Want to hear a joke?', tone: 'joke', r: { bad: [H('Maybe later, okay?', 'sad')], awful: [H('I said I\'m not in the mood.', 'annoyed')] } },
    ] },
  ] },
  { id: 'mood_annoyed', w: 4, cd: 6, when: { mood: 'annoyed' }, lines: [
    H('What.', 'annoyed', 'anger'),
    { choice: [
      { t: 'Nothing. I\'ll give you some space.', tone: 'space', r: { great: [H('...Thanks. Sorry. I\'ll be normal tomorrow.', 'sad')], good: [H('Mm.', 'annoyed')] } },
      { t: 'Did I do something wrong?', tone: 'sincere', r: { good: [H('No... not you. Just a bad day.', 'sad')], bad: [H('Not everything is about you, {jr}.', 'annoyed')] } },
      { t: 'Someone\'s grumpy~', tone: 'tease', r: { awful: [H('Go away.', 'annoyed', 'anger')] } },
    ] },
  ] },
  { id: 'mood_excited', w: 3, cd: 8, when: { mood: ['excited', 'happy'] }, lines: [
    H('{JR}! Guess what! I got a perfect exposure on the whole roll! All thirty-six!', 'excited', 'exclaim'),
    { choice: [
      { t: 'That\'s amazing! Show me!', tone: 'support', r: { great: [H('Here! Look at this one — the bridge at dusk!', 'wink_heart', 'note')] } },
      { t: 'Did you sacrifice a goat to the film gods?', tone: 'joke', r: { great: [H('Ahaha! Two goats, actually.', 'grin')] } },
      { t: 'Cool.', tone: 'space', r: { bad: [H('...Cool? That\'s it?', 'annoyed')] } },
    ] },
  ] },
  { id: 'mood_curious', w: 3, cd: 8, when: { mood: 'curious' }, lines: [
    H('Hey, {jr}, random question. If you could live anywhere, where would it be?', 'curious', 'question'),
    { choice: [
      { t: 'Right here. This town\'s not bad.', tone: 'honest', r: { great: [H('Hm... yeah. I think I\'d miss it too.', 'neutral')] } },
      { t: 'Somewhere with you in it.', tone: 'flirt', r: { great: [H('...!! I asked a NORMAL question!', 'blush', 'swirl')], bad: [H('Ehh... okay.', 'surprised')] } },
      { t: 'The moon. No homework.', tone: 'joke', r: { great: [H('Ahaha! Low gravity tag!', 'wink_heart')] } },
    ] },
  ] },
  { id: 'mood_shy', w: 3, cd: 8, when: { mood: ['shy', 'embarrassed'], stage: 2 }, lines: [
    N('Hinode keeps glancing at you, then quickly looking away.'),
    H('...What? Is there something on my face?', 'blush'),
    { choice: [
      { t: 'You\'ve been looking at me too.', tone: 'tease', r: { great: [H('I— have NOT! You\'re imagining things!', 'blush', 'swirl')], bad: [H('...Forget it.', 'annoyed')] } },
      { t: 'No. You look nice today.', tone: 'sincere', r: { great: [H('...Th-thanks.', 'blush', 'heart')] } },
      { t: 'Say nothing and smile.', tone: 'space', r: { good: [N('She hides her face behind her camera.')] } },
    ] },
  ] },
  { id: 'mood_jealous', w: 6, cd: 5, when: { mood: 'jealous', stage: 2 }, lines: [
    H('So. You and Mina from class 2-B seemed to have a lot to talk about.', 'sulk', 'cloud'),
    { choice: [
      { t: 'Are you jealous, senpai?', tone: 'tease', r: { bad: [H('N-no! Why would I be?! Idiot!', 'annoyed', 'anger')], ok: [H('...Maybe a tiny bit. Shut up.', 'blush')] } },
      { t: 'She was asking about homework. I\'d rather talk to you.', tone: 'sincere', r: { great: [H('...Oh. Okay. Good. I mean— whatever!', 'blush', 'heart')] } },
      { t: 'Tell her the honest details.', tone: 'honest', r: { great: [H('Hmph. ...Fine. I believe you.', 'blush')] } },
    ] },
    { fx: { jealousy: -3 } },
  ] },
  { id: 'mood_romantic', w: 3, cd: 6, when: { mood: 'romantic', stage: 3 }, lines: [
    N('Hinode slips her hand into yours, as if it\'s nothing.'),
    H('Don\'t say anything. Just... let me.', 'love', 'heart'),
    { choice: [
      { t: 'Squeeze her hand back.', tone: 'sincere', r: { great: [H('...Ehehe.', 'love', 'heart')] } },
      { t: '"Your hands are cold."', tone: 'tease', r: { good: [H('Then warm them up, dummy.', 'blush')] } },
      { t: 'Kiss her knuckles.', tone: 'flirt', need: { con: 35 }, r: { great: [H('...!!! You— where did you learn that?!', 'blush', 'swirl')], bad: [H('T-too much! In public!', 'blush', 'anger')] } },
    ] },
  ] },

  // ===================== LOCATION FLAVOUR =====================
  { id: 'loc_arcade_challenge', w: 4, cd: 6, when: { loc: 'arcade' }, lines: [
    H('Oh-ho. A challenger approaches. Beat Sakura DX, one song. Loser buys crepes.', 'grin', 'excite_marks'),
    { minigame: 'rhythm', opts: { vs: true } },
    { if: { fn: (run) => run.lastMinigame?.win }, then: [
      H('WHAT. No way. Again! I demand a rematch!', 'surprised', 'exclaim'),
      H('...Fine. Crepes are on me. You\'re pretty cool, you know that?', 'blush'),
      { fx: { ap: 10, stat: { con: 2 }, mem: { id: 'beat_her_rhythm', cat: 'moment', title: 'Rhythm victory', text: 'You beat Hinode at Beat Sakura DX. She bought you crepes and demanded a rematch.', weight: 2 } } },
    ], else: [
      H('Ehehe~ Victory! Strawberry crepe, please, {jr}!', 'wink_heart', 'note'),
      { fx: { money: -500, ap: 6 } },
    ] },
  ] },
  { id: 'loc_cafe', w: 3, cd: 10, when: { loc: 'cafe' }, lines: [
    H('The Hoshizora parfait is huge. Wanna split one? You get the cornflakes at the bottom.', 'grin'),
    { choice: [
      { t: 'Deal. I love the cornflakes.', tone: 'support', fx: { money: -400 }, r: { great: [H('Weirdo. Perfect parfait partners.', 'wink_heart', 'heart')] } },
      { t: 'I want the strawberry on top.', tone: 'tease', fx: { money: -400 }, r: { great: [H('Over my dead body! ...Okay, half.', 'grin')], bad: [H('Then buy your own.', 'annoyed')] } },
      { t: 'Feed her a spoonful.', tone: 'flirt', fx: { money: -400 }, need: { con: 30 }, r: { great: [H('...!! A-aah... *munch*. Wh-why did I just let you do that?!', 'blush', 'swirl')], bad: [H('I have hands, {jr}.', 'annoyed')] } },
    ] },
  ] },
  { id: 'loc_library', w: 3, cd: 10, when: { loc: 'library' }, lines: [
    N('Hinode slides into the seat next to you and pokes your textbook.'),
    H('(whisper) Psst. Help me with this chemistry question and I\'ll owe you one.', 'grin'),
    { if: { stat: { int: 30 } }, then: [
      N('You walk her through the equilibrium problem step by step.'),
      H('(whisper) Oh! That actually makes sense! You\'re smarter than you look, {jr}!', 'surprised', 'exclaim'),
      { fx: { ap: 10, trust: 2 } },
    ], else: [
      N('You stare at the problem. The problem stares back.'),
      H('(whisper) ...We\'re both doomed, huh. Ehehe.', 'neutral'),
      { fx: { ap: 3 } },
    ] },
  ] },
  { id: 'loc_rooftop', w: 3, cd: 10, when: { loc: 'rooftop' }, lines: [
    N('Wind tugs at Hinode\'s ribbon. She holds it down, looking out over the town.'),
    H('You can see the whole town from here. My house, the river, the station...', 'neutral'),
    H('Sometimes it feels small. Sometimes it feels like everything.', 'sad'),
    { choice: [
      { t: 'It feels bigger with you in it.', tone: 'flirt', r: { great: [H('...Pfft. Did you rehearse that?', 'blush')], bad: [H('Ehh?', 'surprised')] } },
      { t: 'Do you want to leave someday?', tone: 'sincere', r: { great: [H('...Maybe. I don\'t know yet.', 'sad'), { fx: { flag: 'future_hint' } }] } },
      { t: 'Stand quietly beside her.', tone: 'space', r: { good: [N('The wind fills the silence. It isn\'t uncomfortable.')] } },
    ] },
  ] },
  { id: 'loc_clubroom', w: 3, cd: 8, when: { loc: 'clubroom' }, lines: [
    N('The red safelight hums. Hinode rocks a developing tray gently.'),
    H('Watch. The picture shows up like magic... there.', 'neutral'),
    { if: { stat: { cre: 30 } }, then: [
      { choice: [
        { t: 'The composition is gorgeous. That diagonal...', tone: 'sincere', r: { great: [H('You noticed! Nobody notices that!', 'excited', 'exclaim')] } },
        { t: 'It\'s a little underexposed.', tone: 'honest', r: { great: [H('...You\'re right. Huh. You have an eye for this, {jr}.', 'surprised')], bad: [H('Wow. Thanks, critic.', 'annoyed')] } },
      ] },
    ], else: [
      { choice: [
        { t: 'Whoa, that\'s so cool.', tone: 'support', r: { good: [H('Right?! Darkroom magic!', 'wink_heart')] } },
        { t: 'Is it supposed to be that blurry?', tone: 'tease', r: { bad: [H('It\'s ARTISTIC.', 'annoyed', 'anger')], good: [H('Ugh, okay, my hands shook.', 'grin')] } },
      ] },
    ] },
    { fx: { stat: { cre: 1 } } },
  ] },
  { id: 'loc_wagashi', w: 3, cd: 10, when: { loc: 'wagashi' }, lines: [
    H('Irasshaimase~! Oh, it\'s just you. Want a sample? It\'s Mum\'s seasonal one.', 'neutral'),
    { if: { season: 'spring' }, then: [N('A pale pink sakura mochi, wrapped in a salted cherry leaf.')], else: [{ if: { season: 'summer' }, then: [N('A clear, wobbly kingyoku jelly with a tiny goldfish shape inside.')], else: [{ if: { season: 'autumn' }, then: [N('A chestnut kuri-kinton, golden and crumbly.')], else: [N('A white yukihira sweet, soft as fresh snow.')] }] }] },
    { choice: [
      { t: 'It\'s incredible. Your family is talented.', tone: 'sincere', r: { great: [H('...Yeah. They are. That\'s kind of the problem.', 'sad'), { fx: { flag: 'future_hint' } }], good: [H('I\'ll tell Mum you said so!', 'wink_heart')] } },
      { t: 'Did you make it?', tone: 'honest', r: { good: [H('Ha! If I made it, it would look like a crime scene.', 'grin')] } },
    ] },
    { fx: { flag: 'knows_shop' } },
  ] },
  { id: 'loc_park_cats', w: 3, cd: 12, when: { loc: 'park' }, lines: [
    N('A grey stray rubs against Hinode\'s legs. She crouches, delighted.'),
    H('This is Daifuku. I named her. Don\'t tell her I also call her "Fat Lord".', 'wink_heart'),
    { choice: [
      { t: 'Crouch down and offer your hand.', tone: 'sincere', r: { great: [N('The cat sniffs you, then headbutts your fingers.'), H('She likes you! She never likes anyone!', 'excited', 'exclaim')] } },
      { t: '"Greetings, Fat Lord."', tone: 'joke', r: { great: [H('Ahaha! She heard that. You\'re dead now.', 'grin')] } },
    ] },
  ] },
  { id: 'loc_riverside', w: 3, cd: 10, when: { loc: 'riverside' }, lines: [
    N('A train rattles across the iron bridge. Hinode lifts her camera, waits... click.'),
    H('Got it. The sun was right between the carriages.', 'neutral'),
    { choice: [
      { t: 'Can I watch you shoot some more?', tone: 'sincere', r: { great: [H('Sure. Just don\'t breathe loudly.', 'grin')] } },
      { t: 'Race you to the bridge!', tone: 'joke', when: { stat: { fit: 25 } }, r: { great: [N('You run. She cheats. You both collapse laughing in the grass.'), { fx: { mem: { id: 'river_race', cat: 'place', title: 'Race on the embankment', text: 'You raced Hinode to the iron bridge. She cheated. You both collapsed laughing.', weight: 2 } } }], bad: [H('I\'m not dressed for running...', 'tired')] } },
      { t: 'Ask her to take your picture.', tone: 'tease', r: { great: [H('Fine, but make a cool face. ...Not THAT face.', 'grin')] } },
    ] },
  ] },
  { id: 'loc_shrine', w: 3, cd: 12, when: { loc: 'shrine' }, lines: [
    N('Hinode claps twice and bows, eyes closed, for a long time.'),
    H('...What? It\'s rude to stare at someone praying.', 'blush'),
    { choice: [
      { t: 'What did you wish for?', tone: 'honest', r: { good: [H('If I tell you, it won\'t come true!', 'grin')] } },
      { t: 'I wished for your wish to come true.', tone: 'sincere', r: { great: [H('...Dummy. That\'s a waste of a wish.', 'blush', 'heart')] } },
      { t: 'Bet you wished for a high score.', tone: 'tease', r: { great: [H('...Maybe one of them was.', 'grin')], bad: [H('Hmph.', 'annoyed')] } },
    ] },
  ] },
  { id: 'loc_bookstore', w: 3, cd: 12, when: { loc: 'bookstore' }, lines: [
    H('Look at this photo book! Hiroshi Sugimoto... seascapes. Just the horizon. Every time.', 'curious'),
    H('People think it\'s boring. I think it\'s the bravest thing ever. Doing one thing, perfectly.', 'blush'),
    { choice: [
      { t: 'What would your one thing be?', tone: 'sincere', r: { great: [H('...People. Candid people. The second before they smile.', 'blush')] } },
      { t: 'Looks like the same photo twelve times.', tone: 'tease', r: { great: [H('Philistine! ...I love it.', 'grin')], bad: [H('...Never mind.', 'annoyed')] } },
    ] },
  ] },
  { id: 'loc_konbini', w: 2, cd: 12, when: { loc: 'konbini' }, lines: [
    H('Ah! Hey, {jr}. Midnight snack run? Don\'t judge my basket.', 'grin'),
    N('Her basket: three puddings, a ramune, and a single sad onigiri.'),
    { choice: [
      { t: 'Balanced diet, I see.', tone: 'tease', r: { great: [H('The onigiri is the balance!', 'grin')] } },
      { t: 'Buy her a pudding.', tone: 'support', fx: { money: -200 }, r: { great: [H('Ohh, a sponsor! Thank you, kind junior!', 'wink_heart', 'heart')] } },
    ] },
  ] },
  { id: 'loc_shotengai', w: 2, cd: 12, when: { loc: 'shotengai' }, lines: [
    H('I\'m running errands for the shop. Carry this? It\'s only... twelve kilos of red beans.', 'grin'),
    { choice: [
      { t: 'Hoist it heroically.', tone: 'support', when: { stat: { fit: 25 } }, r: { great: [H('Ooh! Look at those arms, {jr}!', 'wink_heart', 'excite_marks')] } },
      { t: 'Struggle valiantly.', tone: 'joke', r: { great: [H('Ahaha! You\'re shaking! Give me half!', 'grin')] } },
      { t: 'Why do you need so many beans?', tone: 'honest', r: { good: [H('Anko doesn\'t make itself! Well... Dad makes it.', 'neutral'), { fx: { flag: 'knows_shop' } }] } },
    ] },
  ] },

  // ===================== NEW SCHOOL LOCATIONS =====================
  { id: 'loc_entrance', w: 3, cd: 10, when: { loc: 'entrance' }, lines: [
    { byStage: {
      1: [N('Hinode is leaning against your shoe locker, swinging her bag.'), H('Morning, {jr}! I was NOT waiting. I just like this locker. It has good energy.', 'grin')],
      2: [N('Hinode is at the lockers, pretending to look for something in hers. Hers is three rows away.'), H('Oh! {jr}. What a coincidence. Walk to class with me? ...Only as far as the stairs.', 'shy')],
      3: [N('Hinode jogs over the moment you change your shoes.'), H('Finally! Walk me to class. Boyfriend duty.', 'heart', 'heart')],
    } },
    { choice: [
      { t: 'Walk her to the stairs.', tone: 'support', r: { great: [N('Your classmates whisper as you pass. Hinode walks a little closer to you on purpose.')], default: [H('Ehehe. Thanks for the escort.', 'smile')] } },
      { t: '"Your locker is over there, senpai."', tone: 'tease', r: { great: [H('I KNOW where my locker is! ...Shut up.', 'flustered', 'swirl')], bad: [H('...Fine. See you.', 'sulk')] } },
      { t: 'Ask how she slept.', tone: 'sincere', r: { great: [H('...Badly. Thinking about stuff. But I\'m better now.', 'calm')], default: [H('Like a log! Mostly.', 'smile')] } },
    ] },
  ] },
  { id: 'loc_cafeteria', w: 3, cd: 10, when: { loc: 'cafeteria' }, lines: [
    H('{JR}! Over here! I saved you a seat. And by "saved" I mean I put my bag on it and glared at people.', 'grin'),
    N('She has a tray piled with curry, two yakisoba breads and a pudding.'),
    { choice: [
      { t: 'That\'s a lot of food, senpai.', tone: 'tease', r: { great: [H('Growing girl! Also mock exams burn calories. Science.', 'smile')], bad: [H('...Are you calling me a glutton?', 'angry', 'anger')] } },
      { t: 'Trade your pudding for her tamagoyaki.', tone: 'joke', r: { great: [H('A fair trade! You drive a hard bargain, {jr}.', 'wink')] } },
      { t: 'Just enjoy lunch together.', tone: 'sincere', r: { great: [N('You talk about nothing in particular until the bell rings. It\'s the best part of the day.')], default: [H('Mm. This is nice.', 'calm')] } },
    ] },
  ] },
  { id: 'loc_music', w: 3, cd: 12, when: { loc: 'music' }, lines: [
    N('Someone is playing "Twinkle Twinkle Little Star" on the grand piano. Badly. With great confidence.'),
    H('Don\'t laugh! I\'m practising for... reasons. Can you play?', 'flustered'),
    { if: { stat: { cre: 30 } }, then: [
      N('You sit beside her and play the melody properly, slowly, so she can follow.'),
      H('...Oh. Oh, that\'s pretty. Again? Teach me the left hand.', 'heart', 'note'),
      { fx: { ap: 10, mem: { id: 'piano_duet', cat: 'moment', title: 'Piano duet', text: 'You taught her the left hand of "Twinkle Twinkle". Shoulder to shoulder on the piano bench.', weight: 3 } } },
    ], else: [
      N('You join in. It somehow sounds worse. You both collapse laughing.'),
      H('We should start a band. We\'d be terrible. I love it.', 'wink'),
      { fx: { ap: 5 } },
    ] },
  ] },
  { id: 'loc_gym', w: 3, cd: 12, when: { loc: 'gym' }, lines: [
    H('I\'m on photo duty for the basketball club. Action shots are so hard!', 'open'),
    { choice: [
      { t: 'Offer to pose doing a dramatic slam dunk.', tone: 'joke', when: { stat: { fit: 25 } }, r: { great: [N('You jump. You miss the rim by a mile. She gets the shot anyway.'), H('PERFECT. It\'s called "Ambition". I\'m framing it.', 'wink', 'excite_marks')] } },
      { t: 'Ask her to show you her technique.', tone: 'sincere', r: { great: [H('Okay! Fast shutter, track the subject, and pray. Mostly pray.', 'smile')] } },
      { t: 'Hold her camera bag like an assistant.', tone: 'support', r: { great: [H('An assistant! I\'ve always wanted one. Fetch me a lens, minion~', 'grin')] } },
    ] },
  ] },
  { id: 'loc_infirmary', w: 6, cd: 8, when: { loc: 'infirmary' }, lines: [
    N('Behind the white curtain, Hinode is lying on a bed with a cold towel on her forehead.'),
    H('...Oh. {jr}. Don\'t look, I\'m a mess. Just a headache. Too many late nights.', 'calm', 'drops'),
    { choice: [
      { t: 'Sit with her quietly.', tone: 'space', r: { great: [N('You sit by the bed. After a while her breathing slows, and she falls asleep holding your sleeve.')], default: [H('...Thanks.', 'calm')] } },
      { t: 'Bring her water and a melon pan.', tone: 'support', r: { great: [H('...You\'re too nice to me. I\'m keeping you.', 'heart', 'heart')] } },
      { t: '"Faking it to skip class?"', tone: 'tease', r: { bad: [H('Not today, {jr}. Really.', 'gloom')], awful: [H('...Please just go.', 'angry')] } },
    ] },
    { fx: { call: (run) => { run.hin.fatigue = Math.max(0, run.hin.fatigue - 15); } } },
  ] },
  // ===================== SEASON & WEATHER =====================
  { id: 'season_rain', w: 3, cd: 10, when: { weather: ['rain', 'storm'] }, lines: [
    H('Rain again... I like the sound, but my hair hates it.', 'tired'),
    { choice: [
      { t: 'Your hair looks fine.', tone: 'sincere', r: { good: [H('Liar. ...Thanks though.', 'blush')] } },
      { t: 'You look like a wet cat.', tone: 'tease', r: { great: [H('A CUTE wet cat, I hope!', 'grin')], bad: [H('...Wow.', 'annoyed')] } },
      { t: 'Rain is good for photos, right?', tone: 'honest', r: { great: [H('Yes! Reflections in puddles! You\'re learning!', 'excited')] } },
    ] },
  ] },
  { id: 'season_snow', w: 4, cd: 10, when: { weather: 'snow' }, lines: [
    H('SNOW! {jr}, it\'s snowing!', 'excited', 'exclaim'),
    N('A snowball hits you square in the chest.'),
    { choice: [
      { t: 'Retaliate immediately.', tone: 'joke', r: { great: [N('A full-scale war breaks out. You both lose. You both win.'), { fx: { mem: { id: 'snowball', cat: 'season', title: 'Snowball war', text: 'Hinode started a snowball fight. There were no survivors.', weight: 2, album: true, face: 'wink_heart' } } }] } },
      { t: 'Clutch your chest dramatically and fall.', tone: 'tease', r: { great: [H('Noooo! I\'ve killed my junior! Ahaha!', 'grin')] } },
      { t: 'Offer her your scarf.', tone: 'sincere', r: { great: [H('...It\'s warm. And it smells like you. — I mean! Thanks!', 'blush', 'swirl')] } },
    ] },
  ] },
  { id: 'season_sakura', w: 3, cd: 20, when: { season: 'spring', month: [3, 4] }, lines: [
    N('A petal lands in Hinode\'s hair. She hasn\'t noticed.'),
    { choice: [
      { t: 'Gently pick it out.', tone: 'flirt', r: { great: [H('...! W-warn me before you do that!', 'blush', 'swirl')], ok: [H('Oh. Thanks.', 'surprised')] } },
      { t: 'Leave it. It suits her.', tone: 'space', r: { good: [N('You let it stay. It rides there for the rest of the afternoon.')] } },
      { t: 'Tell her.', tone: 'honest', r: { good: [H('Ehh? Where? Get it out!', 'surprised')] } },
    ] },
  ] },
  { id: 'season_summer_heat', w: 3, cd: 15, when: { season: 'summer', weather: 'sunny' }, lines: [
    H('It\'s so hot I\'m melting... I\'m becoming soup...', 'tired'),
    { choice: [
      { t: 'Buy two ramune.', tone: 'support', fx: { money: -300 }, r: { great: [H('Ramune! You remembered! You\'re the best junior in Japan!', 'wink_heart', 'heart')], good: [H('Ahhh... bless you.', 'neutral')] }, when: { pref: 'drink' } },
      { t: 'Fan her with your notebook.', tone: 'support', r: { great: [H('Faster, servant! Ehehe, thanks.', 'grin')] } },
      { t: 'Hinode soup. Sounds tasty.', tone: 'joke', r: { great: [H('Ahaha, gross!', 'grin')], bad: [H('...Ugh.', 'annoyed')] } },
    ] },
  ] },
  { id: 'season_autumn', w: 3, cd: 20, when: { season: 'autumn' }, lines: [
    H('Autumn is the best season for photos. The light goes all golden and soft.', 'neutral'),
    { choice: [
      { t: 'Everything looks good in that light. Especially you.', tone: 'flirt', r: { great: [H('...You\'ve gotten really bold lately, you know?', 'blush')], bad: [H('Pfft, nice try.', 'grin')] } },
      { t: 'Let\'s go take photos together.', tone: 'sincere', r: { great: [H('Really? Okay! I know a spot with ginkgo trees!', 'excited')] } },
    ] },
  ] },

  // ===================== STAGE 2+ : CRUSH =====================
  { id: 's2_umbrella_tease', w: 2, cd: 20, when: { stage: 2, mem: 'shared_umbrella' }, lines: [
    H('Hey. Remember the umbrella thing?', 'blush'),
    H('...Never mind. Forget it. I\'m just... remembering.', 'blush', 'swirl'),
    { choice: [
      { t: '"I think about it a lot."', tone: 'sincere', r: { great: [H('...Me too.', 'love', 'heart')] } },
      { t: '"Your shoulder got soaked."', tone: 'tease', r: { great: [H('Because SOMEONE hogged the umbrella!', 'grin')] } },
    ] },
  ] },
  { id: 's2_hand_almost', w: 3, cd: 15, when: { stage: 2, stageMax: 2 }, lines: [
    N('Walking side by side, your hands brush. Neither of you pulls away. Then she does.'),
    H('Ah— sorry! My hand slipped. Hands, huh? Weird things. Ehehe...', 'blush', 'swirl'),
    { choice: [
      { t: 'Take her hand.', tone: 'flirt', need: { con: 30 }, r: { great: [N('Her fingers stiffen, then relax. She doesn\'t say anything for a whole block.')], bad: [H('W-wait, not yet...!', 'blush')] } },
      { t: 'Pretend it didn\'t happen.', tone: 'space', r: { ok: [H('...Yeah. Ahaha.', 'blush')] } },
      { t: '"Weird things indeed, senpai."', tone: 'tease', r: { great: [H('Don\'t mock me when I\'m flustered!', 'blush', 'anger')] } },
    ] },
  ] },
  { id: 'desk_nap', w: 6, once: true, when: { stage: 2, slot: 2, loc: ['library', 'clubroom'] }, lines: [
    N('After everyone else has gone, you find Hinode slumped over a desk, cheek resting on her folded arms.'),
    { cg: 'desk_nap' },
    H('...Mm? Oh. It\'s you.', 'doze'),
    H('I was just... resting my eyes. Don\'t look at me like that. ...Stay a minute?', 'shy'),
    { choice: [
      { t: 'Sit down next to her and stay.', tone: 'sincere', r: { great: [H('...Ehehe. Good junior.', 'heart', 'heart')], default: [H('...Thanks.', 'shy')] } },
      { t: '"You have a sleeve crease on your face."', tone: 'tease', r: { great: [H('I do NOT— ...I do, don\'t I. Ugh.', 'flustered', 'swirl')], bad: [H('...Let me nap in peace.', 'sulk')] } },
      { t: 'Quietly drape your blazer over her shoulders.', tone: 'support', r: { great: [H('...It\'s warm. Five more minutes, then.', 'heart', 'heart')], default: [H('Mm. Thanks.', 'doze')] } },
    ] },
    { cg: null },
    { fx: { mem: { id: 'desk_nap', cat: 'moment', title: 'After school', text: 'You found her napping on a desk after everyone left. "Stay a minute?"', weight: 4, album: true, face: 'shy', cg: 'desk_nap' } } },
  ] },
  { id: 's2_phone_number', w: 3, once: true, when: { stage: 2, notFlag: 'has_number' }, lines: [
    H('Hey, give me your phone. ...There. Now you have my number.', 'blush'),
    H('Don\'t spam me. ...But you can call. Sometimes. If you want.', 'blush', 'drops'),
    { fx: { flag: 'has_number', mem: { id: 'phone_number', cat: 'first', title: 'Her number', text: 'She typed her number into your phone herself. "Don\'t spam me."', weight: 3 } } },
  ] },
  { id: 's2_noticed_kind', w: 6, once: true, when: { stage: 2, tone: { t: 'sincere', n: 8 } }, lines: [
    H('Hey, {jr}... can I say something weird?', 'blush'),
    H('Whenever things get hard, you always say the right thing. Not the clever thing. The *right* thing.', 'blush'),
    H('I\'ve noticed. That\'s all. ...Okay, that was embarrassing, forget it!', 'blush', 'swirl'),
    { fx: { trust: 6, ap: 10, mem: { id: 'noticed_kindness', cat: 'talk', title: 'She noticed', text: 'She told you she\'s noticed how you always say the right thing, not the clever thing.', weight: 4, album: true, face: 'blush' } } },
  ] },
  { id: 's2_noticed_banter', w: 6, once: true, when: { stage: 2, tone: { t: 'tease', n: 10 } }, lines: [
    H('You know, most people get flustered when I tease them. You tease back.', 'grin'),
    H('It\'s... fun. You\'re fun. Don\'t tell anyone I said that.', 'blush'),
    { fx: { trust: 4, ap: 10, mem: { id: 'noticed_banter', cat: 'talk', title: 'Worthy rival', text: '"Most people get flustered when I tease them. You tease back. You\'re fun."', weight: 3, album: true, face: 'grin' } } },
  ] },

  // ===================== STAGE 3: DATING =====================
  { id: 's3_name', w: 3, once: true, when: { stage: 3 }, lines: [
    H('So... now that we\'re, um, dating...', 'blush'),
    H('Should I stop calling you "{jr}"? Is that weird?', 'blush', 'question'),
    { choice: [
      { t: 'Never stop. I like it.', tone: 'sincere', r: { great: [H('...Okay, {jr}. Ehehe.', 'love', 'heart')] } },
      { t: 'Call me "darling".', tone: 'tease', r: { great: [H('ABSOLUTELY NOT. ...Darling. NO. Forget it!', 'blush', 'swirl')], bad: [H('...Pass.', 'annoyed')] } },
      { t: 'Try my name, just once.', tone: 'flirt', r: { great: [H('...{p}. ...Ugh, my face is hot. {JR} it is!', 'blush', 'swirl')] } },
    ] },
  ] },
  { id: 's3_photo_of_you', w: 3, once: true, when: { stage: 3 }, lines: [
    H('Close your eyes. ...Okay, open.', 'grin'),
    N('She hands you a photo. It\'s you, laughing at something off-camera. You didn\'t know she took it.'),
    H('The second before you smile. Remember? That\'s my favourite thing to photograph.', 'love', 'heart'),
    { fx: { ap: 12, mem: { id: 'photo_of_you', cat: 'moment', title: 'The second before you smile', text: 'She gave you a candid photo of you laughing. "My favourite thing to photograph."', weight: 4, album: true, face: 'love' } } },
  ] },
  { id: 's3_jealous_flip', w: 2, cd: 25, when: { stage: 3 }, lines: [
    H('A boy from 3-C asked me to the movies today.', 'neutral'),
    { choice: [
      { t: '...And?', tone: 'honest', r: { great: [H('And I said I have a boyfriend who looks like a startled hamster. Ehehe~', 'grin')] } },
      { t: 'He has good taste.', tone: 'tease', r: { great: [H('Hmph. Not even a little jealous? ...You\'re no fun. (I said no, obviously.)', 'grin')] } },
      { t: 'I trust you.', tone: 'sincere', r: { great: [H('...Yeah. You can.', 'love', 'heart')] } },
    ] },
  ] },
  { id: 's3_lap_pillow', w: 2, cd: 20, when: { stage: 3, mood: ['tired', 'romantic', 'happy'] }, lines: [
    H('I\'m sleepy. Your lap. Now.', 'sleepy', 'zz'),
    { choice: [
      { t: 'Pat your knee.', tone: 'support', r: { great: [N('She curls up and is asleep in under a minute. You don\'t move for an hour, even when your leg goes numb.'), { fx: { mem: { id: 'lap_pillow', cat: 'moment', title: 'Lap pillow', text: 'She fell asleep on your lap. Your leg went numb. You didn\'t move.', weight: 3, album: true, face: 'sleepy' } } }] } },
      { t: '"That\'ll be ¥500."', tone: 'tease', r: { good: [H('Put it on my tab.', 'grin')] } },
    ] },
  ] },
  { id: 's3_future_fear', w: 3, cd: 30, when: { stage: 3, flag: 'knows_dream' }, lines: [
    H('If I do go to Tokyo... we\'d be three hours apart. Would that be... okay?', 'sad'),
    { choice: [
      { t: 'Three hours is nothing. I\'d visit every weekend.', tone: 'sincere', r: { great: [H('...Every weekend? You\'d go broke!', 'blush'), H('...Thank you.', 'love', 'heart')] } },
      { t: 'We\'ll figure it out together.', tone: 'support', r: { great: [H('Together. Okay. I like that word.', 'love')] } },
      { t: 'Maybe you shouldn\'t go, then.', tone: 'honest', r: { bad: [H('...That\'s not fair, {jr}.', 'sad', 'drops')], awful: [H('Don\'t make me choose between you and that.', 'annoyed')] } },
    ] },
  ] },

  // ===================== STAGE 4: ENGAGED =====================
  { id: 's4_house', w: 3, cd: 20, when: { stage: 4 }, lines: [
    H('When we\'re grown-ups... would you want a house? Or an apartment above a shop?', 'love'),
    { choice: [
      { t: 'Above a photo studio. Yours.', tone: 'sincere', r: { great: [H('...You always know exactly what to say, don\'t you.', 'love', 'heart')] } },
      { t: 'Wherever you are. And a cat.', tone: 'flirt', r: { great: [H('Two cats. Non-negotiable.', 'wink_heart')] } },
      { t: 'A castle. With a moat.', tone: 'joke', r: { great: [H('A moat full of daifuku!', 'grin')] } },
    ] },
  ] },
  { id: 's4_ring', w: 3, cd: 25, when: { stage: 4 }, lines: [
    N('Hinode keeps turning the promise ring on her finger when she thinks you aren\'t looking.'),
    H('...I wasn\'t looking at it. I was checking it was still there. That\'s different.', 'blush'),
    { choice: [
      { t: 'It\'ll always be there.', tone: 'sincere', r: { great: [H('...Promise?', 'love', 'heart')] } },
      { t: 'You were totally admiring it.', tone: 'tease', r: { great: [H('Fine! I was! Happy?!', 'blush', 'swirl')] } },
    ] },
  ] },

  // ===================== MEMORY CALLBACKS =====================
  { id: 'cb_broken_festival', w: 10, once: true, when: { broke: 'festival' }, lines: [
    H('...Hey. About the festival.', 'sad'),
    H('I waited by the takoyaki stand until the fireworks ended. I kept thinking you were just late.', 'sad', 'drops'),
    { choice: [
      { t: 'I\'m so sorry. I have no excuse.', tone: 'sincere', bias: 1, r: { great: [H('...Okay. Thanks for not making one up.', 'sad'), H('You owe me fireworks. Real ones. Someday.', 'neutral')], ok: [H('...Yeah.', 'sad')] } },
      { t: 'Something came up.', tone: 'honest', r: { bad: [H('Something always comes up.', 'annoyed')] } },
      { t: 'Make it up with a joke.', tone: 'joke', r: { awful: [H('Not funny, {jr}.', 'annoyed', 'anger')] } },
    ] },
    { fx: { mem: { id: 'festival_apology', cat: 'argument', title: 'The empty takoyaki stand', text: 'She waited for you at the festival until the fireworks ended.', weight: 4 } } },
  ] },
  { id: 'cb_kept_festival', w: 4, once: true, when: { kept: 'festival', dayMin: 160 }, lines: [
    H('I still have the goldfish from the festival, you know. I named it {jr} Junior.', 'grin'),
    H('It\'s getting fat. Like its namesake.', 'wink_heart'),
    { choice: [
      { t: 'Rude! ...How\'s it doing?', tone: 'joke', r: { great: [H('Thriving. Unlike your dignity.', 'grin')] } },
      { t: 'That night was special.', tone: 'sincere', r: { great: [H('...Yeah. It was.', 'love', 'heart')] } },
    ] },
  ] },
  { id: 'cb_gift_remembered', w: 4, once: true, when: { mem: 'gift_remembered' }, lines: [
    H('That daifuku you gave me... you remembered from that one offhand comment, didn\'t you.', 'blush'),
    H('People don\'t usually remember stuff I say. Thanks for listening.', 'blush', 'heart'),
    { fx: { trust: 4 } },
  ] },
  { id: 'cb_argument', w: 8, once: true, when: { flag: 'argument_bad', notFlag: 'argument_mended' }, lines: [
    H('...About what you said, back when Dad and I fought.', 'gloom'),
    { choice: [
      { t: 'I was wrong. You deserve to chase your dream.', tone: 'sincere', bias: 2, fx: { flag: ['argument_mended', 'supported_dream'], unflag: 'argument_active' }, r: { great: [H('...Thank you. I needed to hear that from you, of all people.', 'sad', 'drops'), H('Okay. We\'re okay.', 'love')] } },
      { t: 'I still think you should be careful.', tone: 'honest', r: { bad: [H('...Right.', 'sad')] } },
    ] },
  ] },
  { id: 'cb_recall_generic', w: 2, cd: 20, when: { fn: (run) => run.memories.some((m) => m.weight >= 3 && run.day - m.day > 20 && ['moment', 'place', 'season', 'first'].includes(m.cat)) }, lines: [
    { call: 'recall' },
  ] },
  { id: 'cb_hamster', w: 2, once: true, when: { mem: 'hamster', dayMin: 90 }, lines: [
    H('...Yep. Still a hamster face. Some things never change, {jr}.', 'grin'),
    H('I kind of hope it doesn\'t.', 'blush'),
  ] },

  // ===================== NG+ DÉJÀ VU =====================
  { id: 'dejavu_1', w: 3, once: true, when: { dejaVu: true, metMin: 3 }, lines: [
    H('Hey, {jr}... this is going to sound strange.', 'curious', 'question'),
    H('Have we done this before? This exact conversation? I keep getting this feeling...', 'surprised'),
    { choice: [
      { t: 'Maybe in another life.', tone: 'sincere', r: { great: [H('...Then I\'m glad I found you again.', 'blush', 'heart')] } },
      { t: 'You\'re just tired.', tone: 'honest', r: { ok: [H('Yeah... probably.', 'sleepy')] } },
    ] },
  ] },
  { id: 'dejavu_2', w: 3, once: true, when: { dejaVu: true, stage: 2 }, lines: [
    H('I had a dream about you. We were at a train station and I was crying, but... happy-crying?', 'blush'),
    H('Weird, right? It felt like a memory.', 'surprised'),
    { fx: { trust: 3 } },
  ] },
];

// Lines Hinode uses when she starts a conversation on her own, by stage
export const OPENERS = {
  1: ['Yo, {jr}! Fancy seeing you here.', 'Oh? If it isn\'t my favourite junior.', 'Hehe, caught you slacking off!', '{JR}! Perfect timing, I was bored.'],
  2: ['Oh! {jr}... h-hi. I wasn\'t waiting for you or anything.', 'There you are. Took you long enough.', 'Ah, {jr}! ...Um. Hey.'],
  3: ['{JR}~! Come here, come here!', 'There\'s my favourite person. Don\'t let it go to your head.', 'Missed me? I missed you. A little. Normal amount.'],
  4: ['Hey, you. I was just thinking about you.', 'Ehehe. Hi, future-whatever-you-are.', 'There you are. My day just got better.'],
  5: ['Hey, you. I was just thinking about you.'],
};
