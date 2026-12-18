// A hand-drawn 川. The first stroke sweeps out and the centre vertical
// stops early. Size-specific outlines keep the counters open on the taskbar.
export function seal(px=256){
  const small=px<=24
  const left=small
    ? 'M60 55 Q60 48 66 49 L90 56 L90 108 C90 162 74 191 39 209 Q33 211 36 204 C54 176 60 150 60 108 Z'
    : 'M62 53 Q60 47 66 48 C75 49 89 54 93 59 Q96 62 93 68 C90 77 91 92 90 108 C89 158 74 190 37 207 Q32 209 35 204 C61 176 65 140 65 99 C65 77 65 65 62 53 Z'
  const middle=small
    ? 'M115 68 Q115 63 121 64 L145 71 L145 170 Q145 183 130 190 Q115 185 115 173 Z'
    : 'M117 69 Q115 63 121 64 Q138 67 146 74 Q149 77 146 83 C142 98 145 146 144 165 C144 175 138 186 131 190 Q128 192 125 189 C120 184 116 175 117 165 C119 141 121 91 117 69 Z'
  const right=small
    ? 'M171 43 Q171 39 177 40 L203 48 L203 188 Q203 206 186 217 Q171 208 171 188 Z'
    : 'M170 45 Q168 39 175 40 C186 42 200 47 205 53 Q208 56 205 62 C199 77 203 150 202 181 C202 198 196 210 188 216 Q185 219 182 216 C175 209 171 198 172 184 C175 143 175 69 170 45 Z'
  return `<defs>
    <linearGradient id="cinnabar" x1="0" y1="0" x2=".4" y2="1">
      <stop stop-color="#f35636"/><stop offset="1" stop-color="#de3928"/>
    </linearGradient>
  </defs>
  <rect x="5" y="5" width="246" height="246" rx="54" fill="url(#cinnabar)"/>
  <path d="${left} ${middle} ${right}" fill="#fff9ec"/>`
}
