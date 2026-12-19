// Shared prototype UI. Pages call render(html) with markup built from these helpers.
// Prototype state lives in the query string (lang, fp, filters) so every view has a URL.

const params = new URLSearchParams(location.search)
const LANG = params.get('lang') === 'es' ? 'es' : 'en'
const FP = ['1', '2', '3'].includes(params.get('fp')) ? params.get('fp') : '1'
document.documentElement.lang = LANG
document.documentElement.classList.add('fp-' + FP)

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
  if (LANG === 'es' && value.es && listing.translation !== 'none') return { text: value.es, lang: 'es' }
  return { text: value.en, lang: 'en' }
}
const tr = (obj) => obj[LANG] ?? obj.en

/** A link to another prototype page that keeps the prototype's language and font choice. */
function href(page, extra = {}) {
  const q = new URLSearchParams()
  if (LANG === 'es') q.set('lang', 'es')
  if (FP !== '1') q.set('fp', FP)
  if (params.get('filters')) q.set('filters', params.get('filters'))
  for (const [k, v] of Object.entries(extra)) {
    for (const item of [].concat(v)) if (item !== undefined && item !== null && item !== '') q.append(k, item)
  }
  const s = q.toString()
  return page + (s ? '?' + s : '')
}
function selfWith(changes) {
  const q = new URLSearchParams(location.search)
  for (const [k, v] of Object.entries(changes)) v === null ? q.delete(k) : q.set(k, v)
  const s = q.toString()
  return location.pathname.split('/').pop() + (s ? '?' + s : '')
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const category = (slug) => CATEGORIES.find((c) => c.slug === slug)
const area = (slug) => AREAS.find((a) => a.slug === slug)
const catColor = (slug) => `var(--color-cat-${category(slug) ? slug : 'fallback'})`

function formatDate(iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Date(iso + 'T12:00:00').toLocaleDateString(LANG === 'es' ? 'es-US' : 'en-US', opts)
}
function ageLabel([min, max]) {
  return min === 0 && max === 18 ? t('allAges') : t('ages', min, max)
}

// ---------- Components ----------

function logo() {
  return `<a href="${href('index.html')}" aria-label="${t('home')}" class="inline-flex items-center gap-2 rounded-chip bg-cream px-3.5 py-2 no-underline text-ink shadow-pill">
    <svg aria-hidden="true" viewBox="0 0 40 40" class="size-8 shrink-0">
      <g stroke="var(--color-sun-500)" stroke-width="3.5" stroke-linecap="round">
        ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="20" y1="3" x2="20" y2="8" transform="rotate(${a} 20 20)"/>`).join('')}
      </g>
      <circle cx="20" cy="20" r="8.5" fill="var(--color-sun-300)" stroke="var(--color-sun-500)" stroke-width="2"/>
    </svg>
    <span class="font-display text-[1.15rem] leading-[0.95] font-semibold">Kids Do<br>Vegas</span>
  </a>`
}

function header(current) {
  const item = (key, page) =>
    `<li><a href="${href(page)}" class="block rounded-chip px-3 py-1.5 font-bold text-ink no-underline hover:bg-sand ${current === key ? 'bg-sand underline decoration-2' : ''}" ${current === key ? 'aria-current="page"' : ''}>${t(key)}</a></li>`
  const other = LANG === 'es' ? 'en' : 'es'
  const switchHref = selfWith({ lang: other === 'es' ? 'es' : null })
  return `<header class="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6">
    ${logo()}
    <a href="${switchHref}" lang="${other}" hreflang="${other}" title="${t('switchToDesc')}" class="order-2 rounded-chip bg-cream px-3.5 py-2 text-small font-bold text-ink no-underline shadow-pill sm:order-3">${t('switchTo')}</a>
    <nav aria-label="${t('nav')}" class="order-3 w-full sm:order-2 sm:ml-auto sm:w-auto">
      <ul class="flex justify-between gap-1 rounded-chip bg-cream p-1 shadow-pill sm:justify-start">
        ${item('resources', 'directory.html')}${item('events', '#')}${item('areas', '#')}
      </ul>
    </nav>
  </header>`
}

function wave(color, flip = false) {
  return `<svg aria-hidden="true" viewBox="0 0 1440 48" preserveAspectRatio="none" class="block h-6 w-full sm:h-10 ${flip ? 'rotate-180' : ''}"><path fill="${color}" d="M0 24c120 18 240 24 360 14S600 6 720 10s240 30 360 30 240-22 360-26v34H0z"/></svg>`
}

/** Short coloured band at the top of an inner page, with art at the side. */
function band({ color, art, title, titleLang, sub, extra = '' }) {
  return `<div class="relative" style="background:${color}">
    ${header(window.CURRENT)}
    <div class="mx-auto flex max-w-6xl items-end gap-4 px-4 pb-4 pt-6 sm:px-6 sm:pt-10">
      <div class="min-w-0 flex-1">
        <h1 class="text-h1 text-ink" ${titleLang ? `lang="${titleLang}"` : ''}>${title}</h1>
        ${sub ? `<p class="mt-2 max-w-2xl text-ink">${sub}</p>` : ''}
        ${extra}
      </div>
      <div class="shrink-0">${art}</div>
    </div>
    ${wave('var(--color-sand)')}
  </div>`
}

function mascot(name, size = 'size-20 sm:size-28') {
  return `<img src="img/${name}.png" alt="" class="${size} rounded-full border-4 border-cream object-cover shadow-card">`
}
function categoryArt(slug, size = 'size-20 sm:size-28', text = 'text-4xl sm:text-6xl') {
  const c = category(slug)
  return `<div aria-hidden="true" class="${size} ${text} grid place-items-center rounded-full border-4 border-cream shadow-card" style="background:${catColor(slug)}">${c ? c.icon : '✨'}</div>`
}

const chipAge = (ages) => `<span class="chip bg-age-bg text-age-fg">${ageLabel(ages)}</span>`
const chipFree = () => `<span class="chip bg-free-bg text-free-fg">${t('free')}</span>`

function translationNote(listing) {
  if (LANG !== 'es' || listing.translation === 'edited') return ''
  const automatic = listing.translation === 'automatic'
  return `<p class="mt-3 inline-flex items-center gap-1.5 rounded-control bg-note-bg px-3 py-1.5 text-small font-bold text-note-fg">
    <span aria-hidden="true">${automatic ? '🌐' : 'ℹ️'}</span>${automatic ? t('automatic') : t('notTranslated')}</p>`
}

function whereLabel(r) {
  if (r.locations.length === 0) return `<span aria-hidden="true">🌵</span> ${t('valleyWide')}`
  if (r.locations.length === 1) return `<span aria-hidden="true">📍</span> ${esc(area(r.locations[0].area).name)}`
  return `<span aria-hidden="true">📍</span> ${t('nLocations', r.locations.length)}`
}

function resourceCard(r) {
  const title = field(r, 'title')
  const c = category(r.category)
  return `<li class="card relative flex gap-3 p-3 transition hover:-translate-y-0.5 sm:gap-4 sm:p-4">
    ${categoryArt(r.category, 'size-16 sm:size-20 border-0 shadow-none', 'text-3xl sm:text-4xl')}
    <div class="min-w-0 flex-1">
      <h3 class="text-h3"><a href="${href('resource.html', { r: r.slug })}" lang="${title.lang}" class="text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:underline">${esc(title.text)}</a></h3>
      <p class="mt-0.5 text-small text-ink-soft">${tr(c.name)} · ${whereLabel(r)}</p>
      <p class="mt-2 flex flex-wrap gap-1.5">${chipAge(r.ages)}${r.free ? chipFree() : ''}</p>
    </div>
  </li>`
}

function eventCard(e) {
  const title = e.untranslated || LANG === 'en' ? { text: e.title.en, lang: 'en' } : { text: e.title.es, lang: 'es' }
  const day = formatDate(e.date, { weekday: 'short' }).replace('.', '')
  const num = formatDate(e.date, { day: 'numeric' })
  const month = formatDate(e.date, { month: 'short' }).replace('.', '')
  return `<li class="card relative flex gap-3 p-3 sm:p-4">
    <div class="grid size-16 shrink-0 -rotate-3 place-items-center rounded-2xl bg-sun-300 text-center font-display leading-none text-ink shadow-pill" aria-hidden="true">
      <span><span class="block text-chip uppercase">${day}</span><span class="block text-2xl">${num}</span><span class="block text-chip uppercase">${month}</span></span>
    </div>
    <div class="min-w-0 flex-1">
      <h3 class="text-h3"><a href="#" lang="${title.lang}" class="text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:underline">${esc(title.text)}</a></h3>
      <p class="mt-0.5 text-small text-ink-soft"><span class="sr-only">${formatDate(e.date, { weekday: 'long', month: 'long', day: 'numeric' })}, </span>${e.time[LANG]} · ${esc(e.location)}</p>
      <p class="mt-2 flex flex-wrap gap-1.5">${chipAge(e.ages)}${e.free ? chipFree() : ''}</p>
    </div>
  </li>`
}

function footer() {
  return `<div class="mt-16">${wave('var(--color-teal-800)')}</div>
  <footer class="-mt-px bg-teal-800 text-white">
    <div class="mx-auto max-w-6xl px-4 pb-10 pt-4 sm:px-6">
      <ul class="flex flex-wrap gap-x-6 gap-y-2 font-bold">
        <li><a class="text-white" href="#">${t('about')}</a></li>
        <li><a class="text-white" href="mailto:hello@kidsdovegas.com">${t('contact')}</a></li>
      </ul>
      <p class="mt-3 max-w-2xl text-small text-white">${t('footerLine')}</p>
    </div>
  </footer>`
}

/** Prototype-only controls: language, font pairing, and page-specific variants. */
function toolbar(extra = '') {
  const btn = (label, url, on) =>
    `<a href="${url}" class="inline-block min-h-6 rounded-md px-2 py-1 no-underline ${on ? 'bg-white text-black' : 'text-white hover:bg-white/20'}">${label}</a>`
  return `<aside aria-label="Prototype controls" class="fixed inset-x-2 bottom-2 z-50 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-black/85 px-3 py-2 font-sans text-[12px] text-white shadow-lg sm:inset-x-auto sm:right-3">
    <span class="font-bold opacity-70">PROTOTYPE</span>
    <span>${btn('EN', selfWith({ lang: null }), LANG === 'en')}${btn('ES', selfWith({ lang: 'es' }), LANG === 'es')}</span>
    <span>Font ${['1', '2', '3'].map((n) => btn(n, selfWith({ fp: n === '1' ? null : n }), FP === n)).join('')}</span>
    ${extra}
    <a href="${href('index.html')}" class="inline-block py-1 text-white">Index</a>
  </aside>`
}

function render(html) {
  document.getElementById('app').innerHTML = html
}
