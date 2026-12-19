// Shared M2 prototype components. Query parameters preserve language, filters and saved items.

const params = new URLSearchParams(location.search)
const LANG = params.get('lang') === 'es' ? 'es' : 'en'
window.concept = 'G'
document.documentElement.lang = LANG
const say = (en, es) => (LANG === 'es' ? es : en)
const T = {
  nav: { en: 'Main', es: 'Principal' },
  resources: { en: 'Resources', es: 'Recursos' },
  events: { en: 'Events', es: 'Eventos' },
  areas: { en: 'Areas', es: 'Áreas' },
  home: { en: 'Kids Do Vegas home', es: 'Inicio de Kids Do Vegas' },
  switchTo: { en: 'Español', es: 'English' },
  switchToDesc: { en: 'Leer esta página en español', es: 'Read this page in English' },
  about: { en: 'About', es: 'Acerca de' },
  contact: { en: 'Contact', es: 'Contacto' },
  footerLine: {
    en: 'Kids Do Vegas is free and ad-free. Information comes from public sources, so always confirm with the provider.',
    es: 'Kids Do Vegas es gratis y sin anuncios. La información viene de fuentes públicas, así que siempre confírmela con el proveedor.',
  },
  free: { en: 'Free', es: 'Gratis' },
  valleyWide: { en: 'Valley-wide', es: 'Todo el valle' },
  serves: { en: 'Serves the whole Las Vegas Valley', es: 'Atiende a todo el valle de Las Vegas' },
  nLocations: { en: (n) => `${n} locations`, es: (n) => `${n} ubicaciones` },
  allAges: { en: 'All ages', es: 'Todas las edades' },
  ages: { en: (a, b) => `Ages ${a}–${b}`, es: (a, b) => `De ${a} a ${b} años` },
  automatic: { en: 'Automatically translated', es: 'Traducido automáticamente' },
  notTranslated: { en: 'Not yet translated', es: 'Aún no traducido' },
  lastChecked: { en: (d) => `Last checked ${d}`, es: (d) => `Revisado por última vez el ${d}` },
  directions: { en: 'Directions', es: 'Cómo llegar' },
}
const t = (key, ...args) => {
  const v = T[key][LANG]
  return typeof v === 'function' ? v(...args) : v
}

/** Text of a Listing field in the current language, with the lang it is actually in. */
function field(listing, name) {
  const value = listing[name]
  if (!value) return null
  if (LANG === 'es' && value.es && listing.translation !== 'none')
    return { text: value.es, lang: 'es' }
  return { text: value.en, lang: 'en' }
}
const tr = (obj) => obj[LANG] ?? obj.en

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  )
const category = (slug) => CATEGORIES.find((c) => c.slug === slug)
const area = (slug) => AREAS.find((a) => a.slug === slug)

function formatDate(iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Date(iso + 'T12:00:00').toLocaleDateString(LANG === 'es' ? 'es-US' : 'en-US', opts)
}
function ageLabel([min, max]) {
  return min === 0 && max === 18 ? t('allAges') : t('ages', min, max)
}

window.wave = function (color) {
  return `<svg aria-hidden="true" viewBox="0 0 1440 48" preserveAspectRatio="none" class="wave"><path fill="${color}" d="M0 24c120 18 240 24 360 14S600 6 720 10s240 30 360 30 240-22 360-26v34H0z"/></svg>`
}

const defaultLayout = 'B'
const layout = ['A', 'B', 'C'].includes(params.get('variant'))
  ? params.get('variant')
  : defaultLayout
