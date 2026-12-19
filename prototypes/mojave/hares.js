// Shared 220 × 220 drawing space. Rotate each long ear at its base.
const ear = (
  x,
  y,
  angle,
  size = 1,
) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
<path fill="var(--coat)" d="M-6 3C-24-36-17-94-3-98C13-105 20-40 6 4Z"/>
<path fill="#fa937d" stroke="none" d="M-3-5C-13-41-11-82-3-83Q9-68 2-5Z"/>
<path fill="#382735" stroke="none" d="M-14-70Q-10-98-3-98Q6-100 10-70L1-78 1-72-5-81Z"/>
</g>`
const face = (
  x,
  y,
  angle,
  scale = 1,
) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
<path fill="var(--coat)" d="M-31 12L-24 4-34 5Q-26-19-7-24Q12-30 25-12L43-1Q50 9 35 15Q16 25-8 21"/>
<path fill="#fff1ce" stroke="none" d="M-22 10Q-13 1 1 7Q15 15 25 2L44 1Q50 12 25 18Q-12 27-22 10"/>
${eye(4, -6, 8)}
<path fill="#382735" d="M35-3Q45-6 46 0L41 4Z"/>
<path fill="none" d="M-8-18Q-1-22 6-20M14 9Q26 18 38 6"/>
<path stroke-width="1.6" d="M-7 9L-32 6M-8 12L-30 17M34 7L55 4M34 10L52 14"/>
</g>`
const brush = `<path fill="#392736" d="M60 158Q27 157 25 134Q46 133 60 146Z"/><path fill="#fff0cb" stroke="none" d="M29 140Q43 153 57 151L54 157Q34 155 29 140"/>`
const lookout = `<path fill="#916047" d="M130 140L148 197Q170 201 161 211H128L110 153Z"/>
<path fill="#382735" d="M68 191Q34 195 29 171Q54 164 65 174Z"/>
<path fill="var(--coat)" d="M61 205Q27 168 73 136L113 105 130 84 151 110Q148 143 130 160L111 204Z"/>
<path fill="#fff2d8" stroke="none" d="M81 197Q126 169 124 130L143 110Q152 130 133 154L114 197Z"/>
<path fill="var(--coat)" d="M116 142L121 201Q141 203 137 211H109L95 166"/>
<path fill="var(--coat)" d="M74 203Q39 187 67 157Q85 141 100 158Q113 182 87 196L103 199Q115 201 111 211H61Q51 207 58 198"/>
<path fill="#fff1ce" stroke="none" d="M94 199Q110 200 110 210H90ZM124 202Q137 205 136 210H122Z"/>
<path fill="none" d="M102 211L100 207M129 211L128 207M154 211L152 207"/>
${ear(138, 100, 6, 0.97)}${ear(120, 104, -31, 1.08)}${face(143, 102, -10, 1.03)}`
const bound = `<path fill="#b56b34" d="M90 143Q104 167 80 181L64 204Q51 217 44 205L55 180 60 147Z"/>
<path fill="#cc7938" d="M139 124Q169 99 188 129Q202 148 189 154Q179 158 174 138L150 148Z"/>
<g transform="translate(8 -11)">${brush}</g>
<path fill="var(--coat)" d="M49 148Q47 122 83 121Q108 120 128 90L154 104Q166 145 117 166Q62 184 49 148Z"/>
<path fill="#fff1cb" stroke="none" d="M77 162Q120 152 127 118L151 99Q174 152 107 166Z"/>
<path fill="var(--coat)" d="M97 148Q95 118 69 128Q54 132 39 164L22 154Q9 150 11 163L32 186Q40 193 51 179L66 166Q93 168 97 148Z"/>
<path fill="#fff1cb" stroke="none" d="M12 162Q12 151 25 158L19 169Z"/>
<path fill="var(--coat)" d="M124 137Q151 119 171 146Q180 162 166 166Q155 168 153 150Q129 162 119 155"/>
<path d="M17 168L22 164M164 165L162 159M188 153L185 148" fill="none"/>
${ear(141, 89, -19, 0.92)}${ear(121, 95, -55, 1.08)}${face(148, 94, -6, 1.1)}
<path fill="#5a2931" d="M165 103Q178 111 186 99Q181 124 165 103Z"/>
<path fill="#ff9284" stroke="none" d="M171 109Q178 105 182 108Q178 115 171 109"/>`
const sprint = `<path fill="#925437" d="M104 150L63 190 18 199Q5 194 17 187L52 176 79 144Z"/>
<path fill="#ac6342" d="M135 142L174 169 200 172Q212 179 201 184L166 182 117 154Z"/>
<g transform="translate(-8 -19)">${brush}</g>
<path fill="var(--coat)" d="M32 149Q39 115 89 124Q112 130 149 103L169 128Q165 159 124 165L85 156 60 169Z"/>
<path fill="#fff4d8" stroke="none" d="M88 150Q126 157 154 117L169 122Q163 161 125 163Z"/>
<path fill="var(--coat)" d="M84 143Q70 121 46 138L33 151 11 139Q1 138 4 148L32 171 53 161Q83 163 84 143"/>
<path fill="var(--coat)" d="M126 141L170 144 200 138Q215 138 214 150L169 159 124 156"/>
<path fill="#fff4d8" stroke="none" d="M193 141Q209 135 213 149L192 153Z"/>
${ear(149, 109, -38, 1.19)}${ear(142, 115, -71, 1.17)}${face(163, 113, -9, 0.94)}`
const bloom = `<g transform="translate(3 35)">${brush}</g>
<path fill="var(--coat)" d="M57 204Q36 174 75 146L104 114 155 121Q167 150 143 180L149 199Q169 199 164 212H73Z"/>
<path fill="#fff1d2" stroke="none" d="M87 195Q120 173 112 136L153 122Q164 154 141 179L147 202Z"/>
<path fill="var(--coat)" d="M108 159L124 198Q143 199 139 212H111L90 177"/>
<path fill="var(--coat)" d="M96 170C93 140 46 155 53 193L46 202Q41 212 55 212H104Q106 200 84 199Q99 186 96 170Z"/>
<path fill="none" d="M95 211L92 206M131 211L128 206M157 210L154 205"/>
${ear(117, 105, -35, 1.15)}${ear(143, 101, 16, 1)}
<path fill="var(--coat)" d="M92 120Q91 81 130 82Q168 81 169 120L176 132 164 130Q149 151 116 143L92 130 84 131Z"/>
<path fill="#fff1ce" stroke="none" d="M97 125Q110 113 125 121Q143 110 165 126Q145 157 106 137Z"/>
${eye(114, 111, 7.5)}${eye(150, 110, 7.5)}
<path fill="#392736" d="M125 121Q132 117 138 121L131 127Z"/>
<path fill="none" d="M119 130Q123 136 131 127Q136 135 144 130M110 125L83 120M110 129L83 134M152 125L181 120M153 130L181 134"/>
<path stroke="#23684d" stroke-width="4" d="M142 194L179 146"/>
<path fill="#52b788" stroke="none" d="M168 162Q194 150 195 164Q180 173 168 162"/>
<g fill="#ffcb45" stroke="#ab4c22" stroke-width="1.6"><path d="M179 135C181 120 197 129 188 139C203 137 202 153 188 149C196 162 180 167 178 153C170 166 158 153 170 146C154 144 164 128 179 135Z"/><circle fill="#ff7849" cx="180" cy="144" r="6"/></g>`
window.hares = [
  ['Lookout', '#c49168', lookout],
  ['Mid-hop', '#f4a44d', bound],
  ['Full sprint', '#c78049', sprint],
  ['Wildflower', '#e1a568', bloom],
].map(([name, coat, drawing]) => ({
  name,
  art: `<g style="--coat:${coat}" stroke="#563027" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${drawing}</g>`,
}))
