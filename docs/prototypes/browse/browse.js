const $ = (selector) => document.querySelector(selector)
const art = (icon) => `<img src="../../../public/art/${icon}.svg" alt="">`
const modes = ['A · Categories', 'B · Shortcuts', 'C · Hybrid']
const directories = ['Things to Do', 'Calendar', 'Family Resources']
const groups = {
  'Outdoor fun': ['Parks', 'Pools'],
  'Arts & learning': ['Museums', 'Libraries', 'Art classes'],
  'Indoor play': ['Play spaces', 'Trampoline parks'],
}
const heat = 'Beat the Heat'
const toddler = 'Free indoor toddler fun'
const splash = 'Splash pads'
const picks = [splash, toddler, heat]
const looks = {
  'Outdoor fun': ['park', 'green'],
  'Arts & learning': ['museum', 'purple'],
  'Indoor play': ['blocks', 'pink'],
  [splash]: ['swim', 'blue'],
  [toddler]: ['blocks', 'pink'],
  Museums: ['museum', 'purple'],
  [heat]: ['sun', 'gold'],
  Parks: ['park', 'green'],
  Libraries: ['library', 'orange'],
  Indoor: ['education', 'blue'],
  Free: ['jackrabbit', 'green'],
}
// Sample dates, amenities and prices are illustrative. A listing can belong to both directories.
const listings = [
  [
    'Discovery Children’s Museum',
    'Downtown',
    'Place',
    'museum',
    ['Museums', 'Play spaces'],
    '$18',
    'All ages',
    'Indoor',
  ],
  [
    'Reunion Trails Park',
    'Henderson',
    'Place',
    'park',
    ['Parks'],
    'Free',
    'All ages',
    'Outdoor',
    true,
  ],
  [
    'Toddler Storytime',
    'Tue, Jun 9 · 10 am · Windmill Library',
    'Event',
    'library',
    ['Libraries'],
    'Free',
    'Ages 1–3',
    'Indoor',
  ],
  [
    'Little Artists Studio',
    'Summerlin',
    'Place',
    'arts',
    ['Art classes', 'Play spaces'],
    '$12',
    'Ages 2–5',
    'Indoor',
  ],
  [
    'Centennial Hills Park',
    'Northwest',
    'Place',
    'park',
    ['Parks'],
    'Free',
    'All ages',
    'Outdoor',
    true,
  ],
  [
    'Nevada State Museum',
    'Springs Preserve',
    'Place',
    'museum',
    ['Museums'],
    '$10',
    'Ages 5+',
    'Indoor',
  ],
  [
    'Windmill Library',
    'Southwest',
    'Place',
    'library',
    ['Libraries'],
    'Free',
    'All ages',
    'Indoor',
    false,
    true,
  ],
  [
    'Family Swim',
    'Thu, Jun 11 · 4 pm · Henderson',
    'Event',
    'swim',
    ['Pools'],
    '$3',
    'All ages',
    'Outdoor',
  ],
  [
    'Desert Breeze Park',
    'Spring Valley',
    'Place',
    'park',
    ['Parks'],
    'Free',
    'All ages',
    'Outdoor',
  ],
  ['Jump Club', 'Paradise', 'Place', 'blocks', ['Trampoline parks'], '$16', 'Ages 5+', 'Indoor'],
  [
    'Make a Mini Museum',
    'Sat, Jun 13 · 11 am · Downtown',
    'Event',
    'arts',
    ['Museums', 'Art classes'],
    'Free',
    'Ages 5+',
    'Indoor',
  ],
  [
    'Library Homework Help',
    'Windmill Library',
    'Service',
    'education',
    ['Libraries'],
    'Free',
    'Ages 6+',
    'Indoor',
    false,
    true,
  ],
].map(([name, where, kind, icon, categories, cost, age, setting, pad, resource]) => ({
  name,
  where,
  kind,
  icon,
  categories,
  cost,
  age,
  setting,
  pad,
  resource,
  tags: [
    ...categories,
    setting,
    kind,
    ...(pad ? [splash] : []),
    ...(cost === 'Free' ? ['Free'] : []),
    ...(['All ages', 'Ages 1–3', 'Ages 2–5'].includes(age) ? ['Toddlers'] : []),
    ...(setting === 'Indoor' || pad || categories.includes('Pools') ? [heat] : []),
  ],
}))
const facets = {
  Cost: ['Free'],
  Setting: ['Indoor', 'Outdoor'],
  Age: ['Toddlers'],
  Amenities: [splash],
  Summer: [heat],
}
let mode = 0
let directory = 0
let parentCategory = ''
let filters = []
const category = (label) => Object.values(groups).flat().includes(label)
const preset = (label) => (label === toddler ? ['Free', 'Indoor', 'Toddlers'] : [label])
const selected = (label) =>
  label === parentCategory || preset(label).every((tag) => filters.includes(tag))
// A shortcut starts a new search. A filter refines the current search.
const currentPick = (label) =>
  !parentCategory && filters.length === preset(label).length && selected(label)
