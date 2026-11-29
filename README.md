# NEXUS — Developer Portfolio & Admin Platform

Personal developer portfolio and protected administration platform for **GOKULPRASANTH S** (`Python Full Stack Developer | MERN Stack Developer | Full Stack Web Developer`).

Built with **Next.js 16 (App Router + TypeScript)**, **Tailwind CSS v4**, **Three.js** (lazy-loaded 3D hero portrait stage with static fallback and `prefers-reduced-motion` support), and **Supabase** (PostgreSQL, Auth, Row Level Security, and Storage).

---

## Project Folder Structure

```text
Portfolio/
├── html5/                                 # Standalone static HTML5 / CSS3 / Vanilla JS build
│   ├── assets/                            # Local portrait.jpg and .woff2 fonts
│   ├── css/styles.css                     # Self-contained NEXUS CSS3 design system
│   ├── js/                                # Static data.js & interactive app.js
│   ├── projects/*.html                    # Static HTML5 case-study pages
│   ├── index.html, 404.html, robots.txt, sitemap.xml
├── public/
│   └── images/
│       └── portrait-placeholder.svg       # Non-fabricated configurable silhouette placeholder
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql         # Core tables, constraints, indexes, updated_at triggers
│   │   └── 002_rls_and_storage.sql        # Strict RLS policies + portfolio-media Storage bucket
│   └── seed.sql                           # Verified initial content for GOKULPRASANTH S
├── src/
│   ├── __tests__/
│   │   └── portfolio.test.ts              # Unit & security validation test suite (Vitest)
│   ├── app/
│   │   ├── admin/
│   │   │   ├── login/page.tsx             # Supabase Auth admin login (no public signup)
│   │   │   ├── actions.ts                 # Protected Server Actions for CRUD & cache invalidation
│   │   │   └── page.tsx                   # Protected Admin Dashboard route
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   ├── github/sync/route.ts   # Admin-only GitHub public repo sync into Supabase
│   │   │   │   └── upload/route.ts        # Admin-only file upload with MIME + magic-byte checks
│   │   │   ├── contact/route.ts           # Validated contact submission (honeypot + rate limit)
│   │   │   └── github/route.ts            # Cached public GitHub REST proxy
│   │   ├── projects/[slug]/
│   │   │   ├── loading.tsx                # Case study loading skeleton
│   │   │   └── page.tsx                   # Dynamic case study page + JSON-LD + SEO metadata
│   │   ├── error.tsx                      # App Router error boundary
│   │   ├── globals.css                    # NEXUS design tokens & reduced-motion rules
│   │   ├── icon.tsx                       # Generated favicon
│   │   ├── layout.tsx                     # Root layout, Space Grotesk + Inter fonts, base SEO
│   │   ├── loading.tsx                    # App loading fallback
│   │   ├── not-found.tsx                  # Custom 404 route
│   │   ├── opengraph-image.tsx            # Dynamic Open Graph share card
│   │   ├── page.tsx                       # Main portfolio landing page + Person JSON-LD
│   │   ├── robots.ts                      # Dynamic robots.txt (/admin and /api disallowed)
│   │   └── sitemap.ts                     # Dynamic sitemap.xml including project case studies
│   ├── components/
│   │   ├── admin/                         # Admin Login, Upload field, and CRUD management tabs
│   │   ├── hero/                          # Hero section, Three.js 3D portrait stage & fallback
│   │   ├── layout/                        # Sticky Navbar, mobile drawer, Footer
│   │   ├── sections/                      # About, Skills, Projects, Experience, Education, Certs, GitHub, Contact
│   │   └── ui/                            # Reveal animation & Resume modal button
│   ├── data/
│   │   └── seed-portfolio.ts              # Verified fallback dataset when Supabase env is unset
│   ├── lib/
│   │   ├── auth/admin.ts                  # Server-only Supabase Auth + admin_users verification
│   │   ├── supabase/                      # public, client, server, service, and config helpers
│   │   ├── github.ts                      # GitHub REST API client, TTL cache, rate-limit handler
│   │   ├── portfolio-data.ts              # Cached Next.js 16 `'use cache'` data access layer
│   │   ├── rate-limit.ts                  # Sliding-window rate limiter & IP hash utility
│   │   └── validation.ts                  # Zod schemas, magic-byte file validator, URL checks
│   ├── proxy.ts                           # Next.js 16 request proxy refreshing /admin sessions
│   └── types/portfolio.ts                 # Shared TypeScript interfaces
├── .env.example                           # Safe environment template (no secrets committed)
├── next.config.ts
├── package.json
└── vitest.config.ts
```

---

