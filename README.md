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
- Supabase Postgres for cloud saves (authentication integration is the next milestone)

## Supabase

The initial `lives` table is deployed to the connected Supabase project. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` to enable client integration when implemented. Row-level security restricts each save to its owner.

## Gameplay prototype

Character creation, yearly progression, attributes, money, relationships, random life events and decision consequences.

## Roadmap

1. Authentication and durable cloud saves.
2. Expanded education, careers, finance and relationships.
3. Family, legal, health-care and legacy systems.
4. Content balancing, automated tests, achievements and deployment.

This is an original project using life-simulation genre conventions; it does not copy proprietary game assets, text or branding.