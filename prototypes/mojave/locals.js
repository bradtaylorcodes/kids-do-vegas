// D combines Canyon Search and Week Planner with the detailed homepage reference.
const neighborhoods = [
  'East',
  'Red Rock',
  'Summerlin',
  'East',
  'Summerlin',
  'Henderson',
  'Northwest',
  'Downtown',
  'Red Rock',
]
let age = -1,
  area = ''
const groups = [
  'Parks & playgrounds',
  'Libraries',
  'Museums',
  'Indoor play',
  'Sports & swim',
  'Education',
  'Family support',
  'Healthcare',
  'Arts & music',
]
const slugs = [
  'parks-playgrounds',
  'libraries',
  'museums-attractions',
  'indoor-play',
  'sports-swim',
  'childcare-education',
  'family-assistance',
  'healthcare',
  'music-arts',
]
window.VariantD = () => `<section class="locals">
${canyonScene()}
<div class="wrap"><h1>Big fun for little locals.</h1>
<p>Family events, activities and resources across Las Vegas.</p>
${search()}
</div></section>
<div class="wrap">
<section id="results">
<div class="heading"><div class="animal-title">${wildlife('roadrunner')}<h2>What’s happening</h2></div><button data-clear>Reset filters</button></div>
<div class="week"><div class="ranges"><button data-day="-2">This weekend</button><button data-day="-1">All week</button></div>
<div class="dates">${dates.map((d, i) => `<button aria-label="${d}, December ${19 + i}" data-day="${i}">${d}<b>${19 + i}</b></button>`).join('')}</div>
<b>Dec 19–25, 2026</b></div>
<div class="filters"><div class="ages">${directory.ages.map(([name], i) => `<button data-age="${i}">${name}</button>`).join('')}</div>
<select class="age-select" aria-label="Age group"><option value="-1">Any age</option>${directory.ages.map(([name], i) => `<option value="${i}">${name}</option>`).join('')}</select><select class="area-select" aria-label="Event area"><option value="">Any area</option>${[
  ...new Set(neighborhoods),
]
  .sort()
  .map((a) => `<option>${a}</option>`)
  .join('')}</select><button data-free>Free only</button></div>
<div id="list" aria-live="polite"></div></section></div>
<section id="resources"><div class="wrap"><div class="animal-title">${wildlife('tortoise')}<h2>Find what your family needs</h2></div><div class="tiles">${groups.map((g, i) => `<button data-resource="${i}" style="background:${['#83d9ac', '#80dafa', '#ff9b75', '#bfabea', '#80dafa', '#ffcb45', '#83d9ac', '#ffb3ae', '#ffcb45'][i]}">${art([5, 2, 6, 3, 4, 7, 8, 9, 1][i])}${g}</button>`).join('')}</div></div></section>
<section id="areas"><div class="animal-title">${wildlife('jackrabbit')}<h2>Explore events by area</h2></div>${[
  ...new Set(neighborhoods),
]
  .sort()
  .map((a) => `<button data-area="${a}">${icon('pin')}${a}</button>`)
  .join('')}</section>`
window.fits = function (o) {
  if (savedOnly) return true
  const [, min, max] = directory.ages[age] || []
  const [start, end = 18] = o.age.replace('+', '').split('–').map(Number)
  return (
    (day === -1 || (day === -2 ? o.date <= 1 : o.date === day)) &&
    (!area || area === neighborhoods[o.id]) &&
    (age < 0 || (start <= max && end >= min))
  )
}
window.eventCard = function (o) {
  return `<article><button class="card" data-open="${o.id}">${photo(o)}<span class="stamp">${dates[o.date]}<b>${19 + o.date}</b></span><span><b>${o.name}</b><small>${o.time} · ${neighborhoods[o.id]}</small><span class="tags"><span>Ages ${o.age}</span><span>${o.isFree ? 'Free' : 'Paid'}</span></span></span></button>${save(o)}</article>`
}
window.updateLocals = function () {
  document.querySelector('.area-select').value = area
  document.querySelector('.age-select').value = age
  document
    .querySelectorAll('[data-age]')
    .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.age === age))
  document.querySelector('.heading h2').textContent = savedOnly
    ? 'Saved activities'
    : query
      ? 'Results for “' + query + '”'
      : day === -2
        ? 'What’s on this weekend?'
        : day === -1
          ? 'What’s on this week?'
          : dates[day] + ', December ' + (19 + day)
}
document.addEventListener('change', (e) => {
  if (variant === 'D' && e.target.matches('select')) {
    if (e.target.matches('.age-select')) age = +e.target.value
    else area = e.target.value
    savedOnly = false
    results()
  }
})
document.addEventListener('click', (e) => {
  if (variant !== 'D') return
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (d.jump) document.getElementById(d.jump).scrollIntoView()
  if (d.age) {
    age = +d.age === age ? -1 : +d.age
    savedOnly = false
    results()
  }
  if ('clear' in d || d.area) {
    reset()
    day = -1
    area = d.area || ''
    document.querySelector('input').value = ''
    reveal()
  }
  if (d.resource) {
    dialog.innerHTML = `<button class="close" data-close aria-label="Close">${icon('close')}</button><section><small>Sample resources</small><h2>${groups[d.resource]}</h2>${directory.resources
      .filter(([slug]) => slug === slugs[d.resource])
      .map(
        ([, name, description, url]) =>
          `<h3>${url ? `<a href="${url}" target="_blank" rel="noopener">${name} ↗</a>` : name}</h3><p>${description}</p>`,
      )
      .join('')}</section>`
    dialog.showModal()
  }
})