const pageName = location.pathname.split('/').pop() || 'index.html'
const saved = new Set((params.get('saved') || '').split(',').filter(Boolean))
function link(page, change = {}, keep = false) {
  const q = new URLSearchParams(keep ? params : undefined)
  const defaults = {
    lang: LANG === 'es' ? 'es' : null,
    variant: layout === defaultLayout ? null : layout,
    saved: [...saved].join(','),
  }
  for (const [k, v] of Object.entries({ ...defaults, ...change })) {
    q.delete(k)
    for (const x of [].concat(v)) if (x != null && x !== '') q.append(k, x)
  }
  return page + (q.size ? '?' + q : '')
}
const selfWith = (changes) => link(pageName, changes, true)
const dir = (changes = {}) => link('directory.html', { r: null, report: null, ...changes }, true)
const catArt = (slug) => art(categoriesArt[slug][0])
const tint = (slug) => categoriesArt[slug][1]
const sample = say(
  'Prototype · Sample listings and illustrative photos',
  'Prototipo · Datos de ejemplo y fotos ilustrativas',
)
const systemLabel = say('Design system', 'Sistema de diseño')
const photos = {
  library: 'img/1481627834876-b7833e8f5570.jpg',
  park: 'img/1502086223501-7ea6ecd79368.jpg',
  books: 'img/1503676260728-1c00da094a0b.jpg',
  paint: 'img/1541961017774-22349e4a1262.jpg',
  pool: '../mojave/1530549387789-4c1017266635.jpg',
  play: '../mojave/1575783970733-1aaedde1db74.jpg',
  blocks: '../mojave/1541692641319-981cc79ee10a.jpg',
  baby: '../mojave/1472162072942-cd5147eb3902.jpg',
  museum: '../mojave/1516627145497-ae6968895b74.jpg',
  canyon: '../mojave/1500530855697-b586d89ba3ee.jpg',
  arts: '../mojave/1513364776144-60967b0f800f.jpg',
  kid: '../mojave/1503454537195-1dcabb73ffb9.jpg',
}
const photoKeys = {
  'library-district-branches': 'library',
  'discovery-childrens-museum': 'museum',
  'cornerstone-park': 'park',
  'pavilion-center-pool': 'pool',
  'teen-makerspace': 'arts',
  'online-tutoring': 'books',
  'springs-preserve': 'kid',
  'red-rock-scenic-drive': 'canyon',
  'desert-breeze-indoor-playground': 'blocks',
  'winchester-dondero-cultural-center': 'paint',
  'craig-ranch-splash-pad': 'play',
  'boulder-city-pool': 'pool',
}
const eventPhotos = ['baby', 'blocks', 'library', 'books', 'kid', 'museum']
const visual = (r, photo = photoKeys[r.slug]) =>
  photo
    ? `<img src="${photos[photo]}" alt="">`
    : `<div class="illustration" style="background:${tint(r.category)}">${catArt(r.category)}</div>`
const savedLabel = say('Saved', 'Guardados')
const wordmark = `<a class="logo" href="../mojave/index.html">${sunMark}Kids Do Vegas</a>`
function header() {
  return `<header class="wrap top">${wordmark}<nav aria-label="${t('nav')}"><a href="../mojave/index.html#results">${t('events')}</a><a href="${link('directory.html')}" ${['resource.html', 'directory.html'].includes(pageName) ? 'aria-current="page"' : ''}>${t('resources')}</a><a href="${link('directory.html')}#areas">${t('areas')}</a></nav><div class="tools"><a lang="${say('es', 'en')}" href="${selfWith({ lang: say('es', null) })}">${t('switchTo')}</a><button class="pill" data-library aria-label="${savedLabel}">${icon('heart')}<span>${savedLabel}</span><small id="total"></small></button></div></header>`
}
window.hero = function (title, body = '') {
  return `<div class="hero"><div class="copy"><h1>${title}</h1>${body}</div>${canyonScene()}</div>`
}
const titleWith = (name, title) => `<div class="title">${wildlife(name)}<h2>${title}</h2></div>`
window.tiles = function () {
  return `<div class="tiles">${CATEGORIES.map((c) => `<a style="background:${tint(c.slug)}" href="${dir({ category: c.slug, page: null })}#results">${catArt(c.slug)}${tr(c.name)}</a>`).join('')}</div>`
}
window.areaLinks = function () {
  return `<section class="wrap section centered" id="areas">${titleWith('jackrabbit', say('Explore by area', 'Explora por área'))}<div class="row">${AREAS.map((a) => `<a class="pill gold" href="${dir({ area: a.slug, page: null })}#results">${icon('pin')}${a.name}</a>`).join('')}</div></section>`
}
const local = (r, k) => {
  const v = field(r, k)
  return v ? `<span lang="${v.lang}">${esc(v.text)}</span>` : ''
}
const translationNote = (r) =>
  LANG === 'es' && r.translation !== 'edited'
    ? `<span class="note">${t(r.translation === 'automatic' ? 'automatic' : 'notTranslated')}</span>`
    : ''
const place = (r) =>
  r.locations.length === 0
    ? t('valleyWide')
    : r.locations.length > 1
      ? t('nLocations', r.locations.length)
      : area(r.locations[0].area).name