function button(label, action, pressed, content = label) {
  return `<button data-action="${action}" data-label="${label}" aria-pressed="${pressed}">${content}</button>`
}
const chip = (label) => button(label, 'toggle', selected(label))
function tiles(labels, action) {
  return `<div class="tiles">${labels
    .map((label) => {
      const [icon, color] = looks[label]
      return button(
        label,
        action,
        action === 'pick' ? currentPick(label) : selected(label),
        `<span class="${color}">${art(icon)}${label}</span>`,
      )
    })
    .join('')}</div>`
}
function browse() {
  if (directory !== 0) return ''
  if (mode === 1)
    return `<h2>What sounds good?</h2>${tiles([...picks.slice(0, 2), 'Museums', heat, 'Parks', 'Indoor', 'Libraries', 'Free'], 'pick')}`
  const quick =
    mode === 2
      ? `<div class="quick"><strong>Summer picks</strong>${picks.map((label) => button(label, 'pick', currentPick(label), art(looks[label][0]) + label)).join('')}</div>`
      : ''
  return `${quick}<h2>Browse by category</h2>${tiles(Object.keys(groups), 'group')}
 ${parentCategory ? `<div class="children">${groups[parentCategory].map(chip).join('')}</div>` : ''}`
}
function matches(item) {
  if (directory === 0 && item.kind === 'Service') return false
  if (directory === 1 && item.kind !== 'Event') return false
  if (directory === 2 && !item.resource) return false
  return (
    (!parentCategory || item.categories.some((c) => groups[parentCategory].includes(c))) &&
    filters.every((tag) => item.tags.includes(tag))
  )
}
function card(item) {
  const { icon, name, where, kind, categories, cost, age, setting, pad } = item
  return `<article><div class="row">${art(icon)}<strong>${kind} · ${categories.join(' / ')}</strong></div>
 <h3>${name}</h3><p>${where}</p>
 <footer><span class="${cost === 'Free' ? 'free' : ''}">${cost}</span>${age} · ${setting}${pad ? ' · Splash pad' : ''}</footer></article>`
}
function render() {
  const focus = document.activeElement.dataset
  $('#modes').innerHTML = modes.map((label, i) => button(label, 'mode', i === mode)).join('')
  $('nav').innerHTML = directories
    .map((label, i) => button(label, 'directory', i === directory))
    .join('')
  $('h1').textContent = directories[directory]
  $('#browse').innerHTML = browse()
  const options = directory === 0 && mode !== 1 ? facets : { ...groups, ...facets }
  $('#options').innerHTML = Object.entries(options)
    .map(([title, labels]) => `<div><strong>${title}</strong>${labels.map(chip).join('')}</div>`)
    .join('')
  const active = [...(parentCategory ? [parentCategory] : []), ...filters]
  const results = listings.filter(matches)
  $('summary').textContent =
    `Filters · ${results.length} ${results.length === 1 ? 'match' : 'matches'}`
  $('#show').textContent = results.length ? 'Show results' : 'See choices'
  $('#results h2').textContent = `${results.length} ${results.length === 1 ? 'result' : 'results'}`
  $('#reset').hidden = !active.length
  $('#active').innerHTML =
    active.map((label) => button(label, 'remove', true, label + ' ×')).join('') +
    (filters.includes(heat)
      ? '<p>Beat the Heat includes indoor activities, pools and parks with splash pads.</p>'
      : '')
  $('#cards').innerHTML =
    results.map(card).join('') ||
    '<p>Nothing matches all your choices. Remove a filter or reset to see more.</p>'
  if (focus.action)
    ($(`[data-action="${focus.action}"][data-label="${focus.label}"]`) || $('#results')).focus({
      preventScroll: true,
    })
}
function reset() {
  parentCategory = ''
  filters = []
  $('#filters').open = false
}
document.addEventListener('click', (event) => {
  const target = event.target.closest('button')
  if (!target) return
  const { action, label } = target.dataset
  if (target.id === 'show') {
    showResults()
    return
  }
  if (action === 'mode' || action === 'directory' || target.id === 'reset') {
    reset()
    if (action === 'mode') mode = modes.indexOf(label)
    if (action === 'directory') directory = directories.indexOf(label)
  } else if (action === 'group' || label === parentCategory) {
    parentCategory = parentCategory === label ? '' : label
    filters = filters.filter((tag) => !category(tag))
  } else if (action === 'pick') {
    const clear = currentPick(label)
    reset()
    if (!clear) filters = preset(label)
  } else if (selected(label)) {
    filters = filters.filter((tag) => tag !== label)
  } else {
    if (category(label)) filters = filters.filter((tag) => !category(tag))
    if (['Indoor', 'Outdoor'].includes(label))
      filters = filters.filter((tag) => !['Indoor', 'Outdoor'].includes(tag))
    filters.push(label)
  }
  render()
  if (target.id === 'reset') window.scrollTo(0, 0)
  if (action === 'pick' && filters.length && window.innerWidth <= 700) showResults()
})
function showResults() {
  $('#filters').open = false
  $('#results').focus({ preventScroll: true })
  $('#results').scrollIntoView()
}
render()
