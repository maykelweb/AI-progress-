# Global Tech Layoffs Weekly Dashboard

A very small static dashboard for exploring global tech layoffs week by week from 2020 onward. It fetches a public Layoffs.fyi-derived CSV, aggregates events by ISO week, and lets the viewer switch between all years or individual year-long views.

## View it online

This repository is ready to publish with GitHub Pages. After this branch is merged to `main`, enable **Settings → Pages → Source: GitHub Actions** in the GitHub repository if it is not enabled already. The included workflow will deploy the static dashboard and GitHub will show the live URL in the workflow summary.

Because this workspace does not have a configured git remote or hosting credentials, I cannot publish the site to an external URL directly from here. The site itself is fully static, so it can also be dragged into Netlify, Vercel, Cloudflare Pages, or any static host.


## Fix GitHub Pages 404

If GitHub Pages shows `404 File not found`, check these items first:

1. Confirm the repo contains `index.html` at the repository root.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push this branch again, or run **Actions → Deploy static dashboard to GitHub Pages → Run workflow** manually.
4. Open the deployment URL from the workflow summary after the workflow succeeds.

The workflow now packages only the static files GitHub Pages needs and includes `.nojekyll` so GitHub Pages serves the files exactly as uploaded.

## Run locally

Open `index.html` in a browser, or serve the folder with any static server:

```bash
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## Notes

- The dashboard uses `total_laid_off` values only when a dated event has a known numeric layoff count.
- The source CSV is loaded in the browser from GitHub raw content. If the live request fails, the app falls back to a tiny bundled sample so the UI remains usable.
- Attribution: data is based on the Layoffs.fyi community layoff tracker dataset mirrored in the linked CSV.
