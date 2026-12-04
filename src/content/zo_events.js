// Zo: rival events, his conversations with the player, and Hinode's talks about him.
// Node shorthand: H = Hinode line, Z = Zo line, N = narration, P = player line.
// Conditions use { zo: {...} } (see zoCheck in zo.js); effects use { zo: {...} } and { zmem: {...} }.
// No choice here is "always right": being honest, giving space, standing up for yourself and being kind to Zo
// each pay off in some situations and cost you in others.
import { dayOf, dateOf } from '../calendar.js';
import { hinodeDecides, zoCanConfess, pulls } from '../zo.js';

const H = (h, f, e) => ({ h, f, e });
const Z = (z, f, e) => ({ z, f, e });
const N = (n) => ({ n });
const P = (p) => ({ p });
const D = (m, d) => dayOf(m, d);
const seen = (id) => (run) => !!run.events[id];
const noBooking = (run) => !(run.flags.ms_due && run.day >= run.flags.ms_due.day);   // a booked relationship scene comes first
const nextSunday = (run) => { let d = run.day + 1; while (dateOf(d).dow !== 0) d++; return d; };

export const ZO_EVENTS = [
  // ============================================================ EARLY STORY
  { id: 'zo_first', phase: 'arrive', prio: 72, when: [{ zo: { met: false, both: true, raw: true } }, { dayMin: D(4, 9) }], lines: [
    N('Hinode is here — and she isn\'t alone.'),
    N('A boy in a white shirt sits beside her, messy black hair falling into his eyes. One stubborn curl sticks straight up, like an antenna.'),
    H('—and then the whole roll came out pink! Pink, Zo! Grandpa\'s camera hates me.', 'grin'),
    Z('...You opened the back before rewinding. Again.', 'neutral'),
    H('Details!', 'tease'),
    N('He notices you. Bright cyan eyes, very still. He doesn\'t smile, exactly — he just looks, like he is filing you away.'),
    H('Oh! {JR}! Perfect timing. This is Zo. Same class as me since first year. He knows everything about cameras and nothing about fun.', 'wink'),
    Z('...Hello. You\'re the one from the pond photo.', 'glance'),
    { choice: [
      { t: '"Nice to meet you, Zo."', tone: 'honest', fx: { zo: { met: true, pz: 4 } }, r: {
        good: [Z('...Mm. Likewise.', 'calm'), H('Ooh, he said "likewise". That\'s practically a hug from Zo.', 'grin')],
        default: [Z('...Mm.', 'neutral')] } },
      { t: '"So, Hinode, is this your boyfriend?"', tone: 'tease', fx: { zo: { met: true, tension: 4, zh: 1 } }, r: {
        great: [H('Pfft— ZO? Ahaha! He\'d have to say more than ten words a day first!', 'grin', 'excite_marks'), Z('...', 'flustered'), N('Zo stares very hard at the floor.')],
        bad: [H('E-eh? Don\'t say weird things in front of people!', 'blush', 'swirl'), Z('...', 'awkward')] } },
      { t: 'Just nod.', fixed: 'ok', noAp: true, fx: { zo: { met: true } }, then: [Z('...', 'neutral'), N('He nods back. It feels like a whole conversation.')] },
    ] },
    Z('I should go. Library committee.', 'neutral'),
    N('He leaves without hurry. Hinode watches him go for a second longer than you\'d expect.'),
    { fx: { zmem: { id: 'met_player', who: 'zo', title: 'The junior from the pond', text: 'Zo met the junior Hinode is always talking about.' } } },
  ] },
  // fallback so nobody needs luck to meet him: he finds you
  { id: 'zo_first_alt', phase: 'slot_start', slot: 1, prio: 60, when: [{ fn: noBooking }, { zo: { met: false } }, { dayMin: D(4, 20) }, { fn: (run) => !run.events.zo_first }], lines: [
    N('At lunch, someone stops beside your desk. Messy black hair, one curl defying gravity, cyan eyes.'),
    Z('...You\'re Hinode\'s junior. The pond.', 'glance'),
    Z('She left this in the club room. She said you\'d see her before I would.', 'neutral'),
    N('He holds out a lens cap. Of course it\'s a lens cap.'),
    Z('I\'m Zo. Third-year. Same class as her.', 'calm'),
    { choice: [
      { t: '"Why not give it to her yourself?"', fixed: 'ok', noAp: true, fx: { zo: { met: true, pz: 1, zh: 1 } }, then: [Z('...She\'d tease me about it.', 'lookaway'), N('He says it like it would be the worst thing in the world, and also not.')] },
      { t: '"Thanks. I\'ll make sure she gets it."', fixed: 'ok', noAp: true, fx: { zo: { met: true, pz: 4 } }, then: [Z('...Thanks.', 'calm')] },
    ] },
    { fx: { event: 'zo_first', zmem: { id: 'met_player', who: 'zo', title: 'The junior from the pond', text: 'Zo returned Hinode\'s lens cap through her junior instead of handing it over himself.' } } },
  ] },

  { id: 'zo_familiar', phase: 'hangout', prio: 52, when: [{ zo: { met: true } }, { fn: (run) => run.day - (run.zo.metDay ?? 99) >= 3 }], lines: [
    H('Hey. You met Zo, right? What did you think?', 'curious'),
    H('He\'s quiet. Like a cat that sits next to you and pretends it isn\'t.', 'smile'),
    H('In first year Grandpa\'s camera jammed and I cried in the club room. Total meltdown. He fixed the shutter with tweezers from his pencil case.', 'calm'),
    H('His family runs Hondana Books. I\'ve basically lived in their camera corner ever since.', 'neutral'),
    { choice: [
      { t: '"You two seem close."', tone: 'honest', r: {
        good: [H('Close? Hmm... he\'s just always there. Like the bookshop cat. You don\'t notice until it\'s gone.', 'thinking')],
        default: [H('He\'s a friend. A quiet one.', 'neutral')] } },
      { t: '"Should I be worried?"', tone: 'tease', r: {
        great: [H('Ooh? Is my junior jealous? Ehehe~ How cute.', 'grin', 'heart'), H('Don\'t worry. Probably.', 'wink')],
        bad: [H('...Why would you be worried? That\'s a weird thing to say about my friend.', 'annoyed')] } },
      { t: '"He seems kind."', tone: 'honest', fx: { zo: { hz: 1 } }, r: {
        good: [H('He is. He\'d hate that I said so.', 'smile')], default: [H('Mm. He is.', 'neutral')] } },
    ] },
    { fx: { zo: { hz: 1 }, zmem: { id: 'camera', who: 'both', title: 'The jammed shutter', text: 'First year: Zo fixed Hinode\'s grandfather\'s camera with tweezers from his pencil case while she cried.', htitle: 'Zo and the jammed shutter', htext: 'When Grandpa\'s camera jammed in first year, Zo fixed it with tweezers. I\'ve never forgotten.', seen: true } } },
  ] },

  { id: 'zo_quiet', phase: 'arrive', prio: 50, when: [{ zo: { both: true } }, { fn: seen('zo_familiar') }, { dayMin: D(5, 8) }], lines: [
    N('Hinode and Zo are talking quietly in the corner. Not laughing. Her shoulders are tense; he is listening the way he does everything — completely.'),
    H('...What if the portfolio isn\'t good enough? What if I\'m only good here, in this tiny town?', 'sad'),
    Z('Then you\'ll be good somewhere else, too. That\'s how it works.', 'gentle'),
    N('Neither of them has seen you yet.'),
    { choice: [
      { t: 'Walk over and say hi.', fixed: 'ok', noAp: true, then: [
        { if: { zo: { hz: 35 } }, then: [
          H('Oh! {JR}! H-hi! We were just— it\'s nothing!', 'flustered'),
          Z('...', 'sulk'),
          N('Zo looks away. Whatever he was about to say stays unsaid.'),
          { fx: { ap: 2, zo: { pz: -3, tension: 4, conf: -2 }, zmem: { id: 'interrupted', who: 'zo', title: 'Interrupted', text: 'The junior walked in just as Hinode was finally telling Zo what scared her.' } } },
        ], else: [
          H('Oh, hey! Good timing. Zo was being wise at me. It\'s exhausting.', 'smile'),
          Z('...I\'ll take that as a compliment.', 'calm'),
          { fx: { ap: 3, zo: { pz: 2 } } },
        ] },
      ] },
      { t: 'Give them space. Leave quietly.', fixed: 'ok', noAp: true, then: [
        N('You back out the way you came. Some conversations aren\'t yours.'),
        N('Later, a text: "saw you leave. thanks for not hovering. 🙏 — H"'),
        { fx: { trust: 3, zo: { hz: 2, ztrust: 3, pz: 1 }, zmem: { id: 'portfolio_fear', who: 'both', title: 'The portfolio fear', text: 'Hinode told Zo she was afraid she was only good in this tiny town. He told her she\'d be good anywhere.', htitle: 'What Zo said', htext: 'I told Zo I was scared I\'m only good here. He said I\'d be good anywhere. He said it like a fact.', seen: false } } },
      ] },
      { t: 'Stay out of sight and listen.', fixed: 'ok', noAp: true, then: [
        Z('Show me the contact sheets tomorrow. We\'ll pick the twelve best. Together.', 'serious'),
        H('...Okay. Thanks, Zo.', 'calm'),
        { if: { stat: { con: 25 } }, then: [
          N('You slip away before anyone notices. Now you know what\'s weighing on her.'),
          { fx: { flag: 'heard_portfolio_worry', zo: { hz: 2 } } },
        ], else: [
          N('Your bag strap catches a chair. Screech. Two heads turn.'),
          H('...Were you listening?', 'annoyed'),
          Z('...', 'stern'),
          { fx: { trust: -4, mood: 'annoyed', zo: { pz: -4, tension: 3 } } },
        ] },
      ] },
    ] },
  ] },

  // ============================================================ MIDDLE STORY
  { id: 'zo_invite', phase: 'hangout', prio: 48, when: [{ zo: { met: true, hz: 30 } }, { fn: seen('zo_familiar') }, { dayMin: D(6, 1) }, { stageMax: 3 }], lines: [
    N('Footsteps. Zo, slightly out of breath, holding two paper tickets.'),
    Z('Hinode. The Ueda Shoji exhibition in the city. Sunday. My uncle gave me two tickets.', 'nervous'),
    Z('...If you want. You don\'t have to.', 'lookaway'),
    H('Ueda?! The sand dune photographer?! Zo, are you serious?!', 'excited', 'excite_marks'),
    N('Her eyes flick to you, then back to the tickets. Then to you again.'),
    { choice: [
      { t: '"You should go. That sounds amazing."', tone: 'honest', fx: { zo: { hz: 5, ztrust: 4, pz: 4, conf: 3 } }, r: {
        good: [H('...Yeah? You don\'t mind? Ehehe. Okay! I\'ll bring you a postcard!', 'smile'), Z('...Thank you.', 'calm'), N('He says it to you, not her.')],
        default: [H('Okay... I\'ll go then.', 'neutral')] },
        go: [{ fx: { flag: 'zo_exhibit', call: (run) => { const d = nextSunday(run); run.hinOverride[d * 3 + 1] = 'away'; run.zo.override[d * 3 + 1] = 'away'; }, zmem: { id: 'exhibition', who: 'both', title: 'The Ueda exhibition', text: 'Zo took Hinode to see the Ueda Shoji photographs. She stood in front of the dunes for twenty minutes.', htitle: 'Sand dunes with Zo', htext: 'Zo got us tickets to Ueda Shoji. I cried a little at the dunes. He pretended not to notice.', seen: false } } }] },
      { t: '"Actually... I was going to ask you out on Sunday."', need: { con: 25 }, fixed: 'ok', noAp: true, then: [
        { if: { any: [{ stage: 2 }, { ap: 200 }] }, then: [
          H('E-eh?! You were?! Since when?!', 'blush', 'swirl'),
          H('...Sorry, Zo. I think I... already have plans.', 'flustered'),
          Z('...Right. Of course.', 'hurt'),
          N('He folds the tickets once, carefully, and puts them away.'),
          { fx: { ap: 10, trust: 2, zo: { tension: 10, conf: -6, zh: 1 }, promise: { id: 'sunday_date', text: 'Sunday afternoon with Hinode at Kotori Park — you asked first.', day: nextSunday, slot: 1, loc: 'park' }, call: (run) => { run.hinOverride[nextSunday(run) * 3 + 1] = 'park'; }, zmem: { id: 'lost_sunday', who: 'zo', title: 'Two tickets', text: 'Hinode chose the junior\'s Sunday over the Ueda exhibition.' } } },
        ], else: [
          H('...Oh. Um. That\'s... sweet? But Zo asked first, so...', 'awkward'),
          N('She takes the tickets. You both pretend that was fine.'),
          { fx: { ap: -2, zo: { hz: 4, tension: 6 } } },
        ] },
      ] },
      { t: '"Can I come too? I\'ll buy my own ticket."', tone: 'joke', fx: { zo: { pz: 5, tension: 2, hz: 2 } }, r: {
        great: [H('Ahaha! Junior field trip! Zo, is that okay?', 'grin'), Z('...Fine. You\'re carrying her tripod.', 'awkward')],
        bad: [H('...Read the room, {jr}.', 'annoyed'), Z('...', 'sulk')] } },
      { t: 'Say nothing.', fixed: 'ok', noAp: true, fx: { zo: { hz: 5, ztrust: 3 } }, then: [
        H('...Okay. Sure, Zo. Let\'s go.', 'neutral'),
        N('On the way out, she glances back at you, like she was waiting for you to say something.'),
        { fx: { flag: 'silent_invite', ap: -1, zmem: { id: 'exhibition', who: 'both', title: 'The Ueda exhibition', text: 'Zo took Hinode to see the Ueda Shoji photographs.', htitle: 'Sand dunes with Zo', htext: 'Zo took me to the Ueda exhibition. I kept wondering why my junior didn\'t say anything.', seen: false } } },
      ] },
    ] },
  ] },

  { id: 'zo_seat', phase: 'arrive', prio: 46, slot: 1, loc: ['cafeteria', 'library', 'rooftop', 'music'], when: [{ zo: { both: true, hz: 32 } }, { dayMin: D(6, 10) }], lines: [
    N('You arrive with your lunch. Your usual seat next to Hinode is taken.'),
    N('Zo is sitting there, eating a very neat onigiri, while Hinode steals his pickles.'),
    H('Ah— {jr}! We... saved you a seat. Across. Over there.', 'awkward'),
    { choice: [
      { t: 'Sit across from them and join in.', tone: 'honest', fx: { zo: { pz: 3 } }, r: {
        good: [H('Okay, this is fun! Zo, tell {jr} about the time you got locked in the darkroom.', 'grin'), Z('...Absolutely not.', 'flustered')],
        default: [N('Lunch is a little quiet, but nobody leaves.')] } },
      { t: '"Scoot over, Zo. That\'s my seat."', tone: 'tease', fx: { zo: { tension: 5 } }, r: {
        great: [H('Ooh, territorial! Ehehe. Zo, scoot!', 'grin', 'heart'), Z('...', 'irritated'), N('He scoots. Precisely three centimetres.')],
        bad: [H('...It\'s not anyone\'s seat, {jr}.', 'annoyed'), Z('...It\'s fine. I was leaving.', 'stern'), { fx: { zo: { pz: -4 } } }] } },
      { t: 'Smile and eat somewhere else today.', fixed: 'ok', noAp: true, fx: { zo: { hz: 2, ztrust: 2 } }, then: [
        N('You eat alone on the stairs. It\'s fine. The stairs are nice.'),
        { if: { stage: 2 }, then: [N('A text arrives: "you could have stayed, dummy. — H"'), { fx: { trust: 2 } }] },
      ] },
    ] },
  ] },

  { id: 'zo_afterschool', phase: 'arrive', prio: 44, slot: 2, when: [{ zo: { both: true, hz: 36 } }, { fn: seen('zo_familiar') }, { dayMin: D(6, 15) }], lines: [
    N('Hinode and Zo walk past, sharing a paper bag of taiyaki. She is laughing at something; he looks pleased with himself, which is new.'),
    H('—no, the TAIL end is the best part, Zo, you\'re a monster.', 'grin'),
    Z('The head has more custard. It\'s simple maths.', 'smile'),
    N('Hinode spots you. Her hand freezes halfway to the bag.'),
    { choice: [
      { t: 'Wave and join them.', tone: 'joke', fx: { zo: { pz: 2, tension: 2 } }, r: {
        great: [H('{JR}! Settle this. Head or tail?', 'excited'), Z('...Choose wisely.', 'serious')],
        default: [H('Oh, hi! Want one?', 'neutral')] } },
      { t: 'Wave and keep walking.', fixed: 'ok', noAp: true, fx: { zo: { hz: 2 } }, then: [N('You wave. She waves back, a beat late.')] },
      { t: 'Pretend you didn\'t see them.', fixed: 'ok', noAp: true, fx: { flag: 'dodged_them', trust: -2, zo: { hz: 2 } }, then: [N('You turn into a side street. Behind you, the laughing stops.')] },
    ] },
    { fx: { zmem: { id: 'taiyaki', who: 'zo', title: 'Taiyaki debate', text: 'Hinode and Zo argued about taiyaki heads and tails all the way to the station.' } } },
  ] },

  { id: 'zo_promise', phase: 'arrive', prio: 47, when: [{ zo: { both: true, hz: 42, zh: 50 } }, { fn: seen('zo_familiar') }, { dayMin: D(6, 1) }], lines: [
    N('In the corner, Hinode is spreading contact sheets across the table. Zo is circling frames with a red pencil.'),
    H('The deadline is October. I\'ll never print all of this in time. The club enlarger is older than me.', 'sad'),
    Z('...There\'s a darkroom in the back of the bookshop. My grandfather\'s.', 'nervous'),
    Z('I\'ll help you print them. Every Thursday until October. I promise.', 'serious'),
    H('Zo... you\'d really do that?', 'surprised'),
    Z('I said I promise.', 'flustered'),
    { choice: [
      { t: '"I can help too. I\'m good at carrying things."', tone: 'honest', fx: { flag: 'player_helps_portfolio', zo: { pz: 2 } }, r: {
        good: [H('A team! Ehehe. Thursday darkroom club!', 'smile'), Z('...Fine. Don\'t touch the fixer.', 'calm')],
        bad: [H('Ah— it\'s a small room. Maybe just me and Zo for the printing part?', 'awkward')] } },
      { t: '"That\'s really kind of you, Zo."', fixed: 'ok', noAp: true, fx: { zo: { pz: 5 } }, then: [Z('...It\'s just printing.', 'lookaway'), N('It is very obviously not just printing.')] },
      { t: 'Keep quiet.', fixed: 'ok', noAp: true, fx: { zo: { tension: 3 } }, then: [N('You watch him tap the red pencil against his lip. He\'s already planning which photos go first.')] },
    ] },
    { fx: { zo: { hz: 4, ztrust: 6, conf: 6 }, zmem: { id: 'promise', who: 'both', title: 'A small promise', text: 'Zo promised to help print Hinode\'s portfolio every Thursday until the October deadline.', htitle: 'Zo\'s promise', htext: 'Zo promised to help me print the portfolio every Thursday. He always keeps his promises.' } } },
  ] },

  { id: 'zo_promise_kept', phase: 'day_end', prio: 30, when: [{ fn: seen('zo_promise') }, { month: 10 }, { zo: { met: true } }], lines: [
    N('A photo arrives on your phone: twelve prints drying on a line in a tiny red-lit room.'),
    { if: { flag: 'player_helps_portfolio' }, then: [
      N('"DONE!!! Thursday darkroom club, we did it!! 🎉 thank you BOTH — H"'),
      { fx: { trust: 3, ap: 4, zo: { hz: 3, pz: 3 } } },
    ], else: [
      N('"Zo kept his promise. Every single Thursday. I don\'t know how to thank him. — H"'),
      { fx: { zo: { hz: 5, ztrust: 5 } } },
    ] },
    { fx: { zmem: { id: 'promise_kept', who: 'both', title: 'Promise kept', text: 'Every Thursday until October, Zo kept his darkroom promise.', htitle: 'Twelve prints', htext: 'The portfolio is printed. Zo never missed a single Thursday.', seen: false } } },
  ] },

  { id: 'zo_unspoken', phase: 'arrive', prio: 49, when: [{ zo: { alone: true, zh: 60 } }, { fn: seen('zo_promise') }, { dayMin: D(7, 20) }], lines: [
    N('Zo is alone, holding a print up to the light. It\'s Hinode, laughing, slightly out of focus.'),
    Z('...She took it on a timer. The focus is wrong. I like it anyway.', 'gentle'),
    Z('Some people are like the sun. You can\'t look straight at them. You just... feel warm when they\'re close.', 'lookaway'),
    { choice: [
      { t: '"You like her."', tone: 'honest', noAp: true, fixed: 'ok', then: [
        Z('...', 'flustered'),
        Z('...Is it that obvious.', 'awkward'),
        { fx: { zo: { pz: 3, tension: 4, conf: 4 } } },
      ] },
      { t: '"...So do I."', fixed: 'ok', noAp: true, then: [
        Z('...I know. I\'ve seen how you look at her.', 'serious'),
        Z('Then we both know where we stand. I won\'t sneak around. I\'m not that kind of person.', 'stern'),
        { fx: { flag: 'rivals_declared', zo: { pz: 4, tension: 10, conf: 6 } } },
      ] },
      { t: 'Change the subject.', fixed: 'ok', noAp: true, then: [
        Z('...Right. Forget I said anything.', 'lookaway'),
        N('He tucks the photo into a book. Carefully. Like it might break.'),
        { fx: { zo: { pz: 1 } } },
      ] },
    ] },
    { fx: { zo: { hz: 5, conf: 6 }, zmem: { id: 'unspoken', who: 'zo', title: 'What he didn\'t say', text: 'Zo told the junior that Hinode is like the sun. He didn\'t say the rest out loud.' } } },
  ] },

  // ============================================================ EMOTIONAL EVENTS
  { id: 'zo_jealousy', phase: 'hangout', prio: 45, when: [{ zo: { here: true, tension: 12 } }, { stage: 2 }], lines: [
    H('Ehehe, you\'re ridiculous, {jr}! Stop making me laugh, people are staring!', 'grin', 'note'),
    N('One of the people staring is Zo.'),
    N('Later, as Hinode goes to buy drinks, he stops beside you.'),
    Z('...You make her laugh. Like that. I never could.', 'sulk'),
    { choice: [
      { t: '"You make her think. That\'s not nothing."', fixed: 'ok', noAp: true, fx: { zo: { pz: 7, tension: -4, conf: 3 } }, then: [Z('...', 'surprised'), Z('...You\'re strange. Thanks.', 'lookaway')] },
      { t: '"Guess I just know her better."', fixed: 'ok', noAp: true, fx: { zo: { pz: -6, tension: 8, conf: -3 } }, then: [Z('...Maybe. Maybe not.', 'irritated'), N('He walks away before she comes back. She asks where he went. You shrug.')] },
      { t: '"Are you okay?"', fixed: 'ok', noAp: true, fx: { zo: { pz: 4 } }, then: [Z('...I\'m fine. I\'m always fine.', 'calm'), N('He isn\'t. But he appreciates the question.')] },
    ] },
    { fx: { zmem: { id: 'saw_laugh', who: 'zo', title: 'Her laugh', text: 'Zo watched the junior make Hinode laugh in a way he never had.' } } },
  ] },

  { id: 'zo_awkward', phase: 'hangout', prio: 44, when: [{ zo: { here: true, hz: 40 } }, { stage: 2 }, { fn: seen('zo_jealousy') }], lines: [
    N('It starts to drizzle. You and Zo both reach for an umbrella at exactly the same moment.'),
    N('Two umbrellas open over Hinode. Then a third, very small silence.'),
    H('Ah— ahaha. Um. This is... very nice of you both?', 'flustered', 'swirl'),
    H('I can\'t walk under two umbrellas, you know. I\'m not an octopus.', 'awkward'),
    { choice: [
      { t: 'Close yours. "Go with Zo — I live the other way."', fixed: 'ok', noAp: true, fx: { trust: 3, zo: { pz: 6, hz: 3 } }, then: [H('...Thanks, {jr}. Get home safe, okay?', 'calm'), Z('...I owe you one.', 'gentle')] },
      { t: 'Hold yours steady. Let her choose.', fixed: 'ok', noAp: true, then: [
        { if: { fn: (run) => pulls(run).player >= pulls(run).zo }, then: [
          H('...Sorry, Zo. My junior gets sick if I don\'t look after him.', 'smile'),
          Z('...Understood.', 'hurt'),
          { fx: { ap: 6, zo: { tension: 8, conf: -4 } } },
        ], else: [
          H('...Zo\'s going my way. Sorry, {jr}. Thank you, really.', 'awkward'),
          { fx: { zo: { hz: 4, conf: 4 } } },
        ] },
      ] },
      { t: 'Make a joke: "Fine. We all go to the konbini under one."', tone: 'joke', fx: { zo: { pz: 3 } }, r: {
        great: [H('Ahaha! Three people under one umbrella! We\'ll be soaked!', 'grin'), Z('...This is the worst idea I\'ve ever heard. Fine.', 'awkward')],
        bad: [H('...Not really the time for jokes, {jr}.', 'awkward')] } },
    ] },
    { fx: { zmem: { id: 'two_umbrellas', who: 'both', title: 'Two umbrellas', text: 'Two umbrellas opened over Hinode at the same moment.', htitle: 'Two umbrellas', htext: 'They both held out an umbrella at once. I didn\'t know where to look.' } } },
  ] },

  { id: 'zo_choice', phase: 'arrive', prio: 47, loc: 'bookstore', when: [{ zo: { here: true } }, { dayMin: D(12, 12) }, { dayMax: D(12, 30) }], lines: [
    N('Zo is behind the counter at Hondana Books, staring at three wrapped boxes like they might explode.'),
    Z('...Her birthday is New Year\'s Day. Everyone forgets. I don\'t want to forget.', 'worried'),
    Z('You know her. What would she actually like?', 'nervous'),
    { choice: [
      { t: 'Tell him honestly what she loves.', when: { any: [{ pref: 'hobby' }, { pref: 'food' }, { pref: 'flower' }, { pref: 'stars' }] }, fixed: 'ok', noAp: true, fx: { flag: 'helped_zo_gift', zo: { pz: 10, hz: 4 } }, then: [
        Z('...That\'s... so obviously her. How did I not think of it.', 'surprised'),
        Z('Thank you. Really. I won\'t forget this.', 'gentle'),
        { fx: { zmem: { id: 'gift_help', who: 'both', title: 'The right gift', text: 'The junior helped Zo pick Hinode\'s birthday present — the right one.', htitle: 'Zo\'s birthday present', htext: 'Zo got me exactly the right present. He admitted my junior helped. They\'re both idiots. I love it.', seen: false } } },
      ] },
      { t: 'Suggest something she secretly hates. (Black coffee beans?)', fixed: 'ok', noAp: true, then: [
        Z('...Coffee? I thought she hated bitter things. But you know her better, so...', 'thinking'),
        N('He wraps a bag of dark roast beans. You feel worse than you expected.'),
        { fx: { flag: 'sabotaged_zo', zo: { hz: -4 } } },
        { if: { zo: { pz: 15 } }, then: [N('He\'ll tell her you suggested it. He tells her everything.'), { fx: { trust: -8, flag: 'sabotage_found' } }] },
      ] },
      { t: '"You know her too. Pick it yourself."', fixed: 'ok', noAp: true, fx: { zo: { pz: 2, hz: 2, conf: 3 } }, then: [Z('...Yeah. You\'re right. I should.', 'serious')] },
    ] },
  ] },

  { id: 'zo_honest', phase: 'arrive', prio: 48, loc: ['rooftop', 'riverside', 'library', 'bookstore', 'park'], when: [{ zo: { alone: true } }, { any: [{ flag: 'rivals_declared' }, { zo: { tension: 30 } }] }, { dayMin: D(9, 20) }], lines: [
    Z('...You. Good. I wanted to talk to you.', 'serious'),
    Z('About Hinode. I don\'t want this to be... weird. Or ugly. She deserves better than two idiots glaring at each other.', 'stern'),
    Z('So. What are you going to do?', 'neutral'),
    { choice: [
      { t: '"I care about her. I\'m not stepping back."', fixed: 'ok', noAp: true, fx: { zo: { pz: 6, tension: 4, conf: -2 } }, then: [Z('...Good. Neither am I. At least that\'s honest.', 'serious'), { fx: { flag: 'zo_honest_good' } }] },
      { t: '"Whatever she chooses, I\'ll respect it."', fixed: 'ok', noAp: true, fx: { flag: 'zo_honest_good', zo: { pz: 12, tension: -8 } }, then: [Z('...Same. Whatever she chooses.', 'gentle'), Z('...You\'re easier to like than I wanted.', 'awkward')] },
      { t: '"Stay away from her."', fixed: 'ok', noAp: true, fx: { flag: 'possessive_zo', zo: { pz: -20, tension: 12, conf: 4 } }, then: [Z('...She isn\'t yours to keep away from people.', 'irritated'), Z('Neither of us gets to decide that. She does.', 'stern')] },
      { t: '"Honestly? I don\'t know if I\'m good enough for her."', fixed: 'ok', noAp: true, fx: { flag: 'zo_honest_good', zo: { pz: 9, conf: 3 } }, then: [Z('...Nobody is. That\'s not how it works.', 'gentle'), Z('...I think about that every day too.', 'lookaway')] },
    ] },
    { fx: { zmem: { id: 'honest_talk', who: 'zo', title: 'The honest talk', text: 'Zo and the junior talked about Hinode, face to face, without pretending.' } } },
  ] },

  // Hinode's dream: Zo supports her too, but never replaces what the player has to do
  { id: 'zo_dream', phase: 'slot_start', prio: 58, when: [{ fn: noBooking }, { fn: (run) => run.day >= run.flags.argument_seen }, { zo: { met: true } }, { flag: 'argument_seen' }], lines: [
    { if: { flag: 'argument_bad' }, then: [
      N('Zo is waiting by your shoe locker. He looks like he hasn\'t slept.'),
      Z('...She\'s at the river. She\'s been there since yesterday afternoon, I think. With her camera, not taking pictures.', 'worried'),
      Z('I tried. I sat with her. It\'s not me she needs to hear from.', 'hurt'),
      Z('...Go. Before I change my mind about telling you.', 'lookaway'),
      { fx: { zo: { pz: 10, hz: 3, ztrust: 4 }, flag: 'zo_sent_you', zmem: { id: 'sent_junior', who: 'zo', title: 'He sent you to her', text: 'When Hinode fought with her father, Zo comforted her — then told the junior where to find her.' } } },
    ], else: [
      N('Zo catches up with you at the gate.'),
      Z('...She told me what you said to her father. About her dream.', 'serious'),
      Z('That was brave. I would have just... stood there.', 'lookaway'),
      { fx: { zo: { pz: 6, conf: -4 }, zmem: { id: 'respect_dream', who: 'zo', title: 'What the junior did', text: 'Zo heard the junior stood up for Hinode\'s dream in front of her father.' } } },
    ] },
  ] },

  // ============================================================ LATE STORY
  { id: 'zo_turning', phase: 'hangout', prio: 53, when: [{ fn: seen('zo_unspoken') }, { zo: { hz: 55 } }, { notFlag: ['hin_with_zo', 'zo_rejected'] }, { dayMin: D(9, 1) }], lines: [
    H('{jr}... can I ask you something weird?', 'awkward'),
    H('Zo\'s been... different. Gentler. He looks at me like he\'s waiting for something.', 'thinking'),
    H('I think he might... and I don\'t know what I...', 'flustered', 'swirl'),
    { byStage: {
      1: [H('Ugh, why am I telling YOU this?! Forget it! No, don\'t forget it. Help me!', 'flustered')],
      3: [H('I know. I\'m with you. I just don\'t want to hurt him. He\'s my friend.', 'sad')],
    } },
    { choice: [
      { t: 'Tell her how you feel about her.', when: { stageMax: 2 }, need: { con: 30 }, fixed: 'ok', noAp: true, then: [
        H('...Huh?', 'surprised'),
        H('You can\'t just— right NOW? When I\'m all confused?!', 'blush', 'swirl'),
        H('...Thank you for saying it. I needed to know. Give me a little time, okay?', 'calm'),
        { fx: { flag: 'tp_honest', ap: 10, trust: 4 } },
      ] },
      { t: '"Whatever you choose, I\'m on your side."', fixed: 'ok', noAp: true, fx: { trust: 6 }, then: [H('...You\'re too nice. You know that? Way too nice.', 'calm'), { fx: { flag: 'tp_support' } }] },
      { t: '"You can\'t go out with him."', fixed: 'ok', noAp: true, fx: { flag: 'tp_possessive', trust: -6, mood: 'annoyed' }, then: [H('..."Can\'t"? Since when do you decide what I can do?', 'annoyed', 'anger')] },
      { t: '"What do YOU feel, Hinode?"', fixed: 'ok', noAp: true, then: [
        H('Me...?', 'thinking'),
        { if: { fn: (run) => pulls(run).zo > pulls(run).player }, then: [
          H('With Zo it\'s... calm. Like a library on a rainy day. I always know where I stand.', 'calm'),
          H('With you it\'s... I don\'t know. It\'s been a while since I really saw you.', 'sad'),
        ], else: [
          H('With Zo it\'s calm. Safe. He\'s my best friend.', 'calm'),
          H('With you it\'s... loud. Messy. I look forward to it all day. ...Oh no. Did I just say that out loud?', 'blush'),
        ] },
        { fx: { trust: 2 } },
      ] },
    ] },
    { fx: { mem: { id: 'turning_point', cat: 'talk', title: 'The turning point', text: 'Hinode asked what to do about Zo. She didn\'t know what she felt yet.', weight: 3 } } },
  ] },

  { id: 'zo_confession', phase: 'slot_start', slot: 2, prio: 66, when: [{ fn: noBooking }, { fn: (run) => zoCanConfess(run) }], bg: 'shrine', lines: [
    { bg: 'shrine' },
    N('Evening at Hikari Shrine. You came to buy a charm. You didn\'t expect to see them under the torii.'),
    N('Zo, very straight-backed. Hinode, hands clasped behind her. Neither is laughing.'),
    Z('Hinode. I\'ve liked you since first year. Since the shutter. Since before that, maybe.', 'serious'),
    Z('I\'m not good at saying things. So I\'m saying it once, properly. I like you.', 'flustered'),
    H('...Zo.', 'surprised'),
    { choice: [
      { t: 'Watch from the steps.', fixed: 'ok', noAp: true, then: [N('You stay where you are. This is her moment. Whatever she says, you\'ll have to live with it.')] },
      { t: 'Step forward: "Wait—"', when: { stageMax: 2 }, fixed: 'ok', noAp: true, then: [
        H('{JR}?! What are you—', 'shocked'),
        { if: { any: [{ flag: 'tp_honest' }, { ap: 380 }] }, then: [
          P('I\'m sorry. I couldn\'t just stand there.'),
          Z('...It\'s okay. She should hear from both of us.', 'stern'),
          { fx: { flag: 'tp_honest', zo: { pz: 3 } } },
        ], else: [
          Z('...This isn\'t your conversation.', 'irritated'),
          H('...He\'s right, {jr}. Please. Let me answer him myself.', 'annoyed'),
          { fx: { trust: -4, flag: 'tp_possessive', zo: { pz: -6 } } },
        ] },
      ] },
      { t: 'Walk away before she answers.', fixed: 'ok', noAp: true, fx: { flag: 'walked_away' }, then: [N('You turn around. Whatever she says, you don\'t want to watch it. The steps feel longer going down.')] },
    ] },
    { if: { fn: (run) => hinodeDecides(run) === 'accept' }, then: [
      H('...I spent all year waiting for someone to notice me. And you noticed me in first year. With tweezers.', 'calm'),
      H('Yes. I like you too, Zo. I think I have for a while.', 'love', 'heart'),
      Z('...', 'shocked'),
      Z('...Okay. Okay. I— okay.', 'flustered'),
      N('He laughs, once, like it surprised him. It\'s the first time you\'ve heard it.'),
      { fx: { flag: 'hin_with_zo', mood: 'happy', zo: { hz: 10, ztrust: 8, conf: 20, mood: 'happy' }, zmem: { id: 'confession_yes', who: 'both', title: 'Under the torii', text: 'Zo confessed under the shrine gate. Hinode said yes.', htitle: 'Zo\'s confession', htext: 'Zo confessed at the shrine. I said yes. My heart is still pounding.', album: true } } },
    ], else: [
      { if: { stage: 2 }, then: [
        H('Zo... thank you. Really. It means so much that it\'s you saying it.', 'sad'),
        H('But there\'s someone I can\'t stop thinking about. It wouldn\'t be fair to you.', 'awkward'),
      ], else: [
        H('Zo... you\'re my best friend. You\'re the person I trust most in this whole town.', 'sad'),
        H('But I don\'t feel it like that. I\'m sorry. I\'m so sorry.', 'hurt'),
      ] },
      Z('...I know. I think I always knew. I just needed to say it once.', 'hurt'),
      Z('...Thank you for answering properly.', 'gentle'),
      { fx: { flag: 'zo_rejected', zo: { mood: 'hurt', conf: -10, zh: -10 }, zmem: { id: 'confession_no', who: 'both', title: 'Under the torii', text: 'Zo confessed under the shrine gate. Hinode gently said no.', htitle: 'I said no to Zo', htext: 'Zo confessed at the shrine. I told him no. I hope he can forgive me. I hope I can forgive me.' } } },
    ] },
  ] },

  { id: 'zo_final', phase: 'slot_start', prio: 64, when: [{ fn: noBooking }, { fn: seen('zo_confession') }, { fn: (run) => run.day >= (run.events.zo_confession || 0) }], lines: [
    { if: { flag: 'hin_with_zo' }, then: [
      N('Hinode is waiting by the riverside, swinging her camera by its strap.'),
      H('You... saw, didn\'t you. Or heard. This town is tiny.', 'awkward'),
      H('I said yes to Zo. I wanted you to hear it from me.', 'calm'),
      { choice: [
        { t: '"I\'m happy for you. Really."', fixed: 'ok', noAp: true, fx: { trust: 6, zo: { pz: 8 } }, then: [H('...Thank you. You\'re still my favourite junior. That doesn\'t change.', 'smile')] },
        { t: '"...I wish it had been me."', fixed: 'ok', noAp: true, fx: { trust: 3 }, then: [H('...I know. Maybe if— no. I\'m not going to say "maybe". That\'s not fair to either of you.', 'sad'), H('Thank you for being honest. Always.', 'calm')] },
        { t: 'Say nothing and leave.', fixed: 'ok', noAp: true, fx: { trust: -4 }, then: [N('You walk away. Behind you, she lifts her camera, then lowers it again.')] },
      ] },
    ], else: [
      N('Hinode finds you at lunch, looking like she\'s had a long night.'),
      H('Zo confessed to me. I said no.', 'sad'),
      { if: { stage: 2 }, then: [H('...You can probably guess why. Don\'t make me say it yet. Ehehe.', 'blush')], else: [H('He said he\'s okay. He\'s not okay. But he will be. He\'s strong like that.', 'calm')] },
      { choice: [
        { t: '"I\'ll check on him."', fixed: 'ok', noAp: true, fx: { trust: 4, zo: { pz: 6 } }, then: [H('...You would? Thank you. He\'d never ask.', 'calm')] },
        { t: '"Good."', fixed: 'ok', noAp: true, fx: { trust: -3, zo: { pz: -5 } }, then: [H('..."Good"? He\'s hurting, {jr}.', 'annoyed')] },
        { t: '"Are YOU okay?"', fixed: 'ok', noAp: true, fx: { trust: 5, ap: 4 }, then: [H('...No one asks me that. ...I will be. Thanks.', 'smile')] },
      ] },
    ] },
  ] },

  // ============================================================ SEASONAL & EXTRA
  { id: 'zo_tests', phase: 'slot_start', slot: 1, prio: 25, when: [{ fn: noBooking }, { zo: { met: true } }, { dayMin: D(7, 13) }, { dayMax: D(7, 18) }], lines: [
    N('Exam results are posted in the hallway. Top of the third-year list, by a wide margin: ZO.'),
    H('Show-off! You could at least pretend to struggle!', 'tease'),
    Z('...I did struggle. Quietly.', 'calm'),
    { choice: [
      { t: '"Congratulations, Zo. Seriously."', fixed: 'ok', noAp: true, fx: { zo: { pz: 4 } }, then: [Z('...Thanks. You did well too. I checked.', 'awkward')] },
      { t: '"Next year, I\'ll beat that."', fixed: 'ok', noAp: true, fx: { zo: { pz: 2, tension: 2 }, stat: { con: 1 } }, then: [Z('...I\'ll have graduated. But I look forward to hearing about it.', 'smile')] },
    ] },
  ] },
  { id: 'zo_festival', phase: 'day_end', prio: 20, when: [{ zo: { met: true } }, { fn: (run) => run.day === run.world.festivalDay }], lines: [
    N('Before bed, Hinode posts a photo to the club chat: a goldfish in a plastic bag, held up by a hand with ink stains on the fingers.'),
    N('"Zo won me a goldfish!! he refuses to name it. I\'m naming it Shutter. — H"'),
    { fx: { zo: { hz: 2 }, zmem: { id: 'goldfish', who: 'both', title: 'Shutter the goldfish', text: 'At the summer festival Zo won Hinode a goldfish. She named it Shutter.', htitle: 'Shutter the goldfish', htext: 'Zo won me a goldfish at the festival! Shutter is thriving.', seen: false } } },
  ] },
  { id: 'zo_newyear', phase: 'arrive', prio: 35, loc: 'shrine', when: [{ zo: { met: true } }, { dayMin: D(1, 1) }, { dayMax: D(1, 3) }], lines: [
    N('The shrine is packed for hatsumode. Zo is near the omikuji stand, frowning at his fortune.'),
    Z('...Small blessing. "Your feelings will reach the person they\'re meant for — eventually."', 'thinking'),
    Z('"Eventually" is doing a lot of work in that sentence.', 'awkward'),
    { choice: [
      { t: 'Draw one too and compare.', fixed: 'ok', noAp: true, fx: { zo: { pz: 5 } }, then: [N('You draw "Uncertain". Zo actually laughs.'), Z('...Happy New Year, rival.', 'smile')] },
      { t: '"Have you wished Hinode happy birthday yet?"', fixed: 'ok', noAp: true, fx: { zo: { pz: 2, conf: 2 } }, then: [Z('...At midnight. By text. She replied with eleven exclamation marks.', 'gentle')] },
    ] },
  ] },
];

