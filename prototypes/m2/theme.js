// Single palette for the live components and the contrast specimens.
const palette = {
  ink: ['Midnight Desert', '#252D49'],
  paper: ['Warm Ivory', '#FFFAF0'],
  gold: ['Mojave Sunshine', '#FFCB45'],
  sky: ['Desert Sky', '#55C4E8'],
  leaf: ['Cactus Green', '#52B788'],
  purple: ['Twilight Purple', '#A78BDF'],
  sunset: ['Desert Sunset', '#FF7849'],
  rock: ['Red Rock', '#C75B39'],
  sand: ['Desert Sand', '#F6E3C5'],
  turquoise: ['Hero turquoise', '#59D6DF'],
  brown: ['Warm brown', '#80422C'],
}
const uiColors = {
  muted: ['Secondary text', '#4F5366'],
  error: ['Error text', '#972622'],
  focus: ['Focus', '#57268A'],
  age: ['Age tag', '#DAC8FC'],
  free: ['Free tag', '#A9EAC8'],
}
for (const [name, [, hex]] of Object.entries({ ...palette, ...uiColors }))
  document.documentElement.style.setProperty('--' + name, hex)
window.categoriesArt = {
  'parks-playgrounds': [5, '#83d9ac'],
  libraries: [2, '#80dafa'],
  'museums-attractions': [6, '#ff9b75'],
  'indoor-play': [3, '#bfabea'],
  'sports-swim': [4, '#80dafa'],
  'music-arts': [1, '#ffcb45'],
  healthcare: [9, '#ffb3ae'],
  'family-assistance': [8, '#83d9ac'],
  'childcare-education': [7, '#ffcb45'],
}
