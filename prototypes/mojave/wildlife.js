// Shared flat vector artwork for the canyon and the three section headings.
const friends = {
  jackrabbit: `<ellipse cx="79" cy="200" rx="63" ry="8" fill="#743614" opacity=".16"/><g fill="#fff0c8">
    <circle cx="29" cy="174" r="18"/>
    <path fill="#df743b" d="M79 105C62 77 53 1 77 3S104 74 100 109Z"/>
    <path fill="#ffad83" d="M83 98Q63 15 78 19T94 101Z"/>
    <path fill="#f4a359" d="M73 110C26 70 10 6 33 14Q64 23 88 99Z"/>
    <path fill="#ff7856" d="M73 101C45 75 25 25 36 30Q51 39 78 96Z"/>
    <path fill="#ed924d" d="M36 198Q18 174 50 146L64 117L115 127L113 184Q137 185 130 198Z"/>
    <path d="M85 141Q110 134 114 146V184Q132 185 131 198H89Z"/>
    <path fill="#ffba6c" d="M83 194C111 156 49 132 40 170Q31 204 65 201H105Q115 187 83 194Z"/>
    <path fill="#ffba6c" d="M53 118C50 77 111 69 127 110Q155 118 134 140Q106 160 67 143Q53 134 53 118"/>
    <path d="M91 143Q91 119 118 118L140 119Q156 154 91 146Z"/>
    <ellipse cx="86" cy="124" rx="11" ry="6" fill="#ff7856"/>
    <ellipse cx="106" cy="109" rx="6" ry="9" fill="#252d49"/>
    <circle cx="108" cy="106" r="2.5"/>
    <path fill="#252d49" d="M128 116Q129 111 143 115Q149 118 137 124Z"/>
    <path d="M118 129Q127 136 136 123" fill="none" stroke="#252d49" stroke-width="3.6" stroke-linecap="round"/>
    <path fill="#146967" d="M57 133Q79 149 115 144L111 156 93 168 80 152 47 156 56 144 38 134Z"/>
    <path fill="#55c4e8" d="M57 133Q84 147 116 143L113 153Q82 157 53 141Z"/>
    <path d="M103 191v7m16-7v6" stroke="#ce713d" stroke-width="3" stroke-linecap="round"/>
  </g>`,
  roadrunner: `<ellipse cx="128" cy="166" rx="68" ry="8" fill="#743614" opacity=".16"/><g>
    <path fill="#252d49" d="M104 107Q43 79 2 47Q-2 67 39 94L6 82Q19 109 89 125Z"/>
    <path fill="#32769b" d="M105 108Q41 76 19 43Q44 48 117 92Z"/>
    <path d="M104 127L82 158 57 149M130 129L149 161H176M148 161L138 166M62 151L49 154" fill="none" stroke="#66392c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path fill="#234669" d="M148 46C144 27 110 13 91 14Q97 24 113 30Q88 23 78 30L110 42Q87 39 81 50L135 55Z"/>
    <path fill="#347da0" d="M151 41Q132 4 103 3L125 23 105 19Z"/>
    <path fill="#234669" d="M188 66C191 28 127 16 116 60Q110 88 66 89Q86 158 150 137Q170 127 168 91Z"/>
    <path fill="#fff0c8" d="M107 134Q145 139 141 93Q131 51 161 50Q190 47 189 77L168 94Q178 161 107 134Z"/>
    <path fill="#ff7849" d="M166 71L218 57Q207 77 169 82Z"/>
    <path fill="#252d49" d="M170 70Q193 57 222 56L210 65 169 75Z"/>
    <ellipse cx="164" cy="59" rx="6.5" ry="9" fill="#252d49"/><circle cx="166" cy="56" r="2.5" fill="white"/>
    <ellipse cx="148" cy="74" rx="10" ry="6" fill="#ff8a63"/>
    <path fill="#3285ac" d="M131 101C121 71 72 95 46 96Q62 116 85 116L74 122Q125 138 131 101Z"/>
    <path fill="#55c4e8" d="M121 91Q101 83 59 98Q77 108 96 103L88 111Q115 115 121 91Z"/>
    <path fill="#ff7849" d="M124 85Q150 99 171 87L169 100 151 113 139 99 111 105 118 94 103 86Z"/>
  </g>`,
}
const bounds = { jackrabbit: '0 0 150 210', roadrunner: '0 0 226 177', tortoise: '0 0 300 218' }
window.wildlife = function (
  name,
  choice = params.get('hare') ?? '2',
  outlined = params.get('ink') !== '0',
) {
  const study =
    window.tortoises?.[Number(params.get('tortoise') ?? (params.has('ink') ? 0 : 2)) - 1]
  if (concept === 'G' && name === 'tortoise' && study) return study.art
  const pair = window.characterPairs[concept]
  if (pair && name !== 'tortoise') {
    const rabbit = name === 'jackrabbit'
    const hare = rabbit && concept === 'G'
    const [rabbitArt, bird, ink, weight] = pair
    return `<svg class="wildlife ${name}${hare ? ' hare' : ''}" aria-hidden="true" viewBox="${hare ? '-4 -4 222 240' : rabbit ? '-4 -4 180 222' : '-5 -5 279 200'}">
      <ellipse cx="${hare ? 105 : rabbit ? 83 : 135}" cy="${hare ? 226 : rabbit ? 210 : 186}" rx="${rabbit ? 54 : 84}" ry="6" fill="#743614" opacity=".15"/>
      <g stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${weight}">${rabbit ? (hare && window.hares[Number(choice) - 1]?.art) || rabbitArt : bird}</g></svg>`
  }
  const shape =
    name === 'tortoise'
      ? `<image href="tortoise.svg${concept === 'G' && outlined ? '#ink' : ''}" width="300" height="218" transform="translate(300 0) scale(-1 1)"/>`
      : friends[name]
  return `<svg class="wildlife ${name}" aria-hidden="true" viewBox="${bounds[name]}">${shape}</svg>`
}
window.canyonScene = () => `<div class="landscape" aria-hidden="true">
  <div class="canyon"></div>
  <svg class="trail" viewBox="0 0 1440 160" preserveAspectRatio="none">
    <path fill="#f6e3c5" d="M0 99Q270 29 499 88Q702 138 979 70Q1230 36 1440 80V160H0Z"/>
    <path class="wave" fill="#fffaf0" d="M0 121Q140 95 396 125T843 117Q1050 86 1248 113Q1383 129 1440 113V160H0Z"/>
  </svg>
  ${wildlife('jackrabbit')}${wildlife('tortoise')}${wildlife('roadrunner')}
</div>`