// ============================================================ Zo's conversations with the player (z_talk)
export const ZO_TALKS = [
  { id: 'zt_intro', once: true, lines: [
    Z('...Hondana Books is my family\'s. If you need anything, ask. I know where everything is.', 'neutral'),
    Z('Except the cat. Nobody knows where the cat is.', 'calm'),
    { choice: [
      { t: '"I\'ll come by. Got any mysteries?"', fx: { zo: { pz: 4 } }, then: [Z('...Second shelf from the back. Start with the green ones.', 'smile')] },
      { t: '"You\'re very serious, you know."', fx: { zo: { pz: 1 } }, then: [Z('...People keep telling me that. Hinode mostly.', 'awkward')] },
    ] },
  ] },
  { id: 'zt_piano', once: true, when: { zo: { pz: 5 } }, lines: [
    N('You hear a few notes from somewhere nearby. Zo is humming under his breath.'),
    Z('...Satie. Gymnopédie No. 1. I play it on the music room piano when nobody\'s there.', 'flustered'),
    { choice: [
      { t: '"Play it for me sometime?"', fx: { zo: { pz: 5 } }, then: [Z('...Maybe. If you don\'t tell anyone.', 'lookaway')] },
      { t: '"Does Hinode know?"', fx: { zo: { pz: 1, tension: 2 } }, then: [Z('...She took a photo of me playing. Without asking. Typical.', 'awkward')] },
    ] },
  ] },
  { id: 'zt_future', once: true, when: [{ zo: { pz: 8 } }, { dayMin: D(7, 1) }], lines: [
    Z('...I\'m applying to a university in Tokyo. Literature. Probably.', 'thinking'),
    Z('It\'s not because of anyone. Before you ask.', 'flustered'),
    { choice: [
      { t: '"It\'s okay if it is."', fx: { zo: { pz: 5, conf: 2 } }, then: [Z('...Mm.', 'gentle')] },
      { t: '"Sure it isn\'t."', fx: { zo: { pz: -1, tension: 2 } }, then: [Z('...You and Hinode have the same smirk. It\'s annoying.', 'irritated')] },
    ] },
  ] },
  { id: 'zt_school', cd: 6, lines: [
    Z('...Exams again soon. Did you finish the history reading?', 'neutral'),
    { choice: [
      { t: '"Want to study together?"', fx: { zo: { pz: 3 }, stat: { int: 1 } }, then: [Z('...Library. Thursday. Bring your own pencil.', 'calm')] },
      { t: '"History is just old gossip."', fx: { zo: { pz: 2 } }, then: [Z('...That\'s actually a good way to put it.', 'smile')] },
    ] },
  ] },
  { id: 'zt_mood_jealous', cd: 8, when: { zo: { tension: 30, pzMax: 20 } }, lines: [
    Z('...', 'sulk'),
    Z('You were with her again yesterday. I saw.', 'glance'),
    { choice: [
      { t: '"Does that bother you?"', fx: { zo: { pz: 2, tension: -3 } }, then: [Z('...Yes. That\'s my problem, not yours.', 'lookaway')] },
      { t: '"I\'ll be with her tomorrow too."', fx: { zo: { pz: -5, tension: 6 } }, then: [Z('...Noted.', 'irritated')] },
      { t: '"You could just tell her how you feel."', fx: { zo: { pz: 4, conf: 4 } }, then: [Z('...Why would you tell me that? That\'s bad strategy.', 'surprised'), Z('...You\'re weird. Thanks.', 'awkward')] },
    ] },
  ] },
  { id: 'zt_friends', cd: 10, when: { zo: { pz: 25 } }, lines: [
    Z('...I made too many onigiri. Take one. Don\'t make it weird.', 'flustered'),
    N('It\'s umeboshi. He remembered you said you liked umeboshi.'),
    { choice: [
      { t: '"You remembered."', fx: { zo: { pz: 4 }, pmood: 5 }, then: [Z('...I remember most things. It\'s a curse.', 'smile')] },
      { t: '"Thanks, buddy."', fx: { zo: { pz: 3 } }, then: [Z('..."Buddy." Hm. Okay. Buddy.', 'awkward')] },
    ] },
  ] },
  { id: 'zt_hostile', cd: 10, when: { zo: { pzMax: -20 } }, lines: [
    Z('...If you\'re here to gloat, I\'m busy.', 'stern'),
    { choice: [
      { t: '"I\'m not. I came to apologise."', fx: { zo: { pz: 10, tension: -6 } }, then: [Z('...', 'surprised'), Z('...Fine. Apology accepted. Provisionally.', 'calm')] },
      { t: '"Busy losing?"', fx: { zo: { pz: -4, tension: 4 } }, then: [Z('...Leave.', 'irritated')] },
    ] },
  ] },
  { id: 'zt_rejected', once: true, when: { flag: 'zo_rejected' }, lines: [
    Z('...You don\'t have to look at me like that. I\'m okay.', 'hurt'),
    Z('She answered properly. That\'s all I wanted. ...Mostly.', 'lookaway'),
    { choice: [
      { t: '"Want to get ramen?"', fx: { zo: { pz: 8 } }, then: [Z('...Yeah. Okay. You\'re paying.', 'content')] },
      { t: '"Give it time."', fx: { zo: { pz: 4 } }, then: [Z('...I\'ve got until March. Then Tokyo. Time is the one thing I have.', 'calm')] },
    ] },
  ] },
  { id: 'zt_together', once: true, when: { flag: 'hin_with_zo' }, lines: [
    Z('...I don\'t know what to say to you. "Sorry" feels wrong. "Thanks" feels worse.', 'awkward'),
    Z('I\'ll look after her. I always have. I just get to say it out loud now.', 'gentle'),
    { choice: [
      { t: '"You\'d better."', fx: { zo: { pz: 6 } }, then: [Z('...I will.', 'serious')] },
      { t: '"Just be good to her."', fx: { zo: { pz: 8 } }, then: [Z('...Every day.', 'smile')] },
    ] },
  ] },
];

