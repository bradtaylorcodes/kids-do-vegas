// Names for the color tokens in app.css. The values come from the stylesheet, so @theme stays
// the single source for the swatches and contrast checks.
const tokens = getComputedStyle(document.documentElement)
const color = (name) => tokens.getPropertyValue('--color-' + name).trim().toUpperCase()
const named = (entries) =>
  Object.fromEntries(
    Object.entries(entries).map(([key, [label, token]]) => [key, [label, color(token)]]),
  )
const palette = named({
  ink: ['Midnight Desert', 'ink'],
  paper: ['Warm Ivory', 'paper'],
  gold: ['Mojave Sunshine', 'gold'],
  sky: ['Desert Sky', 'sky'],
  leaf: ['Cactus Green', 'leaf'],
  purple: ['Twilight Purple', 'purple'],
  sunset: ['Desert Sunset', 'sunset'],
  rock: ['Red Rock', 'rock'],
  sand: ['Desert Sand', 'sand'],
  turquoise: ['Hero turquoise', 'turquoise'],
  brown: ['Warm brown', 'brown'],
})
const uiColors = named({
  muted: ['Secondary text', 'muted'],
  error: ['Error text', 'error'],
  focus: ['Focus', 'focus'],
  age: ['Age tag', 'age'],
  free: ['Free tag', 'free'],
})
// Each Category's drawing (an index into art.js) and tile color class.
window.categoriesArt = {
  'parks-playgrounds': [5, 'bg-tile-green'],
  libraries: [2, 'bg-tile-blue'],
  'museums-attractions': [6, 'bg-tile-orange'],
  'indoor-play': [3, 'bg-tile-purple'],
  'sports-swim': [4, 'bg-tile-blue'],
  'music-arts': [1, 'bg-gold'],
  healthcare: [9, 'bg-tile-pink'],
  'family-assistance': [8, 'bg-tile-green'],
  'childcare-education': [7, 'bg-gold'],
}
const tileColor = (slug) => color(categoriesArt[slug][1].slice(3))
