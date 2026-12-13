# Alif Azhari · Personal portfolio

The bilingual portfolio combines the original CV with selected material from the owner’s LinkedIn profile. It opens in Indonesian and remembers the ID or EN selection. The Indonesian studio works entirely in the current browser. Author content in **Teks utama**, then review optional English equivalents under **Versi Inggris**. English expressions entered in the main form stay as typed. No environment file or Supabase account is required.

## Run locally

Use Node.js 24 and pnpm 11.25.0 in the directory that contains `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. Append `admin/` for the studio. Use `pnpm test`, `pnpm build` and `pnpm preview` to test and serve a production build. The Windows offline preview package also includes a launcher for users with Python 3.

## Review the frontend

1. Scroll the homepage to see each section fade into view. The site honors the operating system’s reduced motion preference.
2. Selected work and Achievements each start with three entries. Use Show all to expand either list. Certifications shows every published entry. Filter Selected work between projects and research. Click a card for details and any attached images. Charts illustrate the topics and do not report empirical results.
3. Drag the work timeline or use its arrows. The latest role starts at the right. Explore credentials by expanding a row, then select an image to enlarge it. Use the arrow keys to browse and Escape to return.
4. Open a small card under Organizations & service for the full description. The Contact link in the menu takes you to the footer.
5. Open Local studio in a second tab. Save a draft, publish it and observe changes in the first tab. Only tabs in the same browser profile, site origin and base path share these edits. A separate browser profile sees the original content.

## Project map

| Path | Purpose |
| --- | --- |
| `public/content/records.json` | Original text grouped by collection, with optional English fields in `en` and gallery captions in `caption_en`. |
| `public/content/sections.json` | Section titles, order and visibility. |
| `public/content/id.json` | Dictionary for fixed public interface labels and skill symbols. Studio text is rendered directly. |
| `public/media/`, `public/icons/` | Local copies of selected portfolio images and brand marks. |
| `src/data/service.js` | Data interface used by the public pages and studio. |
| `src/data/browser-store.js` | JSON loading, IndexedDB transactions, image resolution and updates across tabs. |
| `src/data/model.mjs` | Collection relationships, validation, ordering and publication rules. |
| `src/Public.jsx`, `src/Interactive.jsx`, `src/Graphics.jsx` | Public sections, timeline, animated skills and illustrations. |
| `src/Gallery.jsx`, `src/Media.jsx`, `src/ScrollReveal.js` | Image viewer, lazy media and accessible scroll effects. |
| `src/Admin.jsx` | Local editor, gallery management and simulated publishing. |
| `database/proposed/` | Draft SQL for a later Supabase review. |
| `tests/` | Model, media and browser checks. |

## Further reading

- [Content inventory, sources and privacy decisions](CONTENT_INVENTORY.md)
- [Local setup and test commands](SETUP.md)
- [GitHub Pages deployment](DEPLOYMENT.md)
- [Data contract and planned database](DATABASE_SCHEMA.md)
- [Studio guide](ADMIN_GUIDE.md)

The repository contains only public-facing assets for the static build. Keep original private documents outside `public/`. GitHub Pages will serve files in that directory even when a local browser hides an entry. Change the source files and rebuild to change the shared baseline. Shared media, access controls and remote publishing are deferred.

The MySQL, RStudio, Photoshop and Canva icons come from [Devicon](https://github.com/devicons/devicon/tree/v2.17.0/icons). Product names and logos belong to their respective owners.
