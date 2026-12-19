// Shared M2 prototype components. Query parameters preserve language, filters and saved items.

const params = new URLSearchParams(location.search)
const LANG = params.get('lang') === 'es' ? 'es' : 'en'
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
  lastChecked: { en: (d) => `Last verified ${d}`, es: (d) => `Verificado por última vez el ${d}` },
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

// Shared class lists. Each is a complete set of Tailwind utilities so the build can find them.
const WRAP = 'mx-auto w-[92%] sm:w-[min(1160px,91%)]'
const SECTION = 'py-7 sm:py-10'
const ROW = 'flex flex-wrap items-center gap-3'
const PILL =
  'inline-flex items-center justify-center gap-1.75 rounded-pill border-2 border-ink text-base leading-[1.2] font-heavy no-underline hover:shadow-press [&_svg]:w-5'
const BUTTON = `${PILL} min-h-11.5 bg-white px-4.5 py-2`
const PRIMARY = `${PILL} min-h-11.5 bg-ink px-4.5 py-2 text-paper`
const GOLD = `${PILL} min-h-11.5 bg-gold px-4.5 py-2`
const SELECTED = 'has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus'
const CHECK = `${PILL} relative min-h-11.5 cursor-pointer bg-sand px-4.5 py-2 ${SELECTED}`
const CHECK_INPUT = 'absolute inset-0 m-0 size-full cursor-pointer opacity-0'
const FREE_CHECK = `${PILL} min-h-12 cursor-pointer bg-white px-1.75 py-0 sm:px-4.5 sm:py-2 ${SELECTED} [&_input]:size-4.5 [&_input]:accent-paper [&_input]:focus-visible:outline-none`
const FIELD_BOX = 'w-full min-h-12 rounded-field border-2 border-ink bg-white px-3.25 py-2.25 text-base'
const FIELD = `block ${FIELD_BOX}`
// Selects and disclosure summaries tighten their padding on phones.
const SELECT = `${FIELD} max-sm:p-2`
const SUMMARY = `${SELECT} hover:shadow-press`
const CONTROL_LABEL = 'text-sm font-heavy sm:text-label'
const LIST_GRID = 'grid grid-cols-2 gap-x-2.5 gap-y-4.5 sm:gap-x-4.5 sm:gap-y-6 md:grid-cols-3 lg:grid-cols-4'
const TILE =
  'flex flex-col items-center gap-1.25 rounded-card border-2 border-ink px-1 py-2 text-center font-display text-[17px] leading-[1.15] font-semibold tracking-display text-balance no-underline shadow-tile hover:shadow-press max-sm:last:col-span-full max-sm:last:flex-row sm:gap-3.5 sm:p-3 sm:text-xl lg:flex-row lg:px-4.5 lg:text-left [&_svg]:w-14'
const TAP = 'inline-flex min-h-11 items-center'
const CAPTION_SMALL = 'text-xs font-meta text-muted sm:text-label'
const NOTE = 'inline-block rounded-tag bg-gold px-2.75 py-1 text-sm leading-[1.35] font-heavy'
const LINE_ROW = 'border-t-2 border-line py-4'

window.wave = function (color, top = false) {
  return `<svg aria-hidden="true" viewBox="0 0 1440 48" preserveAspectRatio="none" class="absolute left-0 block h-9 w-full ${top ? '-top-px rotate-180' : '-bottom-px'}"><path fill="${color}" d="M0 24c120 18 240 24 360 14S600 6 720 10s240 30 360 30 240-22 360-26v34H0z"/></svg>`
}

