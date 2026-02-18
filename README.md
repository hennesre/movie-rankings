# Movie Rankings

Stack-rank your movie preferences using pairwise binary search. Add a movie, answer a few "which is better?" comparisons, and it slots into your ranked list at the right position. Uses O(log n) comparisons instead of manually dragging items around.

## Quick Start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- **Backend:** Express + better-sqlite3
- **Frontend:** Vanilla HTML/CSS/JS (served as static files)
- **Database:** SQLite (auto-created on first run at `server/movies.db`)

## How It Works

The ranking algorithm uses binary search to minimize comparisons:

1. Enter a movie title
2. The app shows you head-to-head matchups against existing movies
3. You pick the winner each round — the search space halves
4. After ~log(n) comparisons, the movie is inserted at the right position

Rank values are stored as floats, so new movies slot between existing ones without reordering the entire list.

## API

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/movies` | All movies sorted by rank |
| GET | `/api/movies/at-position/:position` | Movie at 1-indexed position |
| GET | `/api/movies/count` | Total movie count |
| POST | `/api/movies` | Add movie with `{title, position}` |
| DELETE | `/api/movies/:id` | Delete a movie |
