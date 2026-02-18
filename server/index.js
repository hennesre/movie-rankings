const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
const db = new Database(path.join(__dirname, 'movies.db'));

// Create table if not exists
// rank is a float to allow easy insertion between existing ranks
db.exec(`
  CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL UNIQUE,
    rank REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create index for efficient ordering
db.exec(`CREATE INDEX IF NOT EXISTS idx_movies_rank ON movies(rank)`);

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Get all movies ordered by rank (1 = best)
app.get('/api/movies', (req, res) => {
  const movies = db.prepare('SELECT id, title, rank FROM movies ORDER BY rank ASC').all();
  res.json(movies);
});

// Get a specific movie by rank position for binary search comparison
// position is 1-indexed (1 = best movie)
app.get('/api/movies/at-position/:position', (req, res) => {
  const position = parseInt(req.params.position);
  const movie = db.prepare(`
    SELECT id, title, rank
    FROM movies
    ORDER BY rank ASC
    LIMIT 1 OFFSET ?
  `).get(position - 1);

  if (movie) {
    res.json(movie);
  } else {
    res.status(404).json({ error: 'No movie at that position' });
  }
});

// Get total count of movies
app.get('/api/movies/count', (req, res) => {
  const result = db.prepare('SELECT COUNT(*) as count FROM movies').get();
  res.json({ count: result.count });
});

// Insert a new movie at a specific position
// Position is 1-indexed where 1 = best movie
app.post('/api/movies', (req, res) => {
  const { title, position } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }

  const trimmedTitle = title.trim();

  // Check for duplicate
  const existing = db.prepare('SELECT id FROM movies WHERE LOWER(title) = LOWER(?)').get(trimmedTitle);
  if (existing) {
    return res.status(400).json({ error: 'Movie already exists in your rankings' });
  }

  const count = db.prepare('SELECT COUNT(*) as count FROM movies').get().count;

  let newRank;

  if (count === 0) {
    // First movie
    newRank = 1000;
  } else if (position === 1) {
    // New movie is the best - put it before the current best
    const best = db.prepare('SELECT rank FROM movies ORDER BY rank ASC LIMIT 1').get();
    newRank = best.rank - 1000;
  } else if (position > count) {
    // New movie is the worst - put it after the current worst
    const worst = db.prepare('SELECT rank FROM movies ORDER BY rank DESC LIMIT 1').get();
    newRank = worst.rank + 1000;
  } else {
    // Insert between two movies
    const above = db.prepare('SELECT rank FROM movies ORDER BY rank ASC LIMIT 1 OFFSET ?').get(position - 2);
    const below = db.prepare('SELECT rank FROM movies ORDER BY rank ASC LIMIT 1 OFFSET ?').get(position - 1);
    newRank = (above.rank + below.rank) / 2;
  }

  const result = db.prepare('INSERT INTO movies (title, rank) VALUES (?, ?)').run(trimmedTitle, newRank);

  res.json({
    id: result.lastInsertRowid,
    title: trimmedTitle,
    rank: newRank,
    position: position || 1
  });
});

// Delete a movie (for future use)
app.delete('/api/movies/:id', (req, res) => {
  const id = parseInt(req.params.id);
  db.prepare('DELETE FROM movies WHERE id = ?').run(id);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Movie Rankings app running at http://localhost:${PORT}`);
});
