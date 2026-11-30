// Items, gifts and outfits. `gift` = Hinode's reaction tier: love / like / neutral / dislike
export const ITEMS = {
  daifuku:      { name: 'Strawberry Daifuku', price: 350,  shop: ['wagashi'], gift: 'love', pref: 'food', desc: 'Soft mochi wrapped around a whole strawberry.' },
  ramune:       { name: 'Ramune',             price: 150,  shop: ['konbini', 'festival', 'cafeteria'], gift: 'like', pref: 'drink', desc: 'Fizzy soda with a marble stopper.' },
  cosmos:       { name: 'Cosmos Bouquet',     price: 1200, shop: ['shotengai'], seasons: ['autumn'], gift: 'love', pref: 'flower', desc: 'Pink and white cosmos, tied with string.' },
  roses:        { name: 'Red Roses',          price: 2500, shop: ['shotengai'], gift: 'neutral', desc: 'Very romantic. Maybe a little cliché.' },
  film_roll:    { name: 'Film Roll (36exp)',  price: 1400, shop: ['bookstore'], gift: 'love', pref: 'hobby', desc: 'Colour negative film for an old camera.' },
  star_map:     { name: 'Star Map Poster',    price: 1800, shop: ['bookstore'], gift: 'love', pref: 'stars', desc: 'A glow-in-the-dark map of the night sky.' },
  horror_dvd:   { name: 'B-Movie Horror DVD', price: 900,  shop: ['bookstore'], gift: 'like', pref: 'movies', desc: '"Attack of the Killer Tanuki 3".' },
  chocolate:    { name: 'Fancy Chocolates',   price: 1500, shop: ['konbini', 'shotengai'], gift: 'like', desc: 'A small box of truffles.' },
  black_coffee: { name: 'Canned Black Coffee',price: 130,  shop: ['konbini'], gift: 'dislike', pref: 'dislike', desc: 'Bitter. Very bitter.' },
  cat_plush:    { name: 'Cat Plushie',        price: 0,    shop: [], gift: 'love', desc: 'Won from the crane game. Smug little face.' },
  ribbon:       { name: 'Satin Hair Ribbon',  price: 2200, shop: ['shotengai'], gift: 'like', giftStage3: 'love', desc: 'White satin. It would suit her.' },
  melon_pan:    { name: 'Melon Pan',          price: 180,  shop: ['konbini', 'cafeteria'], gift: 'neutral', desc: 'Sweet bread with a crunchy top.' },
  hand_warmer:  { name: 'Hand Warmers',       price: 300,  shop: ['konbini'], seasons: ['winter'], gift: 'like', desc: 'For cold mornings at the station.' },
  // Non-gift items
  promise_ring: { name: 'Promise Ring',       price: 30000,shop: ['shotengai'], gift: null, key: true, minStage: 3, desc: 'A simple silver band. A promise you mean to keep.' },
  camera:       { name: 'Used Film Camera',   price: 9000, shop: ['bookstore'], gift: null, key: true, desc: 'Lets you practise photography at the riverside and park.' },
  study_guide:  { name: 'Study Guide',        price: 2400, shop: ['bookstore'], gift: null, use: { int: 6 }, desc: 'Read once: +6 Intelligence.' },
  art_book:     { name: 'Art Technique Book', price: 2400, shop: ['bookstore'], gift: null, use: { cre: 6 }, desc: 'Read once: +6 Creativity.' },
  energy_drink: { name: 'Energy Drink',       price: 400,  shop: ['konbini', 'cafeteria'], gift: null, use: { energy: 25 }, desc: '+25 Energy. Don\'t make a habit of it.' },
  lucky_charm:  { name: 'Lucky Charm',        price: 800,  shop: ['shrine'], gift: null, key: true, desc: 'Daily opportunities appear a little more often.' },
  // Outfits (permanent charm bonus while owned)
  outfit_casual:{ name: 'Stylish Casual Outfit', price: 7000, shop: ['shotengai'], gift: null, outfit: 4, desc: 'Permanent +4 Charm.' },
  outfit_retro: { name: 'Retro Jacket',       price: 12000,shop: [], gift: null, outfit: 6, desc: 'Permanent +6 Charm. (New Game+ unlock)' },
  yukata:       { name: 'Yukata',             price: 6000, shop: ['shotengai'], seasons: ['summer'], gift: null, outfit: 2, desc: 'For festivals. +2 Charm, and Hinode will notice.' },
};

export const GIFT_AP = { love: 30, like: 16, neutral: 5, dislike: -18 };
export const GIFT_TRUST = { love: 3, like: 1, neutral: 0, dislike: -2 };
