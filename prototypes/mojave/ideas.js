const params = new URLSearchParams(location.search)
const concepts = ['A', 'B', 'C', 'D', 'F', 'G', 'E']
let concept = concepts.includes(params.get('variant')) ? params.get('variant') : 'G'
const localsPage = (v) => ['D', 'E', 'F', 'G'].includes(v)
let variant = localsPage(concept) ? 'D' : concept
let category = -1,
  query = '',
  day = variant === 'D' ? -2 : 0,
  savedOnly = false,
  free = false
const saved = new Set()
const categories = [
  'Outdoors',
  'Arts & crafts',
  'Storytime',
  'Indoor play',
  'Swimming',
  'Playgrounds',
]
const colors = ['#52b788', '#ff7849', '#a78bdf', '#ffcb45', '#55c4e8', '#ff9972']
const dates = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const items = [
  [
    'Little artists studio',
    'Winchester Cultural Center',
    1,
    '1503454537195-1dcabb73ffb9',
    0,
    '10 AM',
    '3–8',
    true,
    'Try finger painting and printmaking together. Wear clothes that can get messy.',
  ],
  [
    'Red Rock family walk',
    'Red Rock Canyon',
    0,
    '1500530855697-b586d89ba3ee',
    1,
    '9 AM',
    '5+',
    false,
    'Look for lizards and learn to spot animal tracks on a guided desert walk.',
  ],
  [
    'Baby storytime',
    'Summerlin Library',
    2,
    '1472162072942-cd5147eb3902',
    0,
    '11 AM',
    '0–2',
    true,
    'Join a librarian for songs, rhymes and board books for little ones and their grown-ups.',
  ],
  [
    'Build & play club',
    'Clark County Library',
    3,
    '1541692641319-981cc79ee10a',
    0,
    '2 PM',
    '5–12',
    true,
    'Team up to build a neighborhood out of colorful blocks. All materials provided.',
  ],
  [
    'Open swim',
    'Pavilion Center Pool',
    4,
    '1530549387789-4c1017266635',
    2,
    '1 PM',
    '6+',
    false,
    'Spend an afternoon in the pool together during open swim.',
  ],
  [
    'Playground meetup',
    'Cornerstone Park',
    5,
    '1575783970733-1aaedde1db74',
    3,
    '10 AM',
    '2–6',
    true,
    'Meet other families at the slides and stay for a picnic.',
  ],
  [
    'Watercolor workshop',
    'Teen Makerspace',
    1,
    '1513364776144-60967b0f800f',
    4,
    '4 PM',
    '12–18',
    true,
    'Paint a desert sunset and take home a handmade postcard.',
  ],
  [
    'Tiny photographers',
    'Discovery Children’s Museum',
    3,
    '1516627145497-ae6968895b74',
    5,
    '3 PM',
    '4–8',
    false,
    'Explore light, color and shapes through a camera lens.',
  ],
  [
    'Sunset stroll',
    'Red Rock Canyon',
    0,
    '1500530855697-b586d89ba3ee',
    6,
    '4 PM',
    '5+',
    true,
    'Watch the canyon change color on a short family walk.',
  ],
].map(([name, place, cat, file, date, time, age, isFree, detail], id) => ({
  id,
  name,
  place,
  cat,
  file,
  date,
  time,
  age,
  isFree,
  detail,
}))
const photo = (o) => `<img src="${o.file}.jpg" alt="">`
const when = (o) => `${dates[o.date]}, Dec ${19 + o.date} · ${o.time}`
const save = (o) =>
  `<button class="heart" aria-label="Save ${o.name}" aria-pressed="${saved.has(o.id)}" data-save="${o.id}">${icon('heart', saved.has(o.id) ? '#ff7849' : 'none')}</button>`
