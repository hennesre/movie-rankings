# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this app does

Stack-rank your movie preferences using pairwise binary search. Add a movie, answer a few "which is better?" comparisons, and it slots into your ranked list at the right position. Uses O(log n) comparisons instead of manually dragging items around.

## Commands

```bash
npm start    # Start Express server on port 3000
npm run dev  # Same as npm start (no hot reload)
```

## Stack

- **Backend:** Express + better-sqlite3
- **Frontend:** Vanilla HTML/CSS/JS (served as static files from `public/`)
- **Database:** SQLite file at `server/movies.db` (persists across restarts)

## Architecture

```
server/
└── index.js       # Express server, API routes, rank calculation logic
public/
├── index.html     # Two-view SPA (rankings list + add movie flow)
├── app.js         # Binary search logic, API calls, UI state management
└── styles.css     # Dark theme with gold/silver/bronze top-3 badges
```

## How ranking works

The key insight: the `rank` column is a **float (REAL)**, so new movies can be inserted between any two existing movies by taking the midpoint — no need to reorder the entire table.

**Binary search runs client-side** (`public/app.js`):
1. User enters a movie title
2. App fetches movie at the middle position from the server
3. User picks which movie is better
4. Search space halves; repeat until position is found
5. POST to server with the final position

**Server calculates the rank value** (`server/index.js`):
- First movie: rank = 1000
- Best position: rank = current_best - 1000
- Worst position: rank = current_worst + 1000
- Between two movies: rank = (above + below) / 2

## API routes

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/movies` | All movies sorted by rank (best first) |
| GET | `/api/movies/at-position/:position` | Movie at 1-indexed position (for binary search) |
| GET | `/api/movies/count` | Total movie count |
| POST | `/api/movies` | Add movie with `{title, position}` |
| DELETE | `/api/movies/:id` | Delete a movie |

## Database schema

```sql
CREATE TABLE movies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL UNIQUE,
  rank REAL NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_movies_rank ON movies(rank);
```

## Notes

- `movies.db` is gitignored — it contains personal data and is auto-created on first run.
- No authentication — single-user personal app.
- Duplicate titles are caught client-side (case-insensitive check).
- The SQLite database is created automatically on first run if it doesn't exist.