const pageName = location.pathname.split('/').pop() || 'index.html'
const saved = new Set((params.get('saved') || '').split(',').filter(Boolean))
function link(page, change = {}, keep = false) {
  const q = new URLSearchParams(keep ? params : undefined)
  const defaults = {
    lang: LANG === 'es' ? 'es' : null,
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
window.systemLabel = say('Design system', 'Sistema de diseño')
const photos = {
  library: 'img/1481627834876-b7833e8f5570.jpg',
  park: 'img/1502086223501-7ea6ecd79368.jpg',
  books: 'img/1503676260728-1c00da094a0b.jpg',
  paint: 'img/1541961017774-22349e4a1262.jpg',
  pool: 'img/1530549387789-4c1017266635.jpg',
  play: 'img/1575783970733-1aaedde1db74.jpg',
  blocks: 'img/1541692641319-981cc79ee10a.jpg',
  baby: 'img/1472162072942-cd5147eb3902.jpg',
  museum: 'img/1516627145497-ae6968895b74.jpg',
  canyon: 'img/1500530855697-b586d89ba3ee.jpg',
  arts: 'img/1513364776144-60967b0f800f.jpg',
  kid: 'img/1503454537195-1dcabb73ffb9.jpg',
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
const FILL = 'absolute inset-0 size-full rounded-[inherit] object-cover'
const visual = (r, photo = photoKeys[r.slug]) =>
  photo
    ? `<img class="${FILL} block" src="${photos[photo]}" alt="">`
    : `<div class="${FILL} grid place-items-center ${tint(r.category)} [&_svg]:h-[70%] [&_svg]:w-[40%]">${catArt(r.category)}</div>`
const savedLabel = say('Saved', 'Guardados')
const wordmark = `<a class="flex flex-nowrap items-center gap-1 font-display text-[18px] leading-[1.04] font-semibold tracking-logo text-balance no-underline xs:text-[22px] sm:gap-2 sm:text-[25px] lg:text-[30px] [&_svg]:w-7 [&_svg]:-rotate-10 xs:[&_svg]:w-8.5 sm:[&_svg]:w-11.75" href="${link('index.html')}">${sunMark}Kids Do Vegas</a>`
const navLink = `${TAP} no-underline decoration-brown decoration-4 underline-offset-7 hover:underline aria-[current=page]:underline`
function header() {
  return `<header class="${WRAP} flex min-h-20.5 flex-wrap items-center justify-between gap-1.5 pt-2.5 md:pt-0 lg:gap-3">${wordmark}<nav class="order-3 flex w-full flex-wrap items-center justify-evenly gap-1.5 text-label xs:gap-3.75 sm:text-body md:order-none md:w-auto md:justify-normal lg:gap-8" aria-label="${t('nav')}"><a class="${navLink}" href="${link('directory.html')}" ${['resource.html', 'directory.html'].includes(pageName) ? 'aria-current="page"' : ''}>${t('resources')}</a><a class="${navLink}" href="${link('resource.html')}#upcoming">${t('events')}</a><a class="${navLink}" href="${link('directory.html')}#areas">${t('areas')}</a></nav><div class="flex flex-wrap items-center gap-1.25 xs:gap-2 lg:gap-4.5"><a class="${TAP} text-xs xs:text-sm sm:text-body" lang="${say('es', 'en')}" href="${selfWith({ lang: say('es', null) })}">${t('switchTo')}</a><button class="${PILL} min-h-11.5 bg-white px-1.75 py-0 xs:px-2.5 md:px-4.5 md:py-2 max-[380px]:has-[#total:not(:empty)]:gap-0.5" data-library aria-label="${savedLabel}">${icon('heart')}<span class="hidden md:inline">${savedLabel}</span><small class="empty:hidden" id="total"></small></button></div></header>`
}
window.hero = function (title, subtitle = '') {
  return `<div class="relative isolate flex flex-col overflow-hidden bg-turquoise text-center md:block md:h-[clamp(306px,25vw,420px)]"><div class="m-auto w-[93%] pt-5 md:w-[55%] md:pt-[clamp(26px,3vw,56px)] xl:w-[min(51%,720px)]"><h1 class="max-[380px]:text-[32px] md:max-xl:text-[clamp(32px,4vw,40px)]">${title}</h1>${subtitle ? `<p class="mx-auto my-3 max-w-[36ch] text-lead md:max-w-[40ch]">${subtitle}</p>` : ''}</div>${canyonScene()}</div>`
}
// Section heading with a character. Areas use the jackrabbit, which is drawn smaller.
const TITLE = 'mb-5 flex flex-nowrap items-center gap-2.5 sm:gap-3'
const titleArt = (name) =>
  wildlife(name, name === 'jackrabbit' ? 'block w-12.5 sm:w-16' : 'block w-18 sm:w-23.5')
const titleWith = (name, title, extra = '') =>
  `<div class="${TITLE} ${extra}">${titleArt(name)}<h2>${title}</h2></div>`
window.tiles = function () {
  return `<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">${CATEGORIES.map((c) => `<a class="${TILE} ${tint(c.slug)}" href="${dir({ category: c.slug, page: null })}#results">${catArt(c.slug)}${tr(c.name)}</a>`).join('')}</div>`
}
window.areaLinks = function () {
  return `<section class="${WRAP} ${SECTION} text-center" id="areas">${titleWith('jackrabbit', say('Explore by area', 'Explora por área'), 'justify-center')}<div class="${ROW} justify-center">${AREAS.map((a) => `<a class="${GOLD}" href="${dir({ area: a.slug, page: null })}#results">${icon('pin')}${a.name}</a>`).join('')}</div></section>`
}
const local = (r, k) => {
  const v = field(r, k)
  return v ? `<span lang="${v.lang}">${esc(v.text)}</span>` : ''
}
const translationNote = (r, extra = 'mt-2.5') =>
  LANG === 'es' && r.translation !== 'edited'
    ? `<span class="${NOTE} ${extra}">${t(r.translation === 'automatic' ? 'automatic' : 'notTranslated')}</span>`
    : ''
const place = (r) =>
  r.locations.length === 0
    ? t('valleyWide')
    : r.locations.length > 1
      ? t('nLocations', r.locations.length)
      : area(r.locations[0].area).name
const TAG = 'inline-block rounded-tag px-1.75 py-1 text-xs leading-[1.35] font-heavy sm:px-2.75 sm:text-sm'
function tags(r, extra = 'mt-3.5') {
  const price = field(r, 'priceNote')?.text.match(/^\$[0-9]+(?:\.[0-9]{2})?/)?.[0]
  return `<div class="flex flex-wrap items-center gap-1.5 ${extra}"><span class="${TAG} bg-age">${ageLabel(r.ages)}</span><span class="${TAG} ${r.free ? 'bg-free' : 'bg-gold'}">${r.free ? t('free') : price || say('Paid', 'Con costo')}</span></div>`
}
const HEART =
  'absolute inline-flex items-center justify-center rounded-pill bg-white p-0 text-base leading-[1.2] font-heavy shadow-heart hover:scale-106 focus-visible:shadow-[0_0_0_7px_white] aria-pressed:[&_svg]:fill-ink'
const heart = (id, label, large = false) =>
  `<button type="button" data-save="${id}" class="${HEART} ${large ? 'top-4.5 right-4.5 size-12.5' : 'top-1.25 right-1.25 min-h-11 w-11 sm:top-2.5 sm:right-2.5'}" aria-pressed="${saved.has(id)}" aria-label="${say('Save', 'Guardar')} ${esc(label)}">${icon('heart')}</button>`
const LISTING =
  'relative rounded-card bg-white shadow-card transition-[translate] duration-180 ease-[ease] hover:-translate-y-1 motion-reduce:transition-none'
const MEDIA = 'relative aspect-[1.12] rounded-t-[19px] sm:aspect-[1.55] sm:rounded-t-card'
const CAPTION = 'p-2.5 sm:px-4.25 sm:pt-3.75 sm:pb-4.75'
const CARD_TITLE = 'mt-1.25 mb-2.25 max-sm:text-lg'
function resourceCard(r) {
  return `<article class="${LISTING}"><a class="block h-full rounded-[inherit] no-underline" href="${link('resource.html', { r: r.slug, report: null }, true)}"><div class="${MEDIA}">${visual(r)}</div><div class="${CAPTION}"><small class="${CAPTION_SMALL}">${tr(category(r.category).name)}</small><h3 class="${CARD_TITLE}">${local(r, 'title')}</h3><div class="flex flex-nowrap items-center gap-1 text-xs font-meta text-muted sm:text-label [&_svg]:w-4.25">${icon('pin')}${place(r)}</div>${tags(r)}${translationNote(r)}</div></a>${heart(r.slug, field(r, 'title').text)}</article>`
}
function eventCard(e) {
  const i = EVENTS.indexOf(e)
  return `<article class="${LISTING}"><div class="${MEDIA}">${visual(null, eventPhotos[i])}<time class="absolute top-1.25 left-1.25 -rotate-7 rounded-stamp border-3 border-white bg-gold px-1.75 py-1 text-center text-[11px] leading-[1.12] font-black uppercase sm:top-2.5 sm:left-2.5 sm:px-2.5 sm:py-1.5 sm:text-xs" datetime="${e.date}">${formatDate(e.date, { weekday: 'short' })}<b class="block font-display text-[19px] leading-[1.04] font-semibold tracking-display text-balance sm:text-2xl">${formatDate(e.date, { day: 'numeric' })}</b>${formatDate(e.date, { month: 'short' })}</time></div><div class="${CAPTION}"><h3 class="${CARD_TITLE}">${local(e, 'title')}</h3><small class="${CAPTION_SMALL}">${tr(e.time)} · ${e.location}</small>${tags(e)}${e.untranslated ? translationNote({ translation: 'none' }) : ''}</div>${heart('e' + i, tr(e.title))}</article>`
}
function fillSaved() {
  const content = [
    ...RESOURCES.filter((r) => saved.has(r.slug)).map(resourceCard),
    ...EVENTS.filter((_, i) => saved.has('e' + i)).map(eventCard),
  ]
  document.querySelector('#total').textContent = content.length || ''
  document.querySelector('#saved-grid').innerHTML =
    content.join('') ||
    `<p class="col-span-full py-8 text-center">${say('Use a heart to save a resource or event.', 'Usa el corazón para guardar un recurso o evento.')}</p>`
}
const DIALOG = 'm-auto w-[min(90%,780px)] rounded-panel bg-paper p-6 text-inherit backdrop:bg-[#252d4999]'
const closeButton = `<form class="float-right" method="dialog"><button class="${BUTTON}" aria-label="${say('Close', 'Cerrar')}">${icon('close')}</button></form>`
function footer() {
  return `<footer class="bg-ink py-6 text-center text-white [&_:focus-visible]:outline-gold"><div class="${WRAP}">
 <nav class="flex flex-wrap items-center justify-center gap-2.5 sm:gap-5.5" aria-label="${say('Footer', 'Pie de página')}">
 <a class="${TAP}" href="#about" data-about>${t('about')}</a>
 <a class="${TAP}" href="mailto:hello@kidsdovegas.com">${t('contact')}</a>
 </nav>
 <p class="mx-auto my-2.5 max-w-[66ch]">${t('footerLine')}</p>
 <small><a href="${link('index.html')}">${sample}</a></small>
 </div></footer>
 <dialog class="${DIALOG}" id="about" aria-labelledby="about-title">
 ${closeButton}
 <h2 id="about-title">${t('about')}</h2>
 <p>${say('Kids Do Vegas helps families find activities and services across the Las Vegas Valley.', 'Kids Do Vegas ayuda a las familias a encontrar actividades y servicios en todo el valle de Las Vegas.')}</p>
 <a href="mailto:hello@kidsdovegas.com">hello@kidsdovegas.com</a>
 </dialog>`
}
window.mount = function (content) {
  document.getElementById('app').innerHTML =
    header() +
    '<main>' +
    content +
    '</main>' +
    footer() +
    `<dialog class="${DIALOG}" id="library" aria-labelledby="saved">${closeButton}<h2 id="saved">${savedLabel}</h2><div class="clear-both grid grid-cols-[1fr] gap-x-2.5 gap-y-4.5 pt-4.5 sm:grid-cols-2 sm:gap-x-4.5 sm:gap-y-6" id="saved-grid"></div></dialog>`
  fillSaved()
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  document.querySelector('[data-about]').addEventListener('click', (e) => {
    e.preventDefault()
    document.querySelector('#about').showModal()
  })
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-library]')) document.querySelector('#library').showModal()
    const b = e.target.closest('[data-save]')
    if (!b) return
    const id = b.dataset.save
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    document
      .querySelectorAll('[data-save]')
      .forEach((el) => el.setAttribute('aria-pressed', saved.has(el.dataset.save)))
    const list = [...saved].join(',')
    document.querySelectorAll('a[href*=".html"]').forEach((a) => {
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