## Local Setup Instructions

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create `.env.local`**

   Copy `.env.example` to `.env.local` and supply your Supabase credentials:

   ```bash
   cp .env.example .env.local
   ```

   - `NEXT_PUBLIC_SITE_URL`: `http://localhost:3000` (or your production domain on Vercel).
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon/public key.
   - `SUPABASE_SERVICE_ROLE_KEY`: **Server-only** service role key (used strictly on the server for `/api/contact` persistence; never prefix with `NEXT_PUBLIC_`).
   - `GITHUB_TOKEN` *(optional, server-only)*: Public-repo read-only GitHub PAT to increase GitHub REST API rate limits from 60 to 5,000 requests/hour.

3. **Run development server**

   ```bash
   npm run dev
   ```

   > **Note:** Even before Supabase is connected, the public portfolio builds and renders cleanly using the verified seed bundle in `src/data/seed-portfolio.ts`. Admin authentication, file uploads, and contact form persistence require Supabase to be configured.

4. **Run verification checks**

   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```

---

## Database Migration Instructions (Supabase Free)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and execute the files in order:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_rls_and_storage.sql`
   3. `supabase/migrations/003_mega_digital_library.sql`
   4. `supabase/seed.sql`

This creates all 14 tables, triggers, indexes, strict Row Level Security policies (`is_published = true` public read; `public.is_active_admin()` write control), and the `portfolio-media` Storage bucket (5 MB limit, allowed PNG/JPEG/WebP/AVIF/PDF MIME types).

---

## MEGA Cloud Digital Library Setup

The **My Digital Library** section (`#library`) integrates with MEGA Cloud strictly read-only on the server via `megajs` (`/api/library` and `/api/library/file`) and never exposes MEGA credentials or session tokens to frontend JavaScript.

- **Recommended (Public Shared Links):** Add approved MEGA shared folder/file URLs in `/admin` → **Digital Library** (or set server-only `MEGA_SHARED_URLS` in `.env.local` / Vercel env vars).
- **Optional (Server-Side Private Account + Mandatory Allowlist):** Set server-only `MEGA_EMAIL`, `MEGA_PASSWORD`, and `MEGA_APPROVED_FOLDERS` (comma-separated folder names). Full private account access is blocked if `MEGA_APPROVED_FOLDERS` is omitted.
- **Public Approval Control:** Public visitors only see items marked **Approved Public** and **Published**. Existing MEGA files are never modified or deleted.

---

## Admin Initialization Instructions

Public admin registration is intentionally disabled. To grant access to your admin account:

1. In Supabase Dashboard, go to **Authentication → Providers → Email** and ensure Email sign-in is enabled (and disable public Signups if desired under **Authentication → Sign In / Providers**).
2. Under **Authentication → Users**, click **Add user → Create new user** with your email and a strong password. Copy the created user's `UUID`.
3. In **SQL Editor**, insert that exact user into `public.admin_users`:

   ```sql
   insert into public.admin_users (id, email, role, is_active)
   values ('<PASTE_AUTH_USER_UUID>', '<YOUR_ADMIN_EMAIL>', 'owner', true);
   ```

4. Visit `/admin/login` and sign in. Once logged in, you can:
   - Upload your real cutout portrait (`Hero 3D Portrait Cutout`) under **Profile & Resume** to replace the configurable 3D placeholder.
   - Upload your PDF resume under **Profile & Resume**.
   - Upload project screenshots, certificate images, and manage all content live.

---

## GitHub Integration Setup

1. In `/admin` → **GitHub Sync**, enter your confirmed GitHub username (`DevNexus-code` is pre-populated from the resume; change it if another account is active).
2. Check **Confirm this GitHub account belongs to me** only after verifying ownership.
3. Click **Save & Sync Public Repositories**.
4. Optionally override auto-detected descriptions, toggle visibility/featured flags, or link repos.
5. *(Optional)* Set `GITHUB_TOKEN` in Vercel environment variables (server-only) if you want higher GitHub API rate limits.

---

## Deployment Instructions (Vercel Free)

1. Push this repository to a GitHub repository.
2. In [Vercel](https://vercel.com), import the repository (**Framework Preset: Next.js**).
3. Configure Environment Variables in **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://your-project.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (mark sensitive/server-only)
   - `GITHUB_TOKEN` *(optional)*
4. Deploy. Vercel runs `npm run build` automatically on the Free Hobby tier.

### Optional Custom Domain Configuration

1. In Vercel **Project Settings → Domains**, add your domain (e.g. `nexus.yourdomain.com` or root apex).
2. Point your DNS `A` / `CNAME` records as instructed by Vercel.
3. Update `NEXT_PUBLIC_SITE_URL` in Vercel env vars and **Canonical Base URL** in `/admin` → **SEO & Settings** so canonical tags, Open Graph URLs, `robots.txt`, and `sitemap.xml` match your domain.
