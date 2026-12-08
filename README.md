# LIFEVERSE

A text-first life simulator: every choice creates a different life.

## Quick start

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Stack

- Next.js 15, React 19 and TypeScript
- Tailwind CSS
- Supabase Auth (email magic links) and Postgres cloud saves

## Supabase configuration

Add your Supabase project URL and publishable (or legacy anon) key to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

The `public.lives` table is deployed in the connected project. Row-level security ensures users can only read and modify their own saves. The app keeps a local browser save and supports explicit cloud save/load after email-link sign-in. Configure the Supabase Auth Site URL and allowed redirect URLs to include the app's origin before using magic-link authentication.

## Gameplay prototype

- Character creation and birthplace selection
- Yearly progression and life-stage transitions
- Health, happiness, intelligence, appearance and discipline
- Relationships, reputation, cash, occupation and education
- Life events with consequential choices
- Local autosave and authenticated cloud save/load

## Roadmap

1. Deeper education, career, finance and relationship systems.
2. Family, legal, health-care and legacy systems.
3. Content balancing, automated tests, achievements and deployment.

This is an original project using familiar life-simulation genre conventions; it does not copy proprietary game assets, text or branding.
