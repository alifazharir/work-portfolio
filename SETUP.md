# Local setup

## Start the frontend

Install Node.js 24. If pnpm is missing, a standard Node.js installation includes npm, which can install the project’s package manager.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Run these commands from the directory containing `package.json`. Open the URL printed by Vite. Append `admin/` to open the local studio. No environment file, server process beyond Vite, or database setup is required.

## Production build

```sh
pnpm test
pnpm build
pnpm preview
```

Use the HTTP URL printed by the preview command. Opening the HTML through a file browser does not provide the HTTP module and JSON loading environment the app expects.

## Browser checks

Install Chrome, start the dev server, then run the browser suite in a second terminal. Playwright Core uses the installed browser. Each run creates a disposable browser profile.

```sh
pnpm test:browser
```

The default test URL is `http://127.0.0.1:5173/`. To test a build served under a repository path, use PowerShell:

```powershell
$env:PORTFOLIO_TEST_URL = 'http://127.0.0.1:4173/portfolio/'
pnpm test:browser
```

Set `CHROME_PATH` to an existing Chromium executable if Chrome is installed in a custom location. Set `PORTFOLIO_SCREENSHOTS` to a directory to capture the homepage, mobile layout and studio. The normal build excludes the browser driver and test files.

The tests exercise JSON integrity, filtering, empty sections, links, routing, 320–1440 px layouts, reduced-motion settings, themes, editing, file upload and download, publication, cross-tab updates, conflict detection, section ordering, browser isolation and recovery from a failed content request.

## Data and resources

The public view loads the records and section definitions from JSON and merges local changes. Indonesian mode displays original content and loads `id.json` for fixed interface labels. English mode applies each record’s optional English values. The Indonesian studio loads on its own route. Where available, the browser’s Translator API can suggest English per field on request. Manual editing always works without translation credentials. The font, icons, photos and certificate previews are served locally. Gallery thumbnails load near the viewport. Scroll reveals and animated skills respect reduced motion.

For the offline Windows package, extract the whole archive and double-click **Buka Portofolio.cmd**. Python 3 starts a server at `http://127.0.0.1:4176/` and opens the site. Keep the command window open during review. Press Ctrl+C to stop it.

Theme settings use localStorage. Record overrides and uploaded files use IndexedDB, scoped to the site origin and base path. Clearing site data removes the local changes. Development, preview and deployed URLs can have distinct stores.

## Later Supabase setup

After frontend review, the integration will need a Supabase project with Postgres, Auth and Storage. The planned schema, first-admin provisioning and adapter work are described in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). The current frontend has no Supabase SDK dependency or credential inputs.
