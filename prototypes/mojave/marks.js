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
