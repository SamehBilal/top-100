// The 10 categories. `color` is the card/hero colour (white text sits on it),
// taken from the original Top 100 artwork and deepened where needed for contrast.
export const CATEGORIES = [
  { id: 'movies',      name: 'Movies',      singular: 'movie',      icon: 'film',     color: '#16191d', tagline: 'The top 100 Egyptian films of all time',        blurb: 'From golden-age classics to modern blockbusters.' },
  { id: 'series',      name: 'Series',      singular: 'series',     icon: 'tv',       color: '#2b2b2e', tagline: 'The top 100 Egyptian TV series',                blurb: 'The Ramadan hits and the shows everyone still quotes.' },
  { id: 'music',       name: 'Music',       singular: 'song',       icon: 'music',    color: '#7d4589', tagline: 'Explore the top 100 songs in Egypt',            blurb: 'Tarab legends, pop anthems and the new wave.' },
  { id: 'books',       name: 'Books',       singular: 'book',       icon: 'book',     color: '#a8703d', tagline: 'The top 100 books by Egyptian writers',         blurb: 'Novels and classics that shaped Arabic literature.' },
  { id: 'places',      name: 'Places',      singular: 'place',      icon: 'pin',      color: '#454545', tagline: 'The top 100 places to visit in Egypt',          blurb: 'Pyramids, temples, oases, reefs and old Cairo lanes.' },
  { id: 'restaurants', name: 'Restaurants', singular: 'restaurant', icon: 'utensils', color: '#c5620a', tagline: 'Hungry? Find a restaurant from our top 100',    blurb: 'Koshary kings, seafood legends and modern kitchens.' },
  { id: 'cafes',       name: 'Cafés',       singular: 'café',       icon: 'coffee',   color: '#23313e', tagline: 'The top 100 cafés in Egypt',                    blurb: 'Historic coffeehouses and today’s favourite brews.' },
  { id: 'drinks',      name: 'Drinks',      singular: 'drink',      icon: 'cup',      color: '#5f8f2b', tagline: 'The top 100 drinks loved in Egypt',             blurb: 'Asab, karkadeh, sobia and everything in between.' },
  { id: 'mobiles',     name: 'Mobiles',     singular: 'phone',      icon: 'phone',    color: '#16898a', tagline: 'Choosing your next phone has never been easier', blurb: 'The smartphones Egypt is buying and loving.' },
  { id: 'apps',        name: 'Apps',        singular: 'app',        icon: 'apps',     color: '#1769b3', tagline: 'The top 100 apps used in Egypt',                blurb: 'Payments, delivery, rides and everything daily.' },
];

export const byId = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
