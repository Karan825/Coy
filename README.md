# Coy Discover

A full-stack mutual-discovery web application inspired by **Coy**, built with Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, Prisma, and SQLite.

Designed around Coy's core promise: **you never know who liked you unless the interest is mutual.**

---

## Features

- **Home & Primary Navigation**: Clean, responsive navigation with **Home** (intentional minimal placeholder), **Discover**, and **Matches** (desktop top navigation bar + mobile bottom tab bar).
- **Card-by-Card Discovery**: Displays one profile at a time with portrait photography, name, age, city/college, short bio, and interest tags.
- **Mobile Drag & Desktop Controls**:
  - Touch/pointer horizontal drag gestures with dynamic card rotation, `LIKE` / `PASS` indicators, and spring exit physics.
  - Desktop `Pass` / `Like` buttons and keyboard shortcuts (`←` to Pass, `→` to Like).
  - In-flight request locking prevents accidental duplicate swipe submissions.
- **Mutual Match Celebration**: Displays an animated `"It's a match!"` overlay with both profile photos only when a `LIKE` creates a mutual match.
- **Matches Screen**: Displays mutual matches with profile details and match timestamp, plus an empty state when no mutual matches exist yet.
- **Server-Side Privacy Enforcement**: Non-mutual incoming likes are stored only on the server (`IncomingLike`) and never exposed through `/api/feed`, `/api/matches`, error messages, or client state.
- **Persistent SQLite Storage**: All swipes, incoming likes, and mutual matches persist across browser refreshes and server restarts.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 + shadcn/ui-style primitives (`Button`, `Badge`)
- **Animations**: Framer Motion
- **Backend**: Next.js Route Handlers (`GET /api/feed`, `POST /api/swipe`, `GET /api/matches`)
- **Database & ORM**: SQLite + Prisma 6
- **Validation**: Zod
- **Testing**: Vitest

---

## Architecture Overview

```text
src/
├── app/
│   ├── page.tsx                  # Home placeholder screen
│   ├── discover/page.tsx         # Discover swipe experience
│   ├── matches/page.tsx          # Mutual matches screen
│   ├── globals.css               # Design tokens & base typography
│   ├── layout.tsx                # Root layout & Google fonts
│   └── api/
│       ├── feed/route.ts         # GET /api/feed
│       ├── feed/loop/route.ts    # POST /api/feed/loop
│       ├── swipe/route.ts        # POST /api/swipe
│       └── matches/route.ts      # GET /api/matches
├── components/
│   ├── layout/AppShell.tsx       # Responsive header & mobile tab bar
│   ├── discover/
│   │   ├── SwipeDeck.tsx         # Card stack, drag gestures, keyboard & API sync
│   │   ├── ProfileCard.tsx       # Profile card UI + LIKE/PASS overlays
│   │   └── MatchCelebrationModal.tsx
│   ├── matches/MatchesView.tsx   # Mutual matches grid & empty state
│   └── ui/                       # Reusable Button & Badge primitives
├── lib/
│   ├── constants.ts              # Demo user ID & default profile summary
│   ├── db.ts                     # Singleton Prisma client
│   ├── matching.ts               # Transactional feed, swipe, and match services
│   ├── seed.ts                   # Deterministic 32-profile + 10 incoming-like seed
│   ├── utils.ts                  # Classname & timestamp utilities
│   └── validation.ts             # Zod schemas & interest parser
└── types/index.ts                # Shared TypeScript interfaces

prisma/
├── schema.prisma                 # SQLite schema & relational constraints
├── migrations/                   # Prisma SQL migrations
└── seed.ts                       # CLI seed entrypoint

tests/
├── helpers/testDb.ts             # Isolated SQLite database helper for tests
├── matching.test.ts              # Service, concurrency, privacy & persistence tests
└── api.test.ts                   # Route handler & Zod validation tests
```

---

## Database Schema

Defined in [`prisma/schema.prisma`](prisma/schema.prisma):

- **`User`**: Represents the logged-in user (`user_coy_demo`), including display name, age, photo URL, bio, and city.
- **`Profile`**: Stores the 32 discoverable profiles (`id`, `name`, `age`, `photoUrl`, `bio`, `city`, JSON-encoded `interests`, `sortOrder`, `createdAt`).
- **`Swipe`**: Records each user decision (`swiperId`, `swipedProfileId`, `action: LIKE | PASS`, `createdAt`).
  - Enforces `@@unique([swiperId, swipedProfileId])` so a user can swipe on any profile at most once.
- **`IncomingLike`**: Stores pre-seeded incoming likes (`fromProfileId`, `toUserId`, `createdAt`) with `@@unique([fromProfileId, toUserId])`. Kept strictly server-side.
- **`Match`**: Stores confirmed mutual matches (`userId`, `matchedProfileId`, `createdAt`) with `@@unique([userId, matchedProfileId])`.

---

## Privacy Implementation

