# Portfolio

Ekta's portfolio — Astro + Three.js, deployed on Vercel. `npm install`, then `npm run dev` to work on it, `npm run build` to build.

- `/` — Home 1
- `/home-2` — Home 2
- `/styleguide` — every colour, type style and component, to review in one place

## Where things live

```
src/
  assets/                 Images (Astro optimises them at build time)
    playground/           Playground designs: drop an image here and it appears
    companies/            Company logos for the About me bubbles
    home/                 Home 2 portrait
  data/                   Content, no layout
    site.ts               Menu and social links
    companies.ts          Companies in About me (name, segment, industry, colour, position)
    playground.ts         Optional screen-reader descriptions for Playground designs
  styles/                 The design system
    tokens.css            Colours, fonts, type sizes, motion, layers
    typography.css        Type classes: .text-display, .text-h1 … .text-h6, .text-body-lg,
                          .text-body, .text-caption, .text-nav, .text-button
    motion.css            Shared animations (the rise-from-mask reveal)
    base.css              Reset, page defaults, .stage (the 1440 × 1024 design frame)
    index.css             Imports all of the above (the layout loads it)
    global.css            Home 1 only
  components/
    ui/                   Reusable pieces: Button, Reveal, MathSign, SocialLinks
    site/                 Site chrome: SiteHeader
    home2/                Home 2 sections: IntroHero, AboutSection, CompanyBubble,
                          PlaygroundSection, DesignCard
  layouts/BaseLayout.astro  Page shell: head, styles, header
  lib/playgroundLayout.ts   Places Playground designs automatically
  scripts/                Scroll and hover motion (scripts/home2 for Home 2)
  pages/                  One file per page
```

## Adding a Playground design

Put the image in `src/assets/playground/`. Designs play in file-name order, so
start the name with a number: `06-my-app.webp`. Size and position are worked out
from the image's shape. For a better screen-reader description than the file
name, add a line to `src/data/playground.ts`.

## Rules for styles

- Text always uses a class from `typography.css`; change a style there and it
  changes everywhere.
- Colours, fonts, sizes and easing come from `tokens.css` (`var(--color-…)`),
  never hard-coded in a component.
- Anything used more than once is a component in `src/components/ui`; a
  different look is a variant prop, not a copy. For example
  `<Button variant="primary | secondary | outline | link" size="sm | md | lg">`.
- Sizes are design px from the 1440 × 1024 Figma frame: `calc(N * var(--s))`.
- The only `style=""` attributes are per-item numbers (a bubble's position, a
  letter's delay), passed as CSS variables; the rules that use them live in CSS.
