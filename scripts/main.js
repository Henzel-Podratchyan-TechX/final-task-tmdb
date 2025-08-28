// API Configuration
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

const options = {
    method: 'GET',
    headers: {
        accept: 'application/json',
        Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI0NGIzZjUxNjUwYmQ5ODNiZmIxOGE2YTliMmMxNThhZSIsIm5iZiI6MTc1NjE5MjM5OS43MzcsInN1YiI6IjY4YWQ1ZThmNTQ0YjVjYjZkZjZjZWZmMCIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.tK5p6ibOgcqFzPhuInMObZRSZDSzxENn-fstQqPddj8'
    }
};

// DOM Elements
const moviesGrid = document.getElementById('moviesGrid');
const loading = document.getElementById('loading');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadMoreContainer = document.getElementById('loadMoreContainer');

// State
let currentPage = 1;
let isLoading = false;
let currentSortBy = 'popularity.desc';
let isSearching = false;
let currentSearchQuery = '';
let infiniteScrollEnabled = false;
let filtersApplied = false;
let currentFilters = {};
let genres = [];

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    loadPopularMovies().then(r => {
        console.log(r);
    });
    loadGenres().then(r => {
        console.log(r);
    });
    setupSortSection();
    setupFiltersSection();
    setupSortDropdown();
    setupLoadMoreButton();
    setupFilterListeners();
    setupStickySearch();
});

// Setup load more button
function setupLoadMoreButton() {
    loadMoreBtn.addEventListener('click', () => {
        if (currentPage === 1) {
            // Load page 2 first
            if (isSearching) {
                if (filtersApplied) {
                    loadFilteredMovies(currentPage + 1, true).then(r => {
                        console.log(r);
                    });
                } else {
                    searchMovies(currentSearchQuery, currentPage + 1).then(r => {
                        console.log(r);
                    });
                }
            } else {
                loadPopularMovies(currentPage + 1).then(r => {
                    console.log(r);
                });
            }
        } else {
            // After page 2, enable infinite scroll and hide button
            infiniteScrollEnabled = true;
            loadMoreContainer.classList.add('hidden');
            setupInfiniteScroll();
            
            // Load next page
            if (isSearching) {
                if (filtersApplied) {
                    loadFilteredMovies(currentPage + 1, true).then(r => {
                        console.log(r);
                    });
                } else {
                    searchMovies(currentSearchQuery, currentPage + 1).then(r => {
                        console.log(r);
                    });
                }
            } else {
                loadPopularMovies(currentPage + 1).then(r => {
                    console.log(r);
                });
            }
        }
    });
}

// Setup sort section toggle
function setupSortSection() {
    const sortHeader = document.querySelector('.filter-section .filter-header');
    const sortContent = document.querySelector('.filter-section .filter-content');
    const arrow = sortHeader.querySelector('.arrow');
    
    sortHeader.addEventListener('click', () => {
        const isExpanded = sortContent.classList.contains('expanded');
        
        if (isExpanded) {
            sortContent.classList.remove('expanded');
            arrow.classList.remove('rotated');
        } else {
            sortContent.classList.add('expanded');
            arrow.classList.add('rotated');
        }
    });
}

// Setup filters section toggle
function setupFiltersSection() {
    const filtersHeader = document.querySelectorAll('.filter-section .filter-header')[1];
    const filtersContent = document.querySelectorAll('.filter-section .filter-content')[1];
    const arrow = filtersHeader.querySelector('.arrow');
    
    filtersHeader.addEventListener('click', () => {
        const isExpanded = filtersContent.classList.contains('expanded');
        
        if (isExpanded) {
            filtersContent.classList.remove('expanded');
            arrow.classList.remove('rotated');
        } else {
            filtersContent.classList.add('expanded');
            arrow.classList.add('rotated');
        }
    });
}

// Load genres from TMDB API
async function loadGenres() {
    try {
        const response = await fetch(`${BASE_URL}/genre/movie/list?language=en-US`, options);
        const data = await response.json();
        genres = data.genres;
        displayGenres();
    } catch (error) {
        console.error('Error loading genres:', error);
    }
}

