# Personal homepage

A minimal, content-first research homepage built with Jekyll. Content lives in
`_config.yml` and `_data/` — you rarely touch the templates.

## Edit your content
- **Identity, links, accent color, photo** — `_config.yml` (top block).
- **Publications** — `_data/publications.yml` (set `selected: true` to feature one on the homepage).
- **News** — `_data/news.yml`.
- **Bio paragraph** — `index.html`.
- **Profile photo / paper thumbnails** — drop files in `assets/img/` and `assets/pubs/`, then point to the path.

Change the whole site's accent by editing `accent:` in `_config.yml` (one place).

- **Research threads** (homepage cards) — `_data/research.yml`; papers join a thread via `thread:` in `publications.yml`.
- **CV** — replace `assets/cv.pdf` and update `cv_updated` in `_config.yml`.

News dates are month-level and every entry carries a source comment
(`[cv]`, `[sp]` = co-author's news page, `[arx]` = arXiv id). Keep that habit.

## Preview locally (Windows, Ruby 3.3 from RubyInstaller)

    bundle config set --local path vendor/bundle
    bundle install
    bundle exec jekyll serve

Then open <http://localhost:4000>. Site chrome (theme, reveal, filters) is `assets/js/site.js`.

## Deploy (GitHub Pages)
1. Create a GitHub repo and push this folder to `main`.
2. Repo → Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. The included workflow (`.github/workflows/pages.yml`) builds and deploys on every push.

## Link a custom domain (later)
1. Add a file named `CNAME` at the repo root containing only your domain (e.g. `chanwoohwang.dev`).
2. At your registrar, point DNS at GitHub Pages (4 `A` records + a `www` CNAME).
3. Repo → Settings → Pages → set the custom domain and enable **Enforce HTTPS**.