function tags(r) {
  const price = field(r, 'priceNote')?.text.match(/^\$[0-9]+(?:\.[0-9]{2})?/)?.[0]
  return `<div class="tags"><span>${ageLabel(r.ages)}</span><span class="${r.free ? 'free' : 'paid'}">${r.free ? t('free') : price || say('Paid', 'Con costo')}</span></div>`
}
const heart = (id, label) =>
  `<button type="button" data-save="${id}" class="heart" aria-pressed="${saved.has(id)}" aria-label="${say('Save', 'Guardar')} ${esc(label)}">${icon('heart')}</button>`
function resourceCard(r) {
  return `<article class="listing"><a href="${link('resource.html', { r: r.slug, report: null }, true)}"><div class="media">${visual(r)}</div><div class="caption"><small>${tr(category(r.category).name)}</small><h3>${local(r, 'title')}</h3><div class="place">${icon('pin')}${place(r)}</div>${tags(r)}${translationNote(r)}</div></a>${heart(r.slug, field(r, 'title').text)}</article>`
}
function eventCard(e) {
  const i = EVENTS.indexOf(e)
  return `<article class="listing event"><div class="media">${visual(null, eventPhotos[i])}<time class="stamp" datetime="${e.date}">${formatDate(e.date, { weekday: 'short' })}<b>${formatDate(e.date, { day: 'numeric' })}</b>${formatDate(e.date, { month: 'short' })}</time></div><div class="caption"><h3>${local(e, 'title')}</h3><small>${tr(e.time)} · ${e.location}</small>${tags(e)}${e.untranslated ? translationNote({ translation: 'none' }) : ''}</div>${heart('e' + i, tr(e.title))}</article>`
}
function fillSaved() {
  const content = [
    ...RESOURCES.filter((r) => saved.has(r.slug)).map(resourceCard),
    ...EVENTS.filter((_, i) => saved.has('e' + i)).map(eventCard),
  ]
  document.querySelector('#total').textContent = content.length || ''
  document.querySelector('dialog .grid').innerHTML =
    content.join('') ||
    `<p class="empty">${say('Use a heart to save a resource or event.', 'Usa el corazón para guardar un recurso o evento.')}</p>`
}
window.mount = function (content, variants = []) {
  const change = (n) => selfWith({ variant: 'ABC'[('ABC'.indexOf(layout) + n + 3) % 3] })
  const bar = variants.length
    ? `<aside class="switcher" aria-label="${say('Prototype layouts', 'Diseños del prototipo')}"><a aria-label="${say('Previous layout', 'Diseño anterior')}" href="${change(-1)}">←</a><span>${layout} · ${variants['ABC'.indexOf(layout)]}</span><a aria-label="${say('Next layout', 'Diseño siguiente')}" href="${change(1)}">→</a></aside>`
    : ''
  document.body.classList.add('layout-' + layout)
  document.getElementById('app').innerHTML =
    header() +
    '<main>' +
    content +
    `</main><footer><div class="wrap"><nav><a href="${link('index.html')}">${say('Prototypes', 'Prototipos')}</a><a href="${link('design-system.html')}">${systemLabel}</a><a href="${link('directory.html')}">${t('resources')}</a><a href="${link('resource.html')}">${say('Resource detail', 'Ficha de recurso')}</a></nav><p>${t('footerLine')}</p><small>${sample}</small></div></footer>${bar}<dialog aria-labelledby="saved"><form method="dialog"><button class="pill" aria-label="${say('Close', 'Cerrar')}">${icon('close')}</button></form><h2 id="saved">${savedLabel}</h2><div class="grid"></div></dialog>`
  fillSaved()
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  if (variants.length)
    document.addEventListener('keydown', (e) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.closest('input,select,textarea,dialog,[contenteditable]')
      )
        return
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        location.href = change(e.key === 'ArrowRight' ? 1 : -1)
      }
    })
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-library]')) document.querySelector('dialog').showModal()
    const b = e.target.closest('[data-save]')
    if (!b) return
    const id = b.dataset.save
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    document
      .querySelectorAll('[data-save]')
      .forEach((el) => el.setAttribute('aria-pressed', saved.has(el.dataset.save)))
    const list = [...saved].join(',')
    document.querySelectorAll('a[href*=".html"]:not([href^="../"])').forEach((a) => {
      const url = new URL(a.href)
      if (list) url.searchParams.set('saved', list)
      else url.searchParams.delete('saved')
      a.href = url.href
    })
    document.querySelectorAll('input[name=saved]').forEach((input) => (input.value = list))
    history.replaceState(null, '', selfWith({ saved: list }) + location.hash)
    fillSaved()
  })
}