// Display genre tags
function displayGenres() {
    const genreTags = document.getElementById('genreTags');
    genreTags.innerHTML = '';
    
    genres.forEach(genre => {
        const tag = document.createElement('div');
        tag.className = 'genre-tag';
        tag.textContent = genre.name;
        tag.dataset.id = genre.id;
        
        tag.addEventListener('click', () => {
            tag.classList.toggle('selected');
            updateFilters();
        });
        
        genreTags.appendChild(tag);
    });
}

// Setup filter listeners
function setupFilterListeners() {
    // Radio buttons
    document.querySelectorAll('input[name="showMe"]').forEach(radio => {
        radio.addEventListener('change', updateFilters);
    });
    
    // Checkboxes
    document.getElementById('searchAllReleases').addEventListener('change', updateFilters);
    
    // Date inputs
    document.getElementById('dateFrom').addEventListener('change', updateFilters);
    document.getElementById('dateTo').addEventListener('change', updateFilters);
    
    // Select dropdowns
    document.getElementById('language').addEventListener('change', updateFilters);
    
    // Sliders
    document.getElementById('userScoreSlider').addEventListener('input', updateFilters);
    document.getElementById('minVotesSlider').addEventListener('input', updateFilters);
    document.getElementById('runtimeSlider').addEventListener('input', updateFilters);
    
    // Keywords
    document.getElementById('keywordInput').addEventListener('input', debounce(updateFilters, 500));
    
    // Search button
    document.getElementById('searchBtn').addEventListener('click', applyFilters);
}

// Update filters and enable/disable search button
function updateFilters() {
    const showMe = document.querySelector('input[name="showMe"]:checked').value;
    const searchAllReleases = document.getElementById('searchAllReleases').checked;
    const dateFrom = document.getElementById('dateFrom').value;
    const dateTo = document.getElementById('dateTo').value;
    const language = document.getElementById('language').value;
    const userScore = document.getElementById('userScoreSlider').value;
    const minVotes = document.getElementById('minVotesSlider').value;
    const runtime = document.getElementById('runtimeSlider').value;
    const keywords = document.getElementById('keywordInput').value;
    const selectedGenres = Array.from(document.querySelectorAll('.genre-tag.selected')).map(tag => tag.dataset.id);
    
    // Check if any filters are applied
    filtersApplied = showMe !== 'everything' || 
                    searchAllReleases || 
                    dateFrom || 
                    dateTo || 
                    language || 
                    userScore > 0 || 
                    minVotes > 0 || 
                    runtime > 0 || 
                    keywords.trim() || 
                    selectedGenres.length > 0;
    
    // Enable/disable search button
    const searchBtn = document.getElementById('searchBtn');
    searchBtn.disabled = !filtersApplied;
    
    // Store current filters
    currentFilters = {
        showMe,
        searchAllReleases,
        dateFrom,
        dateTo,
        language,
        userScore: parseFloat(userScore),
        minVotes: parseInt(minVotes),
        runtime: parseInt(runtime),
        keywords: keywords.trim(),
        genres: selectedGenres
    };
}

// Apply filters and search
function applyFilters() {
    if (!filtersApplied) return;
    
    currentPage = 1;
    infiniteScrollEnabled = false;
    loadMoreContainer.classList.remove('hidden');
    isSearching = true;
    
    loadFilteredMovies().then(r => {
        console.log(r);
    });
}

// Load movies with filters applied
async function loadFilteredMovies(page = 1, append = false) {
    if (isLoading) return;
    
    isLoading = true;
    loading.style.display = 'block';
    
    if (page > 1) {
        loadMoreBtn.disabled = true;
        loadMoreBtn.textContent = 'Loading...';
    }
    
    try {
        let url = `${BASE_URL}/discover/movie?language=en-US&page=${page}&sort_by=${currentSortBy}`;
        
        // Apply filters to URL
        if (currentFilters.dateFrom) {
            url += `&primary_release_date.gte=${currentFilters.dateFrom}`;
        }
        if (currentFilters.dateTo) {
            url += `&primary_release_date.lte=${currentFilters.dateTo}`;
        }
        if (currentFilters.language) {
            url += `&with_original_language=${currentFilters.language}`;
        }
        if (currentFilters.userScore > 0) {
            url += `&vote_average.gte=${currentFilters.userScore}`;
        }
        if (currentFilters.minVotes > 0) {
            url += `&vote_count.gte=${currentFilters.minVotes}`;
        }
        if (currentFilters.runtime > 0) {
            url += `&with_runtime.gte=${currentFilters.runtime}`;
        }
        if (currentFilters.genres.length > 0) {
            url += `&with_genres=${currentFilters.genres.join(',')}`;
        }
        
        const response = await fetch(url, options);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (page === 1 && !append) {
            moviesGrid.innerHTML = '';
        }
        
        if (data.results.length === 0) {
            showError('No movies found matching your filters');
        } else {
            displayMovies(data.results);
        }
        
        currentPage = page;
        
    } catch (error) {
        console.error('Error fetching filtered movies:', error);
        showError('Failed to load movies. Please try again later.');
    } finally {
        isLoading = false;
        loading.style.display = 'none';
        
        if (page > 1) {
            loadMoreBtn.disabled = false;
            loadMoreBtn.textContent = 'Load More';
        }
    }
}

