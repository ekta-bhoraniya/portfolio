# Case studies

Each folder here is one card in the **Selected Work** section of Home 2.
Cards are shown in `order` (1 first). Edit the text in a folder's `index.md`
and save; the layout takes care of itself.

```
01-traia/
  index.md        ← the text
  thumbnail.jpg   ← the image (any name; jpg, png, webp or avif)
```

`index.md` looks like this:

```
---
title: "Designing Traia: From Idea to First Launch"
tags: ["Product Design", "UX", "MVP Building"]
description: "One or two sentences about the project."
thumbnail: ./thumbnail.jpg
link: https://example.com/case-study
order: 1
---
```

- **title**: shown in capitals on the card.
- **tags**: shown joined with " · ".
- **description**: keep it to about two lines.
- **thumbnail**: optional. Leave the line out to show a grey placeholder.
  Images should be 4:3 (1600 × 1200 for sharp screens, or any size at that shape).
- **link**: optional. Clicking the card opens this page in a new tab.
  Leave it out and the card isn't clickable.
- **order**: position in the row.
- **published**: optional. Add `published: false` to hide a card.

To add a case study, copy a folder, rename it and edit its `index.md`.
To remove one, delete its folder (or set `published: false`).
If a field is missing or mistyped, the build stops and names the file.
