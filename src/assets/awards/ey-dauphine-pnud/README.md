# Photos for the EY x Dauphine x PNUD award section

Drop the team photos in this folder (`.jpg`, `.jpeg`, `.png` or `.webp`).

- They appear in the carousel sorted by file name, so name them `01-podium.jpg`, `02-team.jpg`, ...
- Astro resizes and compresses them at build time, so full-size phone photos are fine.
- Optional: add a caption / alt text for a photo in `src/data/awards.json`, under `captions`,
  keyed by the file name (for example `"01-podium.jpg": "Our team on stage receiving the award"`).
- Until at least one photo is here, the live site hides the carousel. `npm run dev` shows placeholders.