const header = () =>
  `<header><div class="wrap"><button class="logo" data-reset>${sunMark}Kids Do Vegas</button><nav>${variant === 'D' ? '<button data-jump="results">Events</button><button data-jump="resources">Resources</button><button data-jump="areas">Areas</button>' : '<button data-reset>Explore</button><button data-variant="B">Events</button><button data-variant="C">Categories</button>'}</nav><button class="saved" data-saved>${icon('heart')} Saved${saved.size ? ' (' + saved.size + ')' : ''}</button></div></header>`
const search = () =>
  `<form role="search">${icon('search')}<input type="search" aria-label="Search activities and places" placeholder="Activities or places"><button>Search</button></form>`
const cats = () =>
  `<div class="cats">${categories.map((c, i) => `<button style="--color:${colors[i]}" data-cat="${i}" aria-pressed="${category === i}"><span>${art(i)}</span>${c}</button>`).join('')}</div>`
const panel = () =>
  `<section id="results"><div class="heading"><h2></h2><button data-free>Free only</button></div><div id="list"></div></section>`
const VariantA = () =>
  `<section class="hero"><div class="scene"><img src="tortoise.svg" alt=""></div><div class="intro"><h1>What’s fun in Vegas?</h1><p>Find things to do with kids across the valley.</p>${search()}</div></section><div class="wrap">${cats()}${panel()}</div>`
const VariantB = () =>
  `<section class="feature"><div class="wrap"><div><strong>WEEKEND PICK &nbsp; ✦ &nbsp; FREE</strong><h1>Little artists <br>studio</h1><p>Saturday, Dec 19 · 10 AM</p><button class="action" data-open="0">See event ${icon('arrow')}</button></div><div class="portrait">${photo(items[0])}<img class="buddy" src="tortoise.svg" alt=""></div></div></section><div class="wrap planner"><aside><h2>December 2026</h2><div class="dates">${dates.map((d, i) => `<button data-day="${i}">${d}<b>${19 + i}</b></button>`).join('')}</div>${search()}</aside>${panel()}</div>`
const VariantC = () =>
  `<div class="wrap guide"><aside><h1>Pick your <br>adventure</h1>${cats()}<img src="tortoise.svg" alt=""></aside><div>${search()}${panel()}</div></div>`
