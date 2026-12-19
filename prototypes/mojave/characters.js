// Each pair is drawn facing right. The hero mirrors the bird toward the search.
const eye = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 10})" stroke="none">
<ellipse rx="12" ry="15" fill="#fffdf4"/><ellipse cx="2" rx="9" ry="12" fill="#593322"/>
<ellipse cx="3" cy="-1" rx="7.5" ry="10" fill="#291e29"/><circle cx="5" cy="-6" r="3.4" fill="white"/><circle cx="0" cy="5" r="1.5" fill="white"/></g>`
const rabbitFace = `<path fill="#ffb259" d="M72 100Q70 66 104 64Q128 62 139 85Q158 87 152 102Q148 121 116 126Q75 132 72 100Z"/>
<path fill="#fff1c9" stroke="none" d="M80 107Q81 95 100 101Q114 110 128 92Q138 82 150 94Q158 114 119 124Q88 130 80 107"/>
<path fill="#492736" d="M112 107Q127 111 138 101Q135 119 124 119Q116 118 112 107"/>
<path fill="#ff7a74" stroke="none" d="M118 114Q125 109 131 113Q124 122 118 114"/>
<path fill="#3a2330" d="M136 88Q139 84 149 88Q151 91 143 95Z"/>
${eye(116, 87, 10)}
<path d="M100 73Q106 67 113 70M138 99Q145 104 150 99" fill="none"/>
<path d="M99 105L72 101M98 109L72 114M147 98L168 92M147 102L167 104" fill="none" stroke-width="1.6"/>
<ellipse cx="96" cy="97" rx="8" ry="4" fill="#ff805c" stroke="none"/>`
const ears = `<path fill="#ffaf56" d="M93 71C83 38 88-3 103 4Q123 13 108 66"/>
<path fill="#ff806e" stroke="none" d="M99 63Q91 10 103 13Q114 23 105 62Z"/>
<path fill="#ffbd6a" d="M77 87C49 79 3 33 17 20Q35 2 91 71"/>
<path fill="#ff846b" stroke="none" d="M78 77Q17 37 25 26Q34 17 82 71Z"/>`
const tail = `<path fill="#fff4d1" d="M49 146C22 146 14 126 23 111L29 116Q32 99 40 100Q57 107 51 130Z"/>`
const dashRabbit = `${tail}
<path fill="#d67536" d="M87 154Q90 174 68 179L55 200Q44 207 42 196L52 166 63 145Z"/>
<path fill="#ffb259" d="M99 126Q139 105 151 133Q161 154 146 155Q138 154 137 139L117 150"/>
<path fill="#fba84d" d="M81 102Q75 117 51 122C14 140 54 184 91 167Q125 154 124 113Z"/>
<path fill="#fff1c9" stroke="none" d="M95 118Q97 152 58 162Q73 177 104 158Q129 141 121 119Z"/>
<path fill="#ffb259" d="M68 133Q51 121 36 144L25 165Q9 151 5 164Q3 174 25 184Q33 187 46 168Q80 167 76 147"/>
<path fill="#fff1c9" stroke="none" d="M7 164Q10 156 24 167L20 180Q5 174 7 164"/>
<path fill="#ffb259" d="M97 138Q114 122 132 138Q146 153 132 162Q121 164 121 150Q104 161 94 155"/>
<path fill="none" d="M127 160L126 155M137 156L133 151M8 171L13 167"/>
${ears}${rabbitFace}`
const birdHead = `<path fill="#422733" d="M191 51Q160 29 128 47Q143 27 166 31Q144 17 122 21Q150 5 173 22L148 4Q181 4 204 34Z"/>
<path fill="#f6a649" stroke="none" d="M190 36Q166 15 142 17Q169 18 190 30L169 11Q191 21 197 35Z"/>
<path fill="#af582b" d="M166 64Q165 35 191 30Q217 23 227 53L210 68"/>
<path fill="#fff1cc" stroke="none" d="M170 65Q179 38 203 39Q221 37 226 59L209 73 197 87Z"/>
<path fill="#f3723c" stroke="none" d="M170 62L197 55 184 69Z"/>
${eye(202, 53, 10)}
<path d="M189 40Q200 32 207 37" fill="none"/>
<path fill="#ff7651" d="M211 65L240 85Q223 88 211 65Z"/>
<path fill="#ffd372" d="M211 65Q225 49 267 50L218 67Z"/>
<path d="M217 62L260 51" stroke-width="2"/>`
const feathers = `<path fill="#543141" d="M130 107Q54 82 4 40Q45 43 100 73L26 28Q95 39 152 94Z"/>
<path fill="#fff1c9" stroke="none" d="M29 49L104 87 67 73ZM48 38Q90 51 126 80L93 62Z"/>`
const wing = `<path fill="#64372c" d="M165 100Q153 77 120 95L64 126Q103 135 146 116Q167 111 165 100Z"/>
<path fill="#fff0c6" stroke="none" d="M82 125L125 101Q142 93 152 97L132 101 120 112 104 115ZM107 124L128 112 149 105 137 114Z"/>
<path fill="#c66c33" stroke="none" d="M106 104L134 91 151 91 123 99Z"/>`
const dashBird = `${feathers}
<path fill="#ef9434" d="M120 125L98 164 71 154Q61 143 53 150L61 156 44 155Q35 160 43 164L65 163 50 171Q49 177 57 177L74 165 98 177Q104 179 109 171L134 131Z"/>
<path fill="#ffa739" d="M151 131L182 150 205 128Q215 119 227 125L237 133Q238 141 229 138L217 133 226 144Q227 151 219 148L206 137 191 159Q185 166 176 161L141 143Z"/>
<path fill="#bd682e" d="M82 111Q117 83 146 90Q166 85 167 55L215 70Q203 91 199 105Q174 159 110 136Z"/>
<path fill="#fff1cc" stroke="none" d="M106 127Q164 123 179 70L216 64Q208 74 195 107Q168 152 116 135Z"/>
${birdHead}<path d="M213 69Q205 82 199 105" fill="none"/>${wing}`
const softRabbit = `<g transform="translate(7 16) scale(.94)">
<circle cx="35" cy="145" r="16" fill="#fff1c9"/>
<path fill="#db7431" d="M95 157Q125 199 98 196L71 179Z"/>
<path fill="#ffb055" d="M116 100Q131 161 87 177Q38 189 35 153Q30 129 74 104Z"/>
<ellipse cx="89" cy="147" rx="23" ry="28" fill="#fff1c9" stroke="none"/>
<path fill="#ffb055" d="M60 138Q26 131 23 172Q4 177 9 187Q16 201 36 188L46 172Q87 180 77 151"/>
<path fill="#ffb055" d="M107 127Q145 107 149 128Q149 142 117 141M92 140Q135 134 130 155Q127 168 94 155"/>
<g transform="translate(-41 -16) scale(1.33 1.18)">${ears}${rabbitFace}</g></g>`
const softBird = `<g transform="translate(10 7) scale(.94)">
<path d="M116 122L97 158 77 151M146 127L171 160 198 160M174 160L163 166M80 152L68 156" fill="none" stroke="#ad5023" stroke-width="10"/>
<path fill="#5a3330" d="M118 114Q27 107 2 66L57 78Q22 55 18 45Q96 57 134 101Z"/>
<path fill="#fff1cc" stroke="none" d="M16 73L44 80 36 86ZM34 53L64 63 57 69Z"/>
<path fill="#a7542c" d="M72 98Q134 97 151 57L211 80Q195 145 128 141Q96 138 72 98Z"/>
<ellipse cx="157" cy="104" rx="41" ry="30" fill="#fff1cc" stroke="none"/>
<g transform="translate(-76 -3) scale(1.26)">${birdHead}</g>
<path fill="#633528" d="M149 101Q133 73 70 105Q93 129 132 119Q155 114 149 101Z"/>
<path fill="#ffce85" stroke="none" d="M86 106L116 96 106 105ZM103 113L132 102 121 112Z"/></g>`
// Black-tailed jackrabbit at full extension. Keep the dark ear tips and
// long feet distinct even at the small size beside the area heading.
const desertHare = `<g stroke="#583029" stroke-width="2.4">
  <path fill="#b36437" d="M96 151Q94 175 66 183L48 204Q40 212 27 207Q24 203 32 199L51 172 64 144Z"/>
  <path fill="#c67437" d="M139 124Q164 117 184 129L201 146Q204 154 194 154L176 141 140 142Z"/>
  <path fill="#392736" d="M55 144Q30 142 24 119Q44 118 62 130Z"/>
  <path fill="#fff1cf" stroke="none" d="M29 125Q44 128 52 138L48 142Q36 139 29 125"/>
  <path fill="#dc8b42" d="M36 154Q35 132 58 122C84 112 102 124 127 97L154 111C150 142 132 164 99 162Q86 160 70 166Z"/>
  <path fill="#ae603a" stroke="none" d="M43 137Q54 120 82 121Q106 122 120 107Q111 125 82 129L87 125Q59 124 43 137"/>
  <path fill="#fff0c8" stroke="none" d="M69 155Q106 158 123 131L136 104 153 110Q142 166 98 160L78 161Z"/>
  <path fill="#f1a451" d="M94 148C99 126 69 118 52 137L36 160 15 147Q3 140 3 151Q4 158 32 182Q38 187 46 180L63 165Q86 165 94 148"/>
  <path fill="#ffe5b8" stroke="none" d="M5 150Q6 143 18 151L12 160Q6 155 5 150M43 179L60 159Q77 159 90 152Q81 165 63 163Z"/>
  <path fill="#f1a451" d="M125 134Q133 129 146 139L164 148 192 148Q209 147 210 158Q210 165 200 164L161 163Q144 160 123 149"/>
  <path fill="#fff0c8" stroke="none" d="M187 150Q208 147 209 159Q209 163 200 163H185Z"/>
  <path fill="none" d="M201 163L199 159M10 157L14 153"/>
  <path fill="#e3914b" d="M140 85C118 59 104 6 120 3C138-1 155 49 154 82Z"/>
  <path fill="#f8876a" stroke="none" d="M144 76Q114 13 126 17Q140 23 149 75Z"/>
  <path fill="#372737" stroke="none" d="M114 27Q109 4 120 3Q131 1 142 24L130 17 132 23 123 15Z"/>
  <path fill="#f6ac5c" d="M129 97C92 87 31 41 48 25C62 11 117 53 144 84Z"/>
  <path fill="#ff937a" stroke="none" d="M126 88Q92 74 61 38Q69 26 134 84Z"/>
  <path fill="#392738" stroke="none" d="M62 56Q37 35 48 25Q56 16 84 34L65 31 70 37 58 34Z"/>
  <path fill="#eca052" d="M116 108L124 97 115 100Q131 69 156 70Q173 70 182 85L200 94Q204 103 193 108Q167 122 137 116"/>
  <path fill="#fff1cc" stroke="none" d="M133 109Q137 96 157 100Q170 103 182 93L199 95Q205 104 182 111Q153 122 133 109"/>
  <path fill="#fff3d5" stroke="none" d="M140 90Q150 74 166 80L175 89Q155 105 140 90"/>
  ${eye(158, 90, 7.5)}
  <path d="M147 78Q153 74 162 76M171 105Q182 112 193 99" fill="none" stroke-width="2.8"/>
  <path fill="#382337" d="M189 93Q194 90 202 94L196 100Z"/>
  <path fill="none" stroke-width="1.6" d="M182 101L211 105M181 104L205 113M147 107L125 110M145 104L121 102"/>
</g>`
const swiftBird = `${feathers}
<path stroke="#b84c22" stroke-width="8" fill="none" d="M128 114L91 146 58 124 47 128M57 124L44 119M147 120L173 156 211 144 225 150M212 144L226 141"/>
<path fill="#a95423" d="M63 112Q143 92 173 54L213 72Q175 152 63 112"/>
<path fill="#fff1cc" stroke="none" d="M87 115Q154 119 193 59L216 64Q178 145 87 115"/>
<g transform="translate(9 1) scale(.96)">${birdHead}</g>
<g transform="translate(-10 -8)">${wing}</g>`
window.characterPairs = {
  D: [dashRabbit, dashBird, '#472a29', 3.2],
  F: [softRabbit, softBird, '#64352a', 2.6],
  G: [desertHare, swiftBird, '#64352a', 1.2],
}