// Setup sticky search functionality
function setupStickySearch() {
    const searchSection = document.querySelector('.search-section');
    const sidebar = document.querySelector('.sidebar');
    
    window.addEventListener('scroll', () => {
        if (!filtersApplied) return;
        
        const searchSectionRect = searchSection.getBoundingClientRect();
        
        if (searchSectionRect.bottom < 0) {
            searchSection.classList.add('sticky');
        } else {
            searchSection.classList.remove('sticky');
        }
    });
}

// Debounce function for input events
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
// Setup sort dropdown functionality
function setupSortDropdown() {
    const sortSelect = document.getElementById('sortSelect');
    
    sortSelect.addEventListener('change', (e) => {
        currentSortBy = e.target.value;
        currentPage = 1;
        infiniteScrollEnabled = false;
        loadMoreContainer.classList.remove('hidden');
        
        if (isSearching && filtersApplied) {
            loadFilteredMovies().then(r => { console.log(r) });
        } else if (isSearching) {
            searchMovies(currentSearchQuery).then(r => { console.log(r) });
        } else {
            loadPopularMovies(1).then(r => { console.log(r) });
        }
    });
}

// Load popular movies
async function loadPopularMovies(page = 1, sortBy = currentSortBy, append = false) {
    if (isLoading) return;
    
    isLoading = true;
    loading.style.display = 'block';
    
    if (page > 1) {
        loadMoreBtn.disabled = true;
        loadMoreBtn.textContent = 'Loading...';
    }
    
    try {
        let url;
        if (sortBy === 'popularity.desc') {
            url = `${BASE_URL}/movie/popular?language=en-US&page=${page}`;
        } else {
            url = `${BASE_URL}/discover/movie?language=en-US&page=${page}&sort_by=${sortBy}`;
        }
        
        const response = await fetch(url, options);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (page === 1 && !append) {
            moviesGrid.innerHTML = '';
        }
        
        displayMovies(data.results);
        currentPage = page;
        
    } catch (error) {
        console.error('Error fetching movies:', error);
        showError('Failed to load movies. Please try again later.');
    } finally {
        isLoading = false;
        loading.style.display = 'none';
        
        if (page > 1) {
            loadMoreBtn.disabled = false;
            loadMoreBtn.textContent = 'Load More';
        }
    }
}

// Display movies in the grid
function displayMovies(movies) {
    movies.forEach(movie => {
        const movieCard = createMovieCard(movie);
        moviesGrid.appendChild(movieCard);
    });
}

// Create a movie card element
function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    
    const posterPath = movie.poster_path 
        ? `${IMAGE_BASE_URL}${movie.poster_path}` 
        : 'https://via.placeholder.com/500x750/cccccc/666666?text=No+Image';
    
    const rating = movie.vote_average;
    const ratingPercentage = Math.round(rating * 10);
    
    const releaseDate = movie.release_date 
        ? formatDate(movie.release_date) 
        : 'Unknown';
    
    card.innerHTML = `
        <div class="movie-poster">
            <img src="${posterPath}" alt="${movie.title}" loading="lazy">
            <div class="circular-progress">
                <span class="progress-value">${ratingPercentage}%</span>
            </div>
        </div>
        <div class="movie-info">
            <h3 class="movie-title">${movie.title}</h3>
            <p class="movie-date">${releaseDate}</p>
        </div>
    `;
    
    // Add click event for movie details (placeholder)
    card.addEventListener('click', () => {
        console.log('Movie clicked:', movie.title);
        // Here you could implement navigation to movie details page
    });
    
    // Set up circular progress after card is created
    setTimeout(() => {
        const circularProgress = card.querySelector('.circular-progress');
        const progressValue = card.querySelector('.progress-value');
        
        if (circularProgress && progressValue) {
            const progressDegrees = ratingPercentage * 3.6;
            const color = getProgressColor(rating);
            circularProgress.style.background = `conic-gradient(${color} ${progressDegrees}deg, #808080 0deg)`;
        }
    }, 0);
    
    return card;
}

