// Design tokens for the M2 prototypes, written as a Tailwind v4 theme so the block can be
// copied into the app's public stylesheet (#57). Loaded before Tailwind's browser build.
const THEME = String.raw`
@import "tailwindcss";

@theme static {
  /* Neutrals */
  --color-ink: #1d2733;          /* body text and headings */
  --color-ink-soft: #4b5563;     /* secondary text on cream and sand */
  --color-cream: #fffaf0;        /* cards */
  --color-sand: #f7eedc;         /* page background */
  --color-line: #e6d8bd;         /* card borders, dividers (decoration) */
  --color-control-line: #8a7a5c; /* form control borders, 3:1 on cream and white */

  /* Brand */
  --color-teal-800: #0f4f4e;     /* hero shade, footer; white text */
  --color-teal-600: #187572;     /* links on cream */
  --color-teal-300: #5ec2bb;     /* band */
  --color-coral-400: #f07a6a;    /* band */
  --color-red-600: #c42f27;      /* CTA; white text */
  --color-red-700: #a3241d;      /* CTA hover */
  --color-sun-300: #f8d466;      /* band, logo sun */
  --color-sun-500: #e9a91c;      /* logo rays, decoration only */

  /* Chips */
  --color-age-bg: #ece4ff;   --color-age-fg: #50308f;    /* Age Range */
  --color-free-bg: #d4f2c2;  --color-free-fg: #1f5a1b;   /* Free */
  --color-group-bg: #fdeeb3; --color-group-fg: #1d2733;  /* Age Group */
  --color-note-bg: #fff1c9;  --color-note-fg: #5c4300;   /* Translation Note */

  /* Category tints: tile, header band and card art backgrounds; ink text on all */
  --color-cat-parks-playgrounds: #d2efb5;
  --color-cat-libraries: #c7dcfb;
  --color-cat-museums-attractions: #f9d2e2;
  --color-cat-indoor-play: #e0d5f7;
  --color-cat-sports-swim: #bde9e2;
  --color-cat-music-arts: #fde6a6;
  --color-cat-healthcare: #ffd6d0;
  --color-cat-family-assistance: #cdeedd;
  --color-cat-childcare-education: #fddcc0;
  --color-cat-fallback: #f3e3c3;

  /* Type */
  --font-display: var(--fp-display, 'Fredoka'), ui-rounded, system-ui, sans-serif;
  --font-body: var(--fp-body, 'Nunito'), ui-sans-serif, system-ui, sans-serif;
  --text-display: clamp(2.25rem, 1.5rem + 3.5vw, 4rem);
  --text-display--line-height: 1.02;
  --text-h1: clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem);
  --text-h1--line-height: 1.1;
  --text-h2: 1.5rem;
  --text-h2--line-height: 1.2;
  --text-h3: 1.1875rem;
  --text-h3--line-height: 1.25;
  --text-body: 1.0625rem;
  --text-body--line-height: 1.55;
  --text-small: 0.9375rem;
  --text-small--line-height: 1.45;
  --text-chip: 0.875rem;
  --text-chip--line-height: 1.2;

  /* Radii */
  --radius-chip: 999px;
  --radius-control: 0.875rem;
  --radius-card: 1.5rem;
  --radius-band: 2rem;

  /* Shadows */
  --shadow-card: 0 1px 0 rgb(29 39 51 / 0.06), 0 6px 18px -8px rgb(29 39 51 / 0.18);
  --shadow-pill: 0 2px 0 rgb(29 39 51 / 0.12);
}

/* Font pairings under comparison (prototype only) */
html.fp-1 { --fp-display: 'Fredoka'; --fp-body: 'Nunito'; }
html.fp-2 { --fp-display: 'Baloo 2'; --fp-body: 'Nunito Sans'; }
html.fp-3 { --fp-display: 'Chewy'; --fp-body: 'Atkinson Hyperlegible'; }

@layer base {
  html { background: var(--color-sand); color: var(--color-ink); font-family: var(--font-body); font-size: 100%; }
  body { font-size: var(--text-body); line-height: var(--text-body--line-height); }
  h1, h2, h3, .font-display { font-family: var(--font-display); font-weight: 600; letter-spacing: -0.01em; }
  html.fp-3 h1, html.fp-3 h2, html.fp-3 h3, html.fp-3 .font-display { font-weight: 400; letter-spacing: 0; }
  a { color: var(--color-teal-600); text-decoration-line: underline; text-underline-offset: 0.18em; }
  :focus-visible { outline: 3px solid var(--color-ink); outline-offset: 2px; border-radius: 0.375rem; }
}

@utility chip {
  display: inline-flex; align-items: center; gap: 0.3em;
  padding: 0.3em 0.75em; border-radius: var(--radius-chip);
  font-size: var(--text-chip); line-height: var(--text-chip--line-height); font-weight: 700;
  white-space: nowrap;
}
@utility card {
  background: var(--color-cream); border: 1px solid var(--color-line);
  border-radius: var(--radius-card); box-shadow: var(--shadow-card);
}
@utility pill-title {
  display: inline-block; background: var(--color-cream); color: var(--color-ink);
  border-radius: var(--radius-chip); padding: 0.2em 0.8em; box-shadow: var(--shadow-pill);
}
`

document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&amp;family=Nunito:wght@400;600;700;800&amp;family=Baloo+2:wght@500;600;700;800&amp;family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&amp;family=Chewy&amp;family=Atkinson+Hyperlegible:wght@400;700&amp;display=swap">')
document.write(`<style type="text/tailwindcss">${THEME}</style>`)
document.write('<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"><\/script>')