Privacy is enforced at the database query and API layers rather than hidden in the UI:

1. **`GET /api/feed`** queries `Profile` excluding profiles present in `Swipe` for the active user and selects **only** public profile fields (`id`, `name`, `age`, `photoUrl`, `bio`, `city`, `interests`). `IncomingLike` is never joined or returned.
2. **`POST /api/swipe`** executes inside `prisma.$transaction`. It records the `Swipe` first, returns `{ success: true, matched: false }` immediately for `PASS`, and checks `IncomingLike` **only** when `action === "LIKE"`. Non-mutual likes return `{ success: true, matched: false }` with zero indication of whether the other person has swiped.
3. **`GET /api/matches`** returns only rows from `Match` verified to have both a user `LIKE` and a reciprocal `IncomingLike`, exposing only public profile details and `matchedAt`.
4. **Error messages** (such as `409 Conflict` for duplicate swipes or `404` for missing profiles) are identical regardless of incoming-like status.

---

## API Documentation

### `GET /api/feed`

Returns all unswiped profiles for the active user in deterministic order.

**Response (`200 OK`)**

```json
{
  "profiles": [
    {
      "id": "profile_01",
      "name": "Aarav",
      "age": 23,
      "photoUrl": "/profiles/profile-01.jpg",
      "bio": "Building audio tools by day, hunting for the best filter kaapi in Indiranagar by evening.",
      "city": "Bangalore",
      "interests": ["Specialty Coffee", "Indie Music", "Cycling", "Film"]
    }
  ]
}
```

### `POST /api/feed/loop`

Re-queues non-matched profiles when the user reaches the end of the discovery deck so discovery can continue in a loop while preserving confirmed mutual matches.

---

### `POST /api/swipe`

Validates `{ profileId, action }` with Zod, records the swipe in a database transaction, and creates a `Match` if `action === "LIKE"` and a reciprocal `IncomingLike` exists.

**Request**

```json
{
  "profileId": "profile_02",
  "action": "LIKE"
}
```

**Response — Mutual Match (`200 OK`)**

```json
{
  "success": true,
  "matched": true,
  "match": {
    "id": "cm...",
    "matchedAt": "2026-11-30T10:35:00.000Z",
    "profile": {
      "id": "profile_02",
      "name": "Meera",
      "age": 22,
      "photoUrl": "/profiles/profile-02.jpg",
      "bio": "Architecture student who takes too many photos of warm sunlight and stray cats.",
      "city": "Mumbai",
      "interests": ["Architecture", "35mm Film", "Pottery", "Matcha"]
    }
  }
}
```

**Response — Non-Match or Pass (`200 OK`)**

```json
{
  "success": true,
  "matched": false
}
```

**Error Responses**

- `400 Bad Request` — Invalid JSON, invalid `action`, empty `profileId`, or self-referential swipe.
- `404 Not Found` — Target `profileId` does not exist.
- `409 Conflict` — User has already swiped on this profile.

### `GET /api/matches`

Returns mutual matches ordered newest first.

**Response (`200 OK`)**

```json
{
  "matches": [
    {
      "id": "cm...",
      "matchedAt": "2026-11-30T10:35:00.000Z",
      "profile": {
        "id": "profile_02",
        "name": "Meera",
        "age": 22,
        "photoUrl": "/profiles/profile-02.jpg",
        "bio": "Architecture student who takes too many photos of warm sunlight and stray cats.",
        "city": "Mumbai",
        "interests": ["Architecture", "35mm Film", "Pottery", "Matcha"]
      }
    }
  ]
}
```

---

## Setup & Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` if `.env` is not already present:

```bash
cp .env.example .env
```

Default `.env`:

```env
DATABASE_URL="file:./dev.db"
```

### 3. Run database migrations and seed data

```bash
npx prisma migrate dev
npm run db:seed
```

This seeds:
- **1 logged-in user** (`user_coy_demo`)
- **32 deterministic profiles** with locally hosted portraits in `public/profiles/`
- **10 pre-seeded incoming likes** (stored strictly in SQLite)

To reset the demo database back to the initial unswiped state at any time:

```bash
npm run db:reset
```

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (`/` for Home, `/discover` for Discover, `/matches` for Matches).

---

## Testing & Verification

Run the automated Vitest suite (tests run against isolated temporary SQLite databases and clean up automatically):

```bash
npm test
```

Run TypeScript type checking, ESLint, and production build:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Screenshots

- **Home (`/`)**: Minimal placeholder screen with `coy.` branding and responsive navigation.
- **Discover (`/discover`)**: Centered card stack with portrait photo, bio, interest tags, drag-to-swipe `LIKE`/`PASS` badges, action buttons, and keyboard shortcuts.
- **Match Celebration**: `"It's a match!"` modal showing both profile photos on mutual match.
- **Matches (`/matches`)**: Responsive grid of mutual matches with timestamps and an empty state when none exist yet.
