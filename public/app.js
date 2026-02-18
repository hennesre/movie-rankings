// State
let movies = [];
let currentComparison = null;

// DOM Elements
const navRankings = document.getElementById('nav-rankings');
const navAdd = document.getElementById('nav-add');
const rankingsView = document.getElementById('rankings-view');
const addView = document.getElementById('add-view');
const rankingsList = document.getElementById('rankings-list');
const emptyState = document.getElementById('empty-state');
const addFormContainer = document.getElementById('add-form-container');
const addMovieForm = document.getElementById('add-movie-form');
const movieTitleInput = document.getElementById('movie-title');
const comparisonContainer = document.getElementById('comparison-container');
const comparisonCount = document.getElementById('comparison-count');
const chooseNewBtn = document.getElementById('choose-new');
const chooseExistingBtn = document.getElementById('choose-existing');
const resultContainer = document.getElementById('result-container');
const resultTitle = document.getElementById('result-title');
const resultPosition = document.getElementById('result-position');
const addAnotherBtn = document.getElementById('add-another');

// Navigation
navRankings.addEventListener('click', () => {
  navRankings.classList.add('active');
  navAdd.classList.remove('active');
  rankingsView.classList.add('active');
  addView.classList.remove('active');
  loadMovies();
});

navAdd.addEventListener('click', () => {
  navAdd.classList.add('active');
  navRankings.classList.remove('active');
  addView.classList.add('active');
  rankingsView.classList.remove('active');
  resetAddView();
});

// Load and display movies
async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    movies = await res.json();
    renderRankings();
  } catch (err) {
    console.error('Failed to load movies:', err);
  }
}

function renderRankings() {
  if (movies.length === 0) {
    emptyState.classList.remove('hidden');
    rankingsList.innerHTML = '';
  } else {
    emptyState.classList.add('hidden');
    rankingsList.innerHTML = movies.map(m => `<li>${escapeHtml(m.title)}</li>`).join('');
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Add Movie Flow
addMovieForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = movieTitleInput.value.trim();
  if (!title) return;

  // Get current count
  const countRes = await fetch('/api/movies/count');
  const { count } = await countRes.json();

  if (count === 0) {
    // First movie - just add it
    await saveMovie(title, 1);
  } else {
    // Start binary search comparison
    startComparison(title, count);
  }
});

function startComparison(title, totalMovies) {
  // Binary search state
  currentComparison = {
    newMovieTitle: title,
    low: 1,           // Best possible position (1-indexed)
    high: totalMovies + 1, // Worst possible position (after all movies)
    comparisons: 0
  };

  addFormContainer.classList.add('hidden');
  comparisonContainer.classList.remove('hidden');
  resultContainer.classList.add('hidden');

  showNextComparison();
}

async function showNextComparison() {
  const { low, high, newMovieTitle } = currentComparison;

  // Binary search: find middle position
  const mid = Math.floor((low + high) / 2);

  // Get the movie at position mid
  try {
    const res = await fetch(`/api/movies/at-position/${mid}`);
    if (res.ok) {
      const existingMovie = await res.json();
      currentComparison.midPosition = mid;
      currentComparison.comparisons++;

      comparisonCount.textContent = currentComparison.comparisons;
      chooseNewBtn.textContent = newMovieTitle;
      chooseExistingBtn.textContent = existingMovie.title;
    } else {
      // No movie at that position - we've found our spot
      finishComparison();
    }
  } catch (err) {
    console.error('Error fetching movie for comparison:', err);
  }
}

// User chooses the NEW movie (it's better than the existing one)
chooseNewBtn.addEventListener('click', () => {
  // New movie is better than movie at midPosition
  // So new movie should be ranked higher (lower number) than midPosition
  // Search in the upper half (better rankings)
  currentComparison.high = currentComparison.midPosition;
  continueOrFinish();
});

// User chooses the EXISTING movie (existing is better than new)
chooseExistingBtn.addEventListener('click', () => {
  // Existing movie is better than new movie
  // So new movie should be ranked lower (higher number) than midPosition
  // Search in the lower half (worse rankings)
  currentComparison.low = currentComparison.midPosition + 1;
  continueOrFinish();
});

function continueOrFinish() {
  const { low, high } = currentComparison;

  if (low >= high) {
    // Found the position
    finishComparison();
  } else {
    showNextComparison();
  }
}

async function finishComparison() {
  const { newMovieTitle, low } = currentComparison;
  await saveMovie(newMovieTitle, low);
}

async function saveMovie(title, position) {
  try {
    const res = await fetch('/api/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, position })
    });

    if (res.ok) {
      const movie = await res.json();
      showResult(title, position);
    } else {
      const error = await res.json();
      alert(error.error || 'Failed to add movie');
      resetAddView();
    }
  } catch (err) {
    console.error('Error saving movie:', err);
    alert('Failed to add movie');
    resetAddView();
  }
}

function showResult(title, position) {
  addFormContainer.classList.add('hidden');
  comparisonContainer.classList.add('hidden');
  resultContainer.classList.remove('hidden');

  resultTitle.textContent = title;
  resultPosition.textContent = position;
}

addAnotherBtn.addEventListener('click', () => {
  resetAddView();
});

function resetAddView() {
  movieTitleInput.value = '';
  currentComparison = null;
  addFormContainer.classList.remove('hidden');
  comparisonContainer.classList.add('hidden');
  resultContainer.classList.add('hidden');
  movieTitleInput.focus();
}

// Initial load
loadMovies();