// ============================================================ Hinode talks about Zo (added to her talk pool)
export const HZ_TALKS = [
  { id: 'hz_book', w: 2, once: true, when: [{ zo: { met: true, hz: 25 } }], lines: [
    H('Zo lent me a photobook. Vivian Maier. She was a nanny who secretly took a hundred thousand photos and never showed anyone.', 'curious'),
    H('He said it reminded him of me. ...I don\'t know if that\'s a compliment.', 'thinking'),
    { choice: [
      { t: '"It is. He means you see things others miss."', tone: 'honest', fx: { zo: { hz: 1 } }, r: { good: [H('...Huh. When you put it like that.', 'smile')], default: [H('Mm. Maybe.', 'neutral')] } },
      { t: '"Book club with Zo, huh? Cosy."', tone: 'tease', r: { great: [H('Ehehe, do I detect jealousy? Adorable!', 'grin', 'heart')], bad: [H('...It\'s a book, {jr}. Relax.', 'annoyed')] } },
      { t: '"Lend it to me when you\'re done?"', tone: 'honest', fx: { zo: { pz: 1 } }, r: { good: [H('Ooh! Okay! Then we can talk about it. Both of us. All three of us!', 'excited')], default: [H('Sure, I guess.', 'neutral')] } },
    ] },
  ] },
  { id: 'hz_absent', w: 6, cd: 10, when: [{ zo: { met: true, hz: 28, neglect: 4 } }], lines: [
    H('Oh. You\'re alive. I was starting to think you\'d moved to another prefecture.', 'sad'),
    H('Zo walked me home twice this week. He\'s a good walker. Quiet. ...I kept checking my phone, though.', 'thinking'),
    { choice: [
      { t: '"Sorry. I should have been around more."', tone: 'honest', fx: { trust: 2 }, r: { good: [H('...Yeah. You should have. ...Thanks for saying it.', 'calm')], default: [H('Mm.', 'neutral')] } },
      { t: '"Missed me, huh?"', tone: 'tease', r: { great: [H('M-maybe a little. Don\'t get cocky.', 'blush')], bad: [H('...That\'s your answer? Okay.', 'annoyed')] } },
      { t: '"Sounds like Zo kept you company."', tone: 'honest', fx: { zo: { hz: 1 } }, r: { good: [H('He did. ...It\'s not the same, though.', 'sad')], bad: [H('He did. Since you weren\'t.', 'annoyed')] } },
    ] },
  ] },
  { id: 'hz_fight', w: 3, cd: 14, when: [{ zo: { met: true, tension: 30 } }, { stage: 2 }], lines: [
    H('Are you and Zo... fighting? He goes all stiff when your name comes up.', 'worried'),
    { choice: [
      { t: '"We\'re fine. Just two guys being awkward."', tone: 'joke', fx: { zo: { tension: -2 } }, r: { great: [H('Ehehe, idiots. Both of you. My idiots.', 'grin')], bad: [H('Mm. It doesn\'t look fine.', 'thinking')] } },
      { t: '"Ask him. I\'m not the problem."', tone: 'space', r: { good: [H('Hmph. Okay.', 'neutral')], default: [H('...That sounds exactly like what a problem would say.', 'annoyed')] } },
      { t: '"I think we both care about you."', tone: 'honest', fx: { zo: { tension: 2 } }, r: { great: [H('...Oh.', 'blush', 'swirl'), H('That\'s... a lot. I need a minute.', 'flustered')], ok: [H('...Ah. Um. Okay.', 'awkward')] } },
    ] },
  ] },
  { id: 'hz_friends', w: 3, once: true, when: [{ zo: { met: true, pz: 25 } }], lines: [
    H('Wait wait wait. I saw you and Zo laughing at the library. ZO. Laughing. Since when are you two friends?!', 'excited', 'excite_marks'),
    H('This is the best day of my life. My two favourite people getting along!', 'happy'),
    { choice: [
      { t: '"He\'s alright. Don\'t tell him I said that."', tone: 'joke', r: { great: [H('Ehehe! I\'m telling him immediately.', 'grin')], default: [H('Your secret is safe. For now.', 'smile')] } },
      { t: '"Favourite people, huh?"', tone: 'flirt', r: { great: [H('...Shut up. You heard nothing.', 'blush')], bad: [H('Don\'t make it weird!', 'flustered')] } },
    ] },
  ] },
  { id: 'hz_hostile', w: 4, cd: 12, when: [{ zo: { met: true, pzMax: -20, hz: 28 } }], lines: [
    H('Can I say something without you getting mad? Why are you so cold to Zo?', 'annoyed'),
    H('He\'s my friend. He\'s been my friend for three years. It makes me uncomfortable.', 'sad'),
    { choice: [
      { t: '"You\'re right. I\'ll try harder with him."', tone: 'honest', fx: { trust: 3, zo: { pz: 4 } }, r: { good: [H('...Thank you. That means a lot.', 'calm')], default: [H('Okay.', 'neutral')] } },
      { t: '"He started it."', fixed: 'bad', fx: { trust: -3 }, r: { default: [H('...Are we in kindergarten now?', 'annoyed', 'anger')] } },
    ] },
  ] },
  { id: 'hz_conflicted', w: 3, once: true, when: [{ zo: { met: true, hz: 50 } }, { stage: 2 }, { stageMax: 2 }], lines: [
    H('Hey, {jr}... do you think it\'s possible to like two—', 'flustered'),
    H('Never mind! Nothing! I was talking about ice cream flavours!', 'blush', 'swirl'),
    { choice: [
      { t: '"...Two flavours? Sure. But you can only pick one cone."', tone: 'honest', r: { great: [H('...Yeah. I know. That\'s the hard part.', 'sad')], default: [H('Ugh. Why are you so wise today.', 'awkward')] } },
      { t: 'Let it go and change the subject.', tone: 'joke', r: { good: [H('...Thanks. Ice cream after school? My treat.', 'smile')], default: [H('Mm.', 'neutral')] } },
    ] },
  ] },
  { id: 'hz_rejected', w: 4, once: true, when: [{ flag: 'zo_rejected' }], lines: [
    H('Zo\'s been really quiet since... you know. I hope I didn\'t break something that can\'t be fixed.', 'sad'),
    { choice: [
      { t: '"He\'ll be okay. He told me so."', tone: 'honest', fx: { trust: 2 }, r: { good: [H('You talked to him? ...Thank you. Really.', 'calm')], default: [H('I hope so.', 'neutral')] } },
      { t: 'Just stay with her for a while.', tone: 'support', fx: { trust: 3 }, r: { default: [N('You sit together without saying much. After a while she leans her shoulder against yours.')] } },
    ] },
  ] },
  { id: 'hz_together', w: 4, once: true, when: [{ flag: 'hin_with_zo' }], lines: [
    H('It\'s weird, right? Me and Zo. You can say it\'s weird.', 'awkward'),
    H('I still want to hang out with you. You\'re my junior. That\'s a lifetime position.', 'smile'),
    { choice: [
      { t: '"Lifetime position accepted."', tone: 'joke', fx: { trust: 3 }, r: { default: [H('Ehehe. Good. No take-backs.', 'grin')] } },
      { t: '"Give me some time, okay?"', tone: 'honest', r: { default: [H('...Of course. Take all the time you need.', 'calm')] } },
    ] },
  ] },
];

// Shown as a "Rival event" notification when the scene starts
export const ZO_EVENT_TITLES = {
  zo_first: 'First Encounter', zo_first_alt: 'First Encounter', zo_familiar: 'The Familiar Face', zo_quiet: 'A Quiet Conversation',
  zo_invite: 'Unexpected Invitation', zo_seat: 'The Empty Seat', zo_afterschool: 'After-School Encounter', zo_promise: 'A Small Promise',
  zo_promise_kept: 'Promise Kept', zo_unspoken: 'The Unspoken Feeling', zo_jealousy: 'A Moment of Jealousy', zo_awkward: 'The Awkward Encounter',
  zo_choice: 'A Difficult Choice', zo_honest: 'The Honest Conversation', zo_dream: 'Her Dream', zo_turning: 'The Turning Point',
  zo_confession: 'The Rival\'s Confession', zo_final: 'The Final Decision', zo_tests: 'Exam Results', zo_festival: 'Festival Night', zo_newyear: 'Hatsumode',
};
