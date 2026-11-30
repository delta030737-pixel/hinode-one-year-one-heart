// Activity definitions. Pure data: logic lives in activities.js / game.js.
// energy: positive = cost, negative = restores. money: negative = cost, positive = earnings.
export const ACTIVITIES = [
  // ---- Home
  { id: 'study_home',   loc: 'home', name: 'Study at Desk',  desc: 'Work through problem sets.', energy: 14, stats: { int: 3 }, mood: -2, tag: 'study' },
  { id: 'rest',         loc: 'home', name: 'Rest',           desc: 'Lie on the futon and recharge.', energy: -32, mood: 6, tag: 'rest' },
  { id: 'read_manga',   loc: 'home', name: 'Read Manga',     desc: 'Escape into a good story.', energy: 3, stats: { cre: 1 }, mood: 7, tag: 'relax' },
  { id: 'workout_home', loc: 'home', name: 'Home Workout',   desc: 'Push-ups, sit-ups, regret.', energy: 15, stats: { fit: 2, con: 1 }, mood: -1, tag: 'exercise' },
  { id: 'guitar',       loc: 'home', name: 'Practise Guitar',desc: 'Your old acoustic, slightly out of tune.', energy: 10, stats: { cre: 3 }, mood: 2, tag: 'art' },
  { id: 'groom',        loc: 'home', name: 'Improve Appearance', desc: 'Skincare, hair, ironing your shirt.', energy: 6, stats: { cha: 2 }, mood: 2, tag: 'groom' },
  { id: 'phone',        loc: 'home', name: 'Call Hinode',    desc: 'Hear her voice before bed.', energy: 3, slots: [2], req: { stageMin: 2 }, special: 'phone', tag: 'hinode' },

  // ---- Classroom (school days)
  { id: 'class_focus', classDay: true,  loc: 'classroom', name: 'Focus in Class', desc: 'Take careful notes.', energy: 10, stats: { int: 3 }, tag: 'school' },
  { id: 'class_pe', classDay: true,     loc: 'classroom', name: 'Go All-out in P.E.', desc: 'Today is relay day.', energy: 16, stats: { fit: 3 }, slots: [1], tag: 'school' },
  { id: 'class_art', classDay: true,    loc: 'classroom', name: 'Art Elective', desc: 'Still-life of a sad apple.', energy: 9, stats: { cre: 3 }, slots: [1], tag: 'school' },
  { id: 'class_social', classDay: true, loc: 'classroom', name: 'Chat with Classmates', desc: 'Catch up on gossip.', energy: 7, stats: { cha: 2 }, rep: 2, mood: 3, tag: 'social' },
  { id: 'class_present', classDay: true,loc: 'classroom', name: 'Volunteer an Answer', desc: 'Raise your hand. Everyone looks.', energy: 10, stats: { con: 3, int: 1 }, req: { stats: { int: 15 } }, rep: 1, tag: 'school' },
  { id: 'class_nap', classDay: true,    loc: 'classroom', name: 'Doze Off',       desc: 'The teacher\'s voice is so soothing...', energy: -16, rep: -2, mood: 3, tag: 'rest' },

  // ---- Library / Rooftop / Track / Club
  { id: 'lib_study',    loc: 'library', name: 'Study Hard',     desc: 'Exam prep in silence.', energy: 16, stats: { int: 4 }, mood: -2, tag: 'study' },
  { id: 'lib_read',     loc: 'library', name: 'Read Novels',    desc: 'Classic literature and the odd mystery.', energy: 7, stats: { int: 1, cre: 2 }, mood: 3, tag: 'study' },
  { id: 'roof_lunch',   loc: 'rooftop', name: 'Eat Lunch Outside', desc: 'Yakisoba bread in the wind.', energy: -12, money: -300, mood: 5, slots: [1], tag: 'rest' },
  { id: 'roof_dream',   loc: 'rooftop', name: 'Daydream',       desc: 'Watch the clouds drift over town.', energy: 3, stats: { cre: 2 }, mood: 6, tag: 'relax' },
  { id: 'run_track',    loc: 'schoolyard', name: 'Run Laps',    desc: 'Lap after lap after lap.', energy: 20, stats: { fit: 4 }, mood: 1, tag: 'exercise' },
  { id: 'sports_club',  loc: 'schoolyard', name: 'Join Track Practice', desc: 'Train with the track club.', energy: 22, stats: { fit: 3, con: 2 }, rep: 1, slots: [2], req: { stats: { fit: 20 } }, tag: 'exercise' },
  { id: 'club_help',    loc: 'clubroom', name: 'Help in the Darkroom', desc: 'Hang negatives, mix chemicals.', energy: 9, stats: { cre: 2, int: 1 }, tag: 'art' },

  // ---- School: open Mon–Sat (lessons only on term weekdays)
  { id: 'class_clean',  loc: 'classroom', classDay: true, name: 'Cleaning Duty', desc: 'Desks back, floors swept, board wiped.', energy: 8, stats: { con: 1 }, rep: 3, slots: [1], tag: 'school' },
  { id: 'supp_lesson',  loc: 'classroom', noClass: true, name: 'Supplementary Lessons', desc: 'Extra classes for anyone who shows up.', energy: 14, stats: { int: 4 }, mood: -1, tag: 'study' },
  { id: 'self_study',   loc: 'classroom', noClass: true, name: 'Self-study', desc: 'An empty classroom all to yourself.', energy: 10, stats: { int: 3, cre: 1 }, tag: 'study' },
  { id: 'greet',        loc: 'entrance', name: 'Greet Everyone', desc: '"Good morning!" to anyone who walks in.', energy: 4, stats: { cha: 2 }, rep: 2, mood: 2, slots: [0], tag: 'social' },
  { id: 'locker',       loc: 'entrance', name: 'Check Your Shoe Locker', desc: 'Sometimes there\'s more than shoes in there.', energy: 0, special: 'locker', noSlot: true, cooldown: 1, tag: 'explore' },
  { id: 'walk_home',    loc: 'entrance', name: 'Wait by the Gate', desc: 'Hang around after school. Maybe someone will walk home with you.', energy: 2, mood: 2, slots: [2], tag: 'relax' },
  { id: 'cafe_lunch',   loc: 'cafeteria', name: 'Cafeteria Lunch', desc: 'Curry rice set, ¥400. Unbeatable.', energy: -14, money: -400, mood: 5, slots: [1], tag: 'rest' },
  { id: 'lunch_chat',   loc: 'cafeteria', name: 'Lunch with Classmates', desc: 'Gossip over bento boxes.', energy: -6, stats: { cha: 2 }, rep: 2, mood: 3, slots: [1], tag: 'social' },
  { id: 'school_store', loc: 'cafeteria', name: 'School Store', desc: 'Bread, drinks and snacks.', energy: 0, special: 'shop', noSlot: true, tag: 'shop' },
  { id: 'lib_committee',loc: 'library', name: 'Library Committee Duty', desc: 'Stamp due dates, reshelve returns.', energy: 8, stats: { int: 2 }, rep: 3, tag: 'volunteer' },
  { id: 'roof_speech',  loc: 'rooftop', name: 'Practise a Speech', desc: 'Shout your speech at the sky. The sky doesn\'t judge.', energy: 8, stats: { con: 3 }, tag: 'school' },
  { id: 'pickup_soccer',loc: 'schoolyard', name: 'Pickup Soccer', desc: 'Jackets for goalposts.', energy: 18, stats: { fit: 3, cha: 1 }, mood: 3, slots: [1, 2], tag: 'exercise' },
  { id: 'photo_club',   loc: 'clubroom', name: 'Photo Club Activity', desc: 'Critique prints, plan shoots, argue about film stocks.', energy: 10, stats: { cre: 3, con: 1 }, mood: 2, tag: 'art' },
  { id: 'piano',        loc: 'music', name: 'Practise Piano', desc: 'Scales first. Then the fun stuff.', energy: 10, stats: { cre: 3, con: 1 }, tag: 'art' },
  { id: 'choir',        loc: 'music', name: 'Sing with the Choir', desc: 'Harmonies echo down the corridor.', energy: 10, stats: { cha: 2, con: 2 }, mood: 3, slots: [2], tag: 'art' },
  { id: 'basketball',   loc: 'gym', name: 'Basketball', desc: 'Three-on-three. You will be fouled.', energy: 18, stats: { fit: 3, con: 1 }, mood: 2, tag: 'exercise' },
  { id: 'volleyball',   loc: 'gym', name: 'Volleyball with Classmates', desc: 'More laughing than scoring.', energy: 16, stats: { fit: 2, cha: 2 }, mood: 3, tag: 'exercise' },
  { id: 'stretch',      loc: 'gym', name: 'Stretch & Light Training', desc: 'Easy on the body, good for the mind.', energy: 7, stats: { fit: 2 }, mood: 2, tag: 'exercise' },
  { id: 'nurse_rest',   loc: 'infirmary', name: 'Rest in the Nurse\'s Office', desc: '"Ten minutes," says the nurse. It\'s never ten minutes.', energy: -26, mood: 3, tag: 'rest' },
  { id: 'nurse_help',   loc: 'infirmary', name: 'Help the School Nurse', desc: 'Restock bandages, fold sheets.', energy: 6, stats: { int: 1, cha: 1 }, rep: 2, tag: 'volunteer' },

  // ---- Town
  { id: 'shop',         loc: 'shotengai', name: 'Browse Shops', desc: 'Florist, boutique, accessory shop.', energy: 2, special: 'shop', noSlot: true, tag: 'shop' },
  { id: 'salon',        loc: 'shotengai', name: 'Hair Salon',   desc: 'A proper haircut.', energy: 4, money: -3000, stats: { cha: 5 }, mood: 6, cooldown: 7, tag: 'groom' },
  { id: 'explore',      loc: 'shotengai', name: 'Explore Town', desc: 'Wander back alleys. Who knows what you\'ll find?', energy: 8, stats: { con: 1 }, mood: 3, special: 'explore', tag: 'explore' },
  { id: 'wagashi_shop', loc: 'wagashi', name: 'Buy Sweets',    desc: 'The glass case is full of seasonal wagashi.', energy: 1, special: 'shop', noSlot: true, tag: 'shop' },
  { id: 'wagashi_help', loc: 'wagashi', name: 'Help Out at the Shop', desc: 'Mrs. Kurosaki could use an extra pair of hands.', energy: 14, money: 1500, stats: { cha: 1, con: 1 }, rep: 2, req: { flag: 'knows_shop' }, tag: 'job', family: 1 },
  { id: 'job_cafe',     loc: 'cafe', name: 'Part-time Shift', desc: 'Take orders, carry trays, smile.', energy: 22, money: 2200, stats: { cha: 2 }, mood: -2, minigame: 'orders', tag: 'job' },
  { id: 'parfait',      loc: 'cafe', name: 'Treat Yourself',  desc: 'The famous Hoshizora parfait.', energy: -5, money: -800, mood: 11, tag: 'relax' },
  { id: 'konbini_shop', loc: 'konbini', name: 'Shop',          desc: 'Snacks, drinks, essentials.', energy: 0, special: 'shop', noSlot: true, tag: 'shop' },
  { id: 'night_shift',  loc: 'konbini', name: 'Night Shift',   desc: 'Stock shelves until midnight. Pays well.', energy: 30, money: 3000, mood: -5, slots: [2], tag: 'job' },
  { id: 'book_shop',    loc: 'bookstore', name: 'Buy Books & Supplies', desc: 'Study guides, film, posters.', energy: 1, special: 'shop', noSlot: true, tag: 'shop' },
  { id: 'browse_books', loc: 'bookstore', name: 'Browse',      desc: 'Read standing up until the owner coughs.', energy: 5, stats: { int: 2, cre: 1 }, tag: 'study' },
  { id: 'rhythm',       loc: 'arcade', name: 'Rhythm Game',    desc: '"Beat Sakura DX". Hit the notes!', energy: 10, money: -300, stats: { cre: 2, con: 1 }, mood: 4, minigame: 'rhythm', tag: 'arcade' },
  { id: 'crane',        loc: 'arcade', name: 'Crane Game',     desc: '¥500 for three tries at a smug cat plushie.', energy: 3, money: -500, mood: 2, special: 'crane', tag: 'arcade' },
  { id: 'fighting',     loc: 'arcade', name: 'Fighting Game',  desc: 'Get bodied by a middle-schooler.', energy: 6, money: -200, stats: { con: 2 }, mood: 3, tag: 'arcade' },
  { id: 'trip_city',    loc: 'station', name: 'Day Trip to the City', desc: 'Department stores and big-city energy.', energy: 18, money: -3500, stats: { cha: 3, cre: 2, con: 2 }, mood: 12, slots: [0, 1], req: { free: true }, tag: 'trip' },
  { id: 'trip_beach',   loc: 'station', name: 'Trip to the Beach', desc: 'Sand, sea and a sunburn.', energy: 20, money: -2500, stats: { fit: 3, con: 1 }, mood: 14, slots: [0, 1], req: { free: true, season: 'summer' }, tag: 'trip' },

  // ---- Outdoors
  { id: 'jog_park',     loc: 'park', name: 'Jog',              desc: 'Loops around the pond.', energy: 14, stats: { fit: 3 }, mood: 2, tag: 'exercise' },
  { id: 'sketch',       loc: 'park', name: 'Sketch',           desc: 'Draw the old ginkgo tree.', energy: 8, stats: { cre: 3 }, mood: 2, tag: 'art' },
  { id: 'cats',         loc: 'park', name: 'Feed the Stray Cats', desc: 'They tolerate you. Barely.', energy: 2, money: -150, mood: 8, special: 'cats', tag: 'relax' },
  { id: 'photo_park',   loc: 'park', name: 'Photography',      desc: 'Practise with your film camera.', energy: 8, stats: { cre: 4 }, money: -100, req: { item: 'camera' }, tag: 'art' },
  { id: 'run_river',    loc: 'riverside', name: 'Run the Embankment', desc: 'Long, flat, windy.', energy: 18, stats: { fit: 4 }, mood: 2, tag: 'exercise' },
  { id: 'sunset',       loc: 'riverside', name: 'Watch the Sunset', desc: 'The trains glow orange on the bridge.', energy: 1, stats: { con: 1 }, mood: 10, slots: [2], tag: 'relax' },
  { id: 'photo_river',  loc: 'riverside', name: 'Photography', desc: 'Long exposures of the iron bridge.', energy: 8, stats: { cre: 4 }, money: -100, req: { item: 'camera' }, tag: 'art' },
  { id: 'pray',         loc: 'shrine', name: 'Pray',           desc: 'Clap twice, bow, make a wish.', energy: 3, money: -100, stats: { con: 2 }, mood: 4, tag: 'shrine' },
  { id: 'omikuji',      loc: 'shrine', name: 'Draw a Fortune', desc: 'Omikuji: ¥100 for a glimpse of fate.', energy: 1, money: -100, special: 'omikuji', tag: 'shrine' },
  { id: 'volunteer',    loc: 'shrine', name: 'Volunteer',      desc: 'Sweep the grounds for the priest.', energy: 12, stats: { con: 1 }, rep: 4, mood: 3, req: { free: true }, tag: 'volunteer' },
  { id: 'stargaze',     loc: 'observatory', name: 'Stargaze',  desc: 'Map constellations through the broken dome.', energy: 4, stats: { cre: 3, int: 2 }, mood: 9, tag: 'relax' },
  { id: 'festival_stalls', loc: 'festival', name: 'Enjoy the Stalls', desc: 'Takoyaki, goldfish scooping, ring toss.', energy: 6, money: -1000, mood: 12, stats: { cha: 1 }, tag: 'festival' },
];
export const ACT_BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));