// Get progress color based on rating
function getProgressColor(rating) {
    if (rating >= 7) return '#21d07a';
    if (rating >= 5) return '#d2d531';
    return '#db2360';
}

// Format date string
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: '2-digit' 
    };
    return date.toLocaleDateString('en-US', options);
}

// Show error message
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = message;
    
    moviesGrid.innerHTML = '';
    moviesGrid.appendChild(errorDiv);
}

// Setup infinite scroll
function setupInfiniteScroll() {
    window.addEventListener('scroll', () => {
        if (isLoading || !infiniteScrollEnabled) return;
        
        const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
        
        if (scrollTop + clientHeight >= scrollHeight - 1000) {
            if (!isSearching) {
                loadPopularMovies(currentPage + 1, currentSortBy, true).then(r => {
                    console.log(r);
                });
            }
        }
    });
}

// Search functionality (placeholder)
const searchBtn = document.querySelector('.search-btn');

searchBtn.addEventListener('click', () => {
    const query = prompt('Enter movie title to search:');
    if (query && query.trim()) {
        currentSearchQuery = query.trim();
        isSearching = true;
        infiniteScrollEnabled = false;
        loadMoreContainer.classList.remove('hidden');
        searchMovies(currentSearchQuery).then(r => {
            console.log(r);
        });
    } else if (query === '') {
        isSearching = false;
        infiniteScrollEnabled = false;
        loadMoreContainer.classList.remove('hidden');
        loadPopularMovies(1).then(r => {
            console.log(r);
        });
    }
});

// Search movies
async function searchMovies(query, page = 1, sortBy = currentSortBy) {
    if (isLoading) return;
    
    isLoading = true;
    loading.style.display = 'block';
    
    if (page > 1) {
        loadMoreBtn.disabled = true;
        loadMoreBtn.textContent = 'Loading...';
    }
    
    try {
        let url = `${BASE_URL}/search/movie?query=${encodeURIComponent(query)}&language=en-US&page=${page}`;
        
        const response = await fetch(url, options);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (page === 1) {
            moviesGrid.innerHTML = '';
        }
        
        if (data.results.length === 0) {
            showError(`No movies found for "${query}"`);
        } else {
            // Sort search results manually since TMDB search doesn't support sort_by
            if (sortBy !== 'popularity.desc') {
                data.results.sort((a, b) => {
                    const [field, order] = sortBy.split('.');
                    const aVal = field === 'vote_average' ? a.vote_average : field === 'release_date' ? new Date(a.release_date || '1900-01-01') : a.popularity;
                    const bVal = field === 'vote_average' ? b.vote_average : field === 'release_date' ? new Date(b.release_date || '1900-01-01') : b.popularity;
                    return order === 'desc' ? bVal - aVal : aVal - bVal;
                });
            }
            displayMovies(data.results);
        }
        
        currentPage = page;
        
    } catch (error) {
        console.error('Error searching movies:', error);
        showError('Failed to search movies. Please try again later.');
    } finally {
        isLoading = false;
        loading.style.display = 'none';
        
        if (page > 1) {
            loadMoreBtn.disabled = false;
            loadMoreBtn.textContent = 'Load More';
        }
    }
}

// Handle image loading errors
document.addEventListener('error', (e) => {
    if (e.target.tagName === 'IMG') {
        e.target.src = 'https://via.placeholder.com/500x750/cccccc/666666?text=No+Image';
    }
}, true);

// Add smooth scrolling for better UX
document.documentElement.style.scrollBehavior = 'smooth';