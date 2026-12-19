const extraArt = [
  '<path fill="#ffcb45" d="M4 22 32 5l28 17v5H4ZM5 51h54v7H5Z"/><path stroke-width="6" d="M13 28v22m13-22v22m12-22v22m13-22v22"/><circle fill="white" cx="32" cy="17" r="4"/>',
  '<path fill="#55c4e8" d="M13 28v16q18 17 38 0V28"/><path fill="#a78bdf" d="M2 22 32 9l30 13-30 14Z"/><path d="M56 25v22" stroke-width="4"/>',
  '<path fill="#ffcb45" d="M5 26h54l-6 28H11Z"/><path fill="#ff7849" d="M32 45C3 26 25 9 32 23 39 9 61 26 32 45Z"/>',
  '<rect x="6" y="17" width="52" height="38" rx="8" fill="white"/><path d="M21 16V9h22v7"/><path stroke="#df4837" stroke-width="8" d="M32 26v20M22 36h20"/>',
]
const drawings = [
  '<path fill="#ffe39d" d="M3 52 26 10l10 19 7-9 19 32Z"/><path fill="#ff7849" d="M4 52l15-28 8 8 5-7 14 27Z"/><circle fill="#ffcb45" cx="49" cy="10" r="7"/>',
  '<path fill="#fffaf0" d="M38 45C50 61 5 63 5 33S46 1 56 21 30 30 38 45Z"/><circle fill="#55c4e8" cx="17" cy="30" r="5"/><circle fill="#52b788" cx="29" cy="19" r="5"/><circle fill="#ffcb45" cx="20" cy="44" r="5"/><path fill="#a78bdf" d="M31 47 56 11Q66 4 59 19L37 50Z"/>',
  '<path fill="#ffcb45" d="M4 14h56v38H4z"/><path fill="#fffaf0" d="M32 20Q22 10 8 10v36q14 0 24 7 10-7 24-7V10Q41 10 32 20v32Z"/><path fill="#ff7849" d="M40 15v19l5-5 5 2V12Z"/>',
  '<path fill="#ff7849" d="M7 32h25v25H7z"/><path fill="#55c4e8" d="M32 32h25v25H32z"/><path fill="#52b788" d="M13 31 32 6l19 25Z"/><circle fill="#fffaf0" cx="44" cy="44" r="6"/>',
  '<circle fill="#ff7849" cx="32" cy="31" r="24"/><circle fill="#55c4e8" cx="32" cy="31" r="11"/><path stroke="white" stroke-width="9" d="M15 14l9 9m16 16 9 9m-34 0 9-9m16-16 9-9"/><path fill="none" d="M4 54q7 7 14 0t14 0 14 0 14 0"/>',
  '<path fill="#ffcb45" d="M5 22 23 5l18 17Z"/><path stroke-width="5" d="M12 23v32m19-32v12M13 34h18M13 45h10"/><path fill="#55c4e8" d="M24 27h13c5 0 6 18 21 18v10C35 55 38 37 24 37Z"/>',
]
drawings.push(...extraArt)
window.art = (i) =>
  `<svg viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${drawings[i]}</svg>`
