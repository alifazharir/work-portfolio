# GitHub Pages deployment

The frontend builds into `dist/`. The site serves static HTML, JavaScript, CSS, fonts and JSON. The studio works as a local simulation on a deployed site.

## Publish when ready

1. Place the project contents at the root of a GitHub repository. Include the hidden `.github/` directory and the pnpm lockfile.
2. In repository **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source.
3. Push to `main`, or select **Actions → Deploy portfolio to GitHub Pages → Run workflow**. If the default branch uses another name, update the workflow trigger.
4. The build job installs locked dependencies, runs model tests, reads the Pages base path, builds the app and uploads `dist/`. The deployment job publishes that artifact.
5. Open the deployment URL from the workflow. Visit the studio, open a research detail, refresh a section page and switch themes. Local studio edits are visible within the editing browser.

GitHub provides the workflow token. No repository secrets or Supabase variables are required for this version. The workflow uses the Pages configuration step to derive the path for both project and account sites. [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Vite static deployment](https://vite.dev/guide/static-deploy.html)

## Routes and refreshes

The build emits a physical `index.html` for `admin/` and each public page. GitHub Pages can therefore open or refresh known routes directly. A `404.html` entry renders the application's missing-page view for unknown paths.

Public routes include `work/`, `research/`, `projects/`, `experience/`, `about/`, `recognition/`, `activities/`, `skills/` and `contact/`. Navigation includes a section when it has published content. The homepage also has section anchors.

## Check a project path locally

```powershell
$env:PAGES_BASE_PATH = '/portfolio/'
pnpm build
pnpm preview
```

Open `http://localhost:4173/portfolio/` using the port printed by Vite. Test a nested route such as `/portfolio/research/`. Clear the PowerShell variable with `Remove-Item Env:PAGES_BASE_PATH` when returning to a root-path build.

For this frontend phase, modifying the shared JSON seed on GitHub requires publishing the updated static files. Browser-local studio edits appear immediately on the same origin. In the planned Supabase phase, shared content changes will be fetched from the database at runtime.
