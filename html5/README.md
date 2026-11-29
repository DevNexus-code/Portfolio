# NEXUS — Standalone Static HTML5 / CSS3 / Vanilla JS Build

This folder contains a zero-dependency, static HTML5 / CSS3 / Vanilla JavaScript version of the **NEXUS** portfolio for **GOKULPRASANTH S**, suitable for **GitHub Pages** or any static web server alongside the Next.js + Supabase full-stack application at the repository root.

## Contents

- `index.html` — Semantic HTML5 landing page (`Person` JSON-LD, 3D portrait parallax stage, About, Skills, Filterable Projects, Experience & Additional Training, Education, Searchable Certifications, GitHub Verification notice, Contact form)
- `projects/*.html` — Individual static HTML5 case-study pages for all 6 projects
- `css/styles.css` — Self-contained CSS3 design system (`Space Grotesk`, `Inter`, `JetBrains Mono`)
- `js/data.js` & `js/app.js` — Vanilla JS project filtering, certification search, mobile navigation drawer, Resume modal (`<dialog>`), 3D tilt, and form validation
- `assets/` — Local portrait (`portrait.jpg`) and `.woff2` font files
- `404.html`, `robots.txt`, `sitemap.xml` — Static hosting error and crawler files

## Local Preview or GitHub Pages Deployment

- Open `html5/index.html` locally via any static file server (for example `npx serve html5` or Python `python -m http.server -d html5 8080`).
- For **GitHub Pages**, publish the `html5/` directory as the static root (or copy its contents into your `gh-pages` branch) and replace `https://your-domain.example` in `robots.txt` and `sitemap.xml` with your actual GitHub Pages URL.

> **Note:** Dynamic features requiring server authentication and PostgreSQL persistence (`/admin`, Supabase Auth, Storage uploads, server-side contact message inbox, and GitHub DB sync) live in the root Next.js + Supabase application.