const paths = {
  heart: 'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  close: 'M6 6l12 12M18 6 6 18',
  pin: 'M12 22S4 15 4 10a8 8 0 0 1 16 0q0 5-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
window.icon = (key, fill = 'none') =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="${fill}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
window.sunMark = `<svg viewBox="0 0 54 54" aria-hidden="true"><path fill="#ffcb45" d="M27 0 33 9 44 5 45 17 54 22 47 31 51 42 39 43 33 54 24 47 13 52 11 41 0 37 6 27 0 17 12 14 16 3 23 10Z"/><path d="M19 22v3m14-3v3m-13 6q7 9 14-1" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`

// Approved Mojave characters and the Red Rock landscape.
const animals = {
  jackrabbit: `<svg class="wildlife jackrabbit CLASSES" aria-hidden="true" viewBox="-4 -4 222 240">
      <ellipse cx="105" cy="226" rx="54" ry="6" fill="#743614" opacity=".15"/>
      <g stroke="#64352a" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.2"><g style="--coat:#f4a44d" stroke="#563027" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path fill="#b56b34" d="M90 143Q104 167 80 181L64 204Q51 217 44 205L55 180 60 147Z"/>
<path fill="#cc7938" d="M139 124Q169 99 188 129Q202 148 189 154Q179 158 174 138L150 148Z"/>
<g transform="translate(8 -11)"><path fill="#392736" d="M60 158Q27 157 25 134Q46 133 60 146Z"/><path fill="#fff0cb" stroke="none" d="M29 140Q43 153 57 151L54 157Q34 155 29 140"/></g>
<path fill="var(--coat)" d="M49 148Q47 122 83 121Q108 120 128 90L154 104Q166 145 117 166Q62 184 49 148Z"/>
<path fill="#fff1cb" stroke="none" d="M77 162Q120 152 127 118L151 99Q174 152 107 166Z"/>
<path fill="var(--coat)" d="M97 148Q95 118 69 128Q54 132 39 164L22 154Q9 150 11 163L32 186Q40 193 51 179L66 166Q93 168 97 148Z"/>
<path fill="#fff1cb" stroke="none" d="M12 162Q12 151 25 158L19 169Z"/>
<path fill="var(--coat)" d="M124 137Q151 119 171 146Q180 162 166 166Q155 168 153 150Q129 162 119 155"/>
<path d="M17 168L22 164M164 165L162 159M188 153L185 148" fill="none"/>
<g transform="translate(141 89) rotate(-19) scale(0.92)">
<path fill="var(--coat)" d="M-6 3C-24-36-17-94-3-98C13-105 20-40 6 4Z"/>
<path fill="#fa937d" stroke="none" d="M-3-5C-13-41-11-82-3-83Q9-68 2-5Z"/>
<path fill="#382735" stroke="none" d="M-14-70Q-10-98-3-98Q6-100 10-70L1-78 1-72-5-81Z"/>
</g><g transform="translate(121 95) rotate(-55) scale(1.08)">
<path fill="var(--coat)" d="M-6 3C-24-36-17-94-3-98C13-105 20-40 6 4Z"/>
<path fill="#fa937d" stroke="none" d="M-3-5C-13-41-11-82-3-83Q9-68 2-5Z"/>
<path fill="#382735" stroke="none" d="M-14-70Q-10-98-3-98Q6-100 10-70L1-78 1-72-5-81Z"/>
</g><g transform="translate(148 94) rotate(-6) scale(1.1)">
<path fill="var(--coat)" d="M-31 12L-24 4-34 5Q-26-19-7-24Q12-30 25-12L43-1Q50 9 35 15Q16 25-8 21"/>
<path fill="#fff1ce" stroke="none" d="M-22 10Q-13 1 1 7Q15 15 25 2L44 1Q50 12 25 18Q-12 27-22 10"/>
<g transform="translate(4 -6) scale(0.8)" stroke="none">
<ellipse rx="12" ry="15" fill="#fffdf4"/><ellipse cx="2" rx="9" ry="12" fill="#593322"/>
<ellipse cx="3" cy="-1" rx="7.5" ry="10" fill="#291e29"/><circle cx="5" cy="-6" r="3.4" fill="white"/><circle cx="0" cy="5" r="1.5" fill="white"/></g>
<path fill="#382735" d="M35-3Q45-6 46 0L41 4Z"/>
<path fill="none" d="M-8-18Q-1-22 6-20M14 9Q26 18 38 6"/>
<path stroke-width="1.6" d="M-7 9L-32 6M-8 12L-30 17M34 7L55 4M34 10L52 14"/>
</g>
<path fill="#5a2931" d="M165 103Q178 111 186 99Q181 124 165 103Z"/>
<path fill="#ff9284" stroke="none" d="M171 109Q178 105 182 108Q178 115 171 109"/></g></g></svg>`,
  tortoise: `<svg class="wildlife tortoise CLASSES" aria-hidden="true" viewBox="0 0 300 218" style="--skin:#efb45b;--shade:#be7939;--dark:#593629;--plate:#af5f2e;--light:#eb9946;--rim:#ffce72"><ellipse cx="146" cy="199" rx="132" ry="10" fill="#743614" opacity=".16"/><g stroke="#472c2b" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"><path fill="var(--dark)" d="M29 138Q18 176 102 183L231 171 216 136Z"/>
<g transform="translate(213 184) rotate(9) scale(0.83)">
 <path fill="var(--skin)" d="M-19-52Q-9-67 12-58L27-26 32-6Q26 3-23-1Q-30-7-24-23Z"/>
 <path fill="var(--shade)" stroke="none" d="M-20-39L-7-50 0-42-8-31ZM0-33L12-43 19-32 10-24ZM-17-22L-8-29 0-19-12-13ZM6-18L17-24 23-15 13-10Z"/>
 <path fill="#fff1c3" stroke-width="2" d="M-8-1Q-4-14 3-1ZM5-1Q9-16 17-2ZM18-2Q21-17 31-5Z"/>
</g>
<g transform="translate(2 5) scale(.96 .97)"><path fill="var(--dark)" d="M12 155C14 82 53 26 113 25Q202 20 222 143L208 165 33 170Z"/>
 <g fill="var(--plate)">
 <path d="M23 116Q30 78 56 53L66 69 54 108Z"/>
 <path d="M58 50Q83 25 120 28L137 50 100 72 69 65Z"/>
 <path d="M125 28Q171 30 193 67L161 67 141 50Z"/>
 <path d="M21 120L54 112 78 145 17 151Z"/>
 <path d="M58 109L70 70 100 76 116 114 98 143 82 144Z"/>
 <path d="M105 74L141 54 162 73 165 107 121 113Z"/>
 <path d="M166 72L196 72 216 132 169 109Z"/>
 <path d="M105 143L122 118 165 112 182 141Z"/>
 </g>
 <g fill="var(--light)" stroke="none">
 <path d="M69 49Q88 31 113 33L124 47 99 60 77 57ZM74 82L94 86 103 111 88 129 69 106ZM118 79L141 65 153 79 154 99 127 103ZM30 105L50 68 55 78 48 99ZM25 138L32 123 52 119 63 135ZM174 80L189 81 202 113 178 103ZM117 135L128 124 154 119 165 133Z"/>
 </g>
 <path fill="var(--rim)" d="M10 147Q115 133 219 138L227 155 202 163Q99 181 7 160Z"/>
 <path class="shell-seams" d="M34 145L31 163M62 143L61 166M92 140L93 169M123 138L126 167M156 137L162 166M188 138L194 163" fill="none"/></g>
<path fill="var(--skin)" d="M140 153Q190 120 195 99L244 130Q222 190 157 176Z"/>
<g transform="translate(42 194) rotate(15) scale(0.86)">
 <path fill="var(--skin)" d="M-19-52Q-9-67 12-58L27-26 32-6Q26 3-23-1Q-30-7-24-23Z"/>
 <path fill="var(--shade)" stroke="none" d="M-20-39L-7-50 0-42-8-31ZM0-33L12-43 19-32 10-24ZM-17-22L-8-29 0-19-12-13ZM6-18L17-24 23-15 13-10Z"/>
 <path fill="#fff1c3" stroke-width="2" d="M-8-1Q-4-14 3-1ZM5-1Q9-16 17-2ZM18-2Q21-17 31-5Z"/>
</g><g transform="translate(147 204) rotate(-19) scale(1.09)">
 <path fill="var(--skin)" d="M-19-52Q-9-67 12-58L27-26 32-6Q26 3-23-1Q-30-7-24-23Z"/>
 <path fill="var(--shade)" stroke="none" d="M-20-39L-7-50 0-42-8-31ZM0-33L12-43 19-32 10-24ZM-17-22L-8-29 0-19-12-13ZM6-18L17-24 23-15 13-10Z"/>
 <path fill="#fff1c3" stroke-width="2" d="M-8-1Q-4-14 3-1ZM5-1Q9-16 17-2ZM18-2Q21-17 31-5Z"/>
</g>
<g transform="rotate(-10 228 110)">
<path fill="var(--skin)" d="M181 111Q181 68 230 63Q272 57 281 95Q306 133 263 148Q200 168 181 111Z"/>
<path fill="#ffe6ad" stroke="none" d="M194 122Q202 103 230 110Q246 98 265 108L288 111Q299 134 259 147Q217 161 194 122"/>
<path fill="var(--shade)" stroke="none" d="M200 83L213 73 224 79 213 87ZM225 70L241 65 250 72 237 79ZM228 87L240 82 249 90 236 95ZM188 107L195 97 202 106 194 113Z"/>
<g transform="translate(221 103) scale(1.2)" stroke="none">
<ellipse rx="12" ry="15" fill="#fffdf4"/><ellipse cx="2" rx="9" ry="12" fill="#593322"/>
<ellipse cx="3" cy="-1" rx="7.5" ry="10" fill="#291e29"/><circle cx="5" cy="-6" r="3.4" fill="white"/><circle cx="0" cy="5" r="1.5" fill="white"/></g><g transform="translate(271 98) scale(0.8)" stroke="none">
<ellipse rx="12" ry="15" fill="#fffdf4"/><ellipse cx="2" rx="9" ry="12" fill="#593322"/>
<ellipse cx="3" cy="-1" rx="7.5" ry="10" fill="#291e29"/><circle cx="5" cy="-6" r="3.4" fill="white"/><circle cx="0" cy="5" r="1.5" fill="white"/></g>
<path d="M229 124Q250 132 275 118Q262 154 229 124Z" fill="#562532"/>
<path fill="#ff8875" stroke="none" d="M241 134Q252 127 265 132Q255 143 241 134"/>
<path d="M248 113l2 2m10-3 1-2M207 85Q215 79 223 82" fill="none"/>
<g transform="translate(-7 -26)"><path d="M188 98Q189 52 235 51Q271 52 278 99Z" fill="#ff7849"/>
<path d="M231 52Q253 57 253 94L278 99Q273 55 231 52Z" fill="#f25235"/>
<path d="M206 96Q262 86 292 96Q300 101 287 104L206 104Z" fill="#dc492d"/>
<circle cx="232" cy="51" r="5" fill="#ffcb45"/></g>
</g></g></svg>`,
  roadrunner: `<svg class="wildlife roadrunner CLASSES" aria-hidden="true" viewBox="-5 -5 279 200">
      <ellipse cx="135" cy="186" rx="84" ry="6" fill="#743614" opacity=".15"/>
      <g stroke="#64352a" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.2"><path fill="#543141" d="M130 107Q54 82 4 40Q45 43 100 73L26 28Q95 39 152 94Z"/>
<path fill="#fff1c9" stroke="none" d="M29 49L104 87 67 73ZM48 38Q90 51 126 80L93 62Z"/>
<path stroke="#b84c22" stroke-width="8" fill="none" d="M128 114L91 146 58 124 47 128M57 124L44 119M147 120L173 156 211 144 225 150M212 144L226 141"/>
<path fill="#a95423" d="M63 112Q143 92 173 54L213 72Q175 152 63 112"/>
<path fill="#fff1cc" stroke="none" d="M87 115Q154 119 193 59L216 64Q178 145 87 115"/>
<g transform="translate(9 1) scale(.96)"><path fill="#422733" d="M191 51Q160 29 128 47Q143 27 166 31Q144 17 122 21Q150 5 173 22L148 4Q181 4 204 34Z"/>
<path fill="#f6a649" stroke="none" d="M190 36Q166 15 142 17Q169 18 190 30L169 11Q191 21 197 35Z"/>
<path fill="#af582b" d="M166 64Q165 35 191 30Q217 23 227 53L210 68"/>
<path fill="#fff1cc" stroke="none" d="M170 65Q179 38 203 39Q221 37 226 59L209 73 197 87Z"/>
<path fill="#f3723c" stroke="none" d="M170 62L197 55 184 69Z"/>
<g transform="translate(202 53) scale(1)" stroke="none">
<ellipse rx="12" ry="15" fill="#fffdf4"/><ellipse cx="2" rx="9" ry="12" fill="#593322"/>
<ellipse cx="3" cy="-1" rx="7.5" ry="10" fill="#291e29"/><circle cx="5" cy="-6" r="3.4" fill="white"/><circle cx="0" cy="5" r="1.5" fill="white"/></g>
<path d="M189 40Q200 32 207 37" fill="none"/>
<path fill="#ff7651" d="M211 65L240 85Q223 88 211 65Z"/>
<path fill="#ffd372" d="M211 65Q225 49 267 50L218 67Z"/>
<path d="M217 62L260 51" stroke-width="2"/></g>
<g transform="translate(-10 -8)"><path fill="#64372c" d="M165 100Q153 77 120 95L64 126Q103 135 146 116Q167 111 165 100Z"/>
<path fill="#fff0c6" stroke="none" d="M82 125L125 101Q142 93 152 97L132 101 120 112 104 115ZM107 124L128 112 149 105 137 114Z"/>
<path fill="#c66c33" stroke="none" d="M106 104L134 91 151 91 123 99Z"/></g></g></svg>`,
}
// `wildlife` and the animal name only hook up the outline styles in app.css.
window.wildlife = (name, classes = 'block w-23.5') => animals[name].replace('CLASSES', classes)
window.canyonScene = () => `<div class="relative -z-1 h-[clamp(144px,40vw,250px)] md:absolute md:inset-0 md:h-auto" aria-hidden="true">
  <div class="absolute inset-0 bg-[url(img/red-rock.svg)] bg-[length:100%_100%] bg-center bg-no-repeat"></div>
  <svg class="absolute -bottom-px left-0 h-[36%] w-full" viewBox="0 0 1440 160" preserveAspectRatio="none">
    <path fill="#f6e3c5" d="M0 99Q270 29 499 88Q702 138 979 70Q1230 36 1440 80V160H0Z"/>
    <path fill="#fffaf0" d="M0 121Q140 95 396 125T843 117Q1050 86 1248 113Q1383 129 1440 113V160H0Z"/>
  </svg>
  ${wildlife('jackrabbit', 'absolute bottom-[16%] left-[6%] block h-auto w-[25%] md:left-[5%] md:w-[11%]')}${wildlife('tortoise', 'absolute bottom-[11%] left-[32%] block h-auto w-[26%] md:left-[16%] md:w-[11%]')}${wildlife('roadrunner', 'absolute right-[6%] bottom-[16%] block h-auto w-[34%] -scale-x-100 md:w-[17%]')}
</div>`