const dialog = document.querySelector('dialog')
function results() {
  const match = items.filter(
    (o) =>
      (variant !== 'D' || fits(o)) &&
      (!free || o.isFree) &&
      (!savedOnly || saved.has(o.id)) &&
      (category < 0 || category === o.cat) &&
      (variant !== 'B' || savedOnly || o.date === day) &&
      [o.name, o.place, categories[o.cat]].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  document.querySelector('.heading h2').textContent = savedOnly
    ? 'Saved activities'
    : query
      ? 'Search results'
      : category >= 0
        ? categories[category]
        : variant === 'B'
          ? dates[day] + ', December ' + (19 + day)
          : variant === 'A'
            ? 'Coming up in Vegas'
            : 'Explore Las Vegas'
  if (variant === 'D') {
    updateLocals()
    match.sort((a, b) => a.date - b.date)
  }
  document.querySelector('[data-free]').setAttribute('aria-pressed', free)
  document
    .querySelectorAll('[data-day]')
    .forEach((b) => b.setAttribute('aria-pressed', !savedOnly && +b.dataset.day === day))
  document
    .querySelectorAll('[data-cat]')
    .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.cat === category))
  document.querySelector('#list').innerHTML =
    match
      .map((o) =>
        variant === 'D'
          ? eventCard(o)
          : `<article><button class="card" data-open="${o.id}">${photo(o)}<span><strong>${when(o)}${o.isFree ? ' · Free' : ''}</strong><b>${o.name}</b><small>${o.place} · Ages ${o.age}</small></span></button>${save(o)}</article>`,
      )
      .join('') ||
    `<div class="empty">${variant === 'D' ? wildlife('tortoise') : '<img src="tortoise.svg" alt="">'}<p>${savedOnly && !saved.size ? 'Tap a heart to save an activity.' : 'No matches here. Try another day or activity.'}</p><button class="action" data-reset>Explore all</button></div>`
}
function reset() {
  query = ''
  category = -1
  free = savedOnly = false
  age = -1
  area = ''
  day = variant === 'D' ? -2 : 0
}
function render() {
  document.body.className =
    concept === 'E' ? 'D straight' : variant === 'D' ? 'D characters' : variant
  document.body.classList.toggle('no-outlines', concept === 'G' && params.get('outlines') === 'off')
  document.body.classList.toggle(
    'thin-outlines',
    concept === 'G' && !['off', 'original'].includes(params.get('outlines')),
  )
  document.querySelector('#app').innerHTML =
    header() +
    '<main>' +
    { A: VariantA, B: VariantB, C: VariantC, D: VariantD }[variant]() +
    '</main><footer>Kids Do Vegas · Sample events and illustrative photos</footer>'
  document.querySelector('input').value = query
  document.querySelector('#switcher').innerHTML =
    `<button aria-label="Previous concept" data-step="-1">${icon('arrow')}</button><span aria-live="polite">${concept} · ${{ A: 'Canyon search', B: 'Week planner', C: 'Activity guide', D: '1 · Desert dash', F: '2 · Little buddies', G: window.hares[Number(params.get('hare') ?? 2) - 1]?.name ?? 'Desert hare', E: 'Straight edges' }[concept]}</span>${concept === 'G' ? '<a href="tortoises.html">Tortoises</a>' : ''}<button aria-label="Next concept" data-step="1">${icon('arrow')}</button>`
  results()
}
function change(v) {
  const compareLocals = variant === 'D' && v !== concept && localsPage(v)
  concept = v
  variant = localsPage(v) ? 'D' : v
  if (!compareLocals) reset()
  params.set('variant', v)
  history.replaceState(null, '', '?' + params)
  render()
  if (!compareLocals) window.scrollTo(0, 0)
}
const cycle = (n) =>
  change(concepts[(concepts.indexOf(concept) + n + concepts.length) % concepts.length])
function reveal() {
  results()
  document.querySelector('#results').scrollIntoView({ block: 'start' })
}
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (variant === 'D') {
    reset()
    day = -1
  }
  query = document.querySelector('input').value.trim()
  category = -1
  savedOnly = false
  reveal()
})
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.target.matches('input,textarea,select') || e.target.isContentEditable) return
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault()
    cycle(e.key === 'ArrowRight' ? 1 : -1)
  }
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (d.step) cycle(+d.step)
  if (d.variant) change(d.variant)
  if ('reset' in d) change(variant === 'D' ? concept : 'A')
  if ('saved' in d) {
    const showSaved = !savedOnly
    reset()
    savedOnly = showSaved
    render()
    reveal()
  }
  if ('free' in d) {
    if (variant === 'D') savedOnly = false
    free = !free
    results()
  }
  if (d.cat) {
    category = category === +d.cat ? -1 : +d.cat
    document.querySelector('input').value = query = ''
    savedOnly = false
    reveal()
  }
  if (d.day) {
    day = +d.day
    savedOnly = false
    results()
  }
  if (d.save) {
    const id = +d.save
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    b.setAttribute('aria-pressed', saved.has(id))
    b.querySelector('svg').setAttribute('fill', saved.has(id) ? '#ff7849' : 'none')
    document.querySelector('header').outerHTML = header()
    if (dialog.open || savedOnly) results()
  }
  if (d.open) {
    const o = items[+d.open]
    dialog.innerHTML = `${photo(o)}<button class="close" data-close aria-label="Close">${icon('close')}</button>${save(o)}<section><strong>${when(o)} · ${o.isFree ? 'Free' : 'Paid admission'}</strong><h2>${o.name}</h2><b>${o.place} · Ages ${o.age}</b><p>${o.detail}</p><small>Sample event · Illustrative photo</small></section>`
    dialog.showModal()
  }
  if ('close' in d) dialog.close()
})
render()
