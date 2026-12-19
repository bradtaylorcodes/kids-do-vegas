// Original Mojave desert tortoise studies. All face right or toward the viewer.
const foot = (
  x,
  y,
  angle = 0,
  size = 1,
) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
 <path fill="var(--skin)" d="M-19-52Q-9-67 12-58L27-26 32-6Q26 3-23-1Q-30-7-24-23Z"/>
 <path fill="var(--shade)" stroke="none" d="M-20-39L-7-50 0-42-8-31ZM0-33L12-43 19-32 10-24ZM-17-22L-8-29 0-19-12-13ZM6-18L17-24 23-15 13-10Z"/>
 <path fill="#fff1c3" stroke-width="2" d="M-8-1Q-4-14 3-1ZM5-1Q9-16 17-2ZM18-2Q21-17 31-5Z"/>
</g>`
const dome = `<path fill="var(--dark)" d="M12 155C14 82 53 26 113 25Q202 20 222 143L208 165 33 170Z"/>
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
 <path class="shell-seams" d="M34 145L31 163M62 143L61 166M92 140L93 169M123 138L126 167M156 137L162 166M188 138L194 163" fill="none"/>`
const sideFace = `<path fill="var(--skin)" d="M153 156Q187 153 201 113Q209 81 244 83Q272 83 284 108L293 120Q296 138 267 147L233 151 214 172Q176 182 153 156Z"/>
<path fill="#ffe4aa" stroke="none" d="M197 171Q226 161 236 128L276 127 291 122Q290 145 257 146L231 149 212 171Z"/>
<path fill="var(--shade)" stroke="none" d="M218 98L231 89 239 95 225 102ZM245 89L260 92 264 98 247 96ZM206 119L216 109 223 118 213 125ZM201 136L208 129 215 136 203 144Z"/>
${eye(249, 114, 10)}
<path fill="none" d="M233 100Q242 94 250 98M248 133Q268 148 290 126"/>
<circle stroke="none" fill="#422627" cx="282" cy="117" r="2.6"/>`
const walk = `<path fill="var(--shade)" d="M39 140Q15 184 99 182L209 169 222 135Z"/>
${foot(99, 192, 8, 0.76)}${foot(232, 185, -16, 0.76)}
${dome}${sideFace}${foot(46, 199, 12, 0.95)}${foot(175, 202, -9, 1.03)}`
const cap = `<path d="M188 98Q189 52 235 51Q271 52 278 99Z" fill="#ff7849"/>
<path d="M231 52Q253 57 253 94L278 99Q273 55 231 52Z" fill="#f25235"/>
<path d="M206 96Q262 86 292 96Q300 101 287 104L206 104Z" fill="#dc492d"/>
<circle cx="232" cy="51" r="5" fill="#ffcb45"/>`
const curious = `<path fill="var(--dark)" d="M29 138Q18 176 102 183L231 171 216 136Z"/>
${foot(213, 184, 9, 0.83)}
<g transform="translate(2 5) scale(.96 .97)">${dome}</g>
<path fill="var(--skin)" d="M140 153Q190 120 195 99L244 130Q222 190 157 176Z"/>
${foot(42, 194, 15, 0.86)}${foot(147, 204, -19, 1.09)}
<g transform="rotate(-10 228 110)">
<path fill="var(--skin)" d="M181 111Q181 68 230 63Q272 57 281 95Q306 133 263 148Q200 168 181 111Z"/>
<path fill="#ffe6ad" stroke="none" d="M194 122Q202 103 230 110Q246 98 265 108L288 111Q299 134 259 147Q217 161 194 122"/>
<path fill="var(--shade)" stroke="none" d="M200 83L213 73 224 79 213 87ZM225 70L241 65 250 72 237 79ZM228 87L240 82 249 90 236 95ZM188 107L195 97 202 106 194 113Z"/>
${eye(221, 103, 12)}${eye(271, 98, 8)}
<path d="M229 124Q250 132 275 118Q262 154 229 124Z" fill="#562532"/>
<path fill="#ff8875" stroke="none" d="M241 134Q252 127 265 132Q255 143 241 134"/>
<path d="M248 113l2 2m10-3 1-2M207 85Q215 79 223 82" fill="none"/>
<g transform="translate(-7 -26)">${cap}</g>
</g>`
const front = `<g transform="translate(13 -3) scale(1.24 1)">${dome}</g>
<path fill="var(--dark)" d="M32 150Q148 132 268 150L244 183Q155 198 57 183Z"/>
<path fill="var(--rim)" d="M74 158Q136 183 226 157L212 182Q148 205 85 181Z"/>
${foot(59, 200, 22, 1.24)}${foot(241, 200, -22, 1.24)}
<path fill="var(--skin)" d="M103 164L100 119 200 119 197 164Q147 195 103 164Z"/>
<g transform="rotate(7 150 116)">
<path fill="var(--skin)" d="M85 128Q80 64 149 64Q217 64 215 128Q211 161 151 162Q89 161 85 128Z"/>
<path fill="#ffe6ad" stroke="none" d="M87 128Q102 114 129 121Q150 104 171 121Q201 113 213 128Q206 161 150 160Q94 159 87 128"/>
<path fill="var(--shade)" stroke="none" d="M118 84L127 73 141 79 136 88ZM143 75L150 67 162 74 153 83ZM163 84L177 75 187 84 173 92ZM139 94L149 86 160 95 150 102Z"/>
${eye(112, 108, 11)}${eye(187, 108, 11)}
<path d="M111 133Q147 156 189 133M141 122l2 3M157 125l2-3" fill="none" stroke-width="4"/>
</g>`
const scout = `<g transform="translate(3 17) scale(.98 .93)">${walk}</g>
<path fill="#e95732" d="M185 146L150 135 164 151 147 162 182 158 202 183 222 156 197 134Z"/>
<path fill="#ff8553" d="M194 130Q199 150 225 155L219 165Q184 154 184 139Z"/>
<g transform="rotate(-7 238 97)">
${cap}
</g>`
window.tortoises = [
  ['Sandstone', walk, '#c59962', '#876345', '#553832', '#926044', '#c58a55', '#e4ae63'],
  ['Sunbeam', curious, '#efb45b', '#be7939', '#593629', '#af5f2e', '#eb9946', '#ffce72'],
  ['Pebble', front, '#c4a36e', '#87643f', '#433234', '#776050', '#ae8462', '#deaa67'],
  ['Trail scout', scout, '#e1a35f', '#a66c43', '#503534', '#905736', '#d8914d', '#f4bb60'],
].map(([name, art, skin, shade, dark, plate, light, rim]) => ({
  name,
  art: `<svg class="wildlife tortoise" aria-hidden="true" viewBox="0 0 300 218" style="--skin:${skin};--shade:${shade};--dark:${dark};--plate:${plate};--light:${light};--rim:${rim}"><ellipse cx="146" cy="199" rx="132" ry="10" fill="#743614" opacity=".16"/><g stroke="#472c2b" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`,
}))
