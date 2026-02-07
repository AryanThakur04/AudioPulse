/**
 * Audio Pulse – Spotify-style clone
 * Playback, UI, and navigation
 */

const SONGS = [
    {
        id: 1,
        title: 'Hanuman Chalisa',
        artist: 'Audio Pulse',
        src: 'song/Hanuman Chalisa(PagalWorld.com.cm).mp3',
        artwork: 'musicimage.jpeg',
    },
    {
        id: 2,
        title: 'Love Dose 2.0',
        artist: 'Audio Pulse',
        src: 'song/Love Dose 2.0(PagalWorld.com.cm).mp3',
        artwork: 'musicimage.jpeg',
    },
    {
        id: 3,
        title: 'O Mahi O Mahi',
        artist: 'Audio Pulse',
        src: 'song/O Mahi O Mahi(PagalWorld.com.cm).mp3',
        artwork: 'musicimage.jpeg',
    },
    {
        id: 4,
        title: 'Teri Baaton Mein Aisa Uljha Jiya',
        artist: 'Audio Pulse',
        src: 'song/Teri Baaton Mein Aisa Uljha Jiya(PagalWorld.com.cm).mp3',
        artwork: 'musicimage.jpeg',
    },
    {
        id: 5,
        title: 'Ve Haniya',
        artist: 'Audio Pulse',
        src: 'song/Ve Haniya(PagalWorld.com.cm).mp3',
        artwork: 'musicimage.jpeg',
    },
    {
        id: 6,
        title: 'Ve Kamleya',
        artist: 'Audio Pulse',
        src: 'song/Ve Kamleya(PagalWorld.com.cm).mp3',
        artwork: 'musicimage.jpeg',
    },
];

// DOM
const audio = document.getElementById('audio');
const btnPlay = document.getElementById('btn-play');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnShuffle = document.getElementById('btn-shuffle');
const btnRepeat = document.getElementById('btn-repeat');
const progressBar = document.getElementById('progress-bar');
const timeCurrent = document.getElementById('time-current');
const timeTotal = document.getElementById('time-total');
const volumeBar = document.getElementById('volume-bar');
const btnMute = document.getElementById('btn-mute');
const nowArtwork = document.getElementById('now-artwork');
const nowTitle = document.getElementById('now-title');
const nowArtist = document.getElementById('now-artist');
const quickPicks = document.getElementById('quick-picks');
const librarySongs = document.getElementById('library-songs');
const searchInput = document.querySelector('.search-input');
const searchResults = document.getElementById('search-results');

// State
let currentIndex = -1;
let isPlaying = false;
let shuffle = false;
let repeat = false; // false = off, true = repeat all
let previousVolume = 80;

// Init
function init() {
    renderQuickPicks();
    renderLibraryTable();
    bindNav();
    bindSearch();
    bindPlayer();
    bindProgress();
    bindVolume();
    setVolume(80);
}

function renderQuickPicks() {
    quickPicks.innerHTML = SONGS.map((song, i) => `
        <button class="card" data-index="${i}" data-play>
            <img src="${song.artwork}" alt="">
            <span>${escapeHtml(song.title)}</span>
        </button>
    `).join('');
    quickPicks.querySelectorAll('[data-play]').forEach(el => {
        el.addEventListener('click', () => playIndex(parseInt(el.dataset.index, 10)));
    });
}

function renderLibraryTable() {
    librarySongs.innerHTML = SONGS.map((song, i) => `
        <tr data-index="${i}" class="${i === currentIndex ? 'playing' : ''}">
            <td class="track-index">
                <span class="track-index-num">${i + 1}</span>
                <span class="track-play-icon">▶</span>
            </td>
            <td>
                <span class="track-name-cell">${escapeHtml(song.title)}</span>
            </td>
            <td class="track-artist-cell">${escapeHtml(song.artist)}</td>
            <td class="track-duration">--:--</td>
        </tr>
    `).join('');
    librarySongs.querySelectorAll('tr').forEach(row => {
        row.addEventListener('click', () => playIndex(parseInt(row.dataset.index, 10)));
    });
    // Load durations when audio metadata loads
    preloadDurations();
}

function preloadDurations() {
    SONGS.forEach((song, i) => {
        const a = new Audio(song.src);
        a.addEventListener('loadedmetadata', () => {
            const cell = librarySongs.querySelector(`tr[data-index="${i}"] .track-duration`);
            if (cell) cell.textContent = formatTime(a.duration);
        });
    });
}

function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
}

function bindNav() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
            const view = document.getElementById(`view-${page}`);
            if (view) view.classList.remove('hidden');
        });
    });
}

function bindSearch() {
    if (!searchInput) return;
    searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
            searchResults.innerHTML = '<p class="search-hint">Search for songs, artists, or playlists above.</p>';
            return;
        }
        const matches = SONGS.filter(s =>
            s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
        );
        if (matches.length === 0) {
            searchResults.innerHTML = '<p class="search-hint">No results found.</p>';
            return;
        }
        searchResults.innerHTML = matches.map((song, idx) => {
            const i = SONGS.indexOf(song);
            return `
                <button class="card" data-index="${i}" data-play>
                    <img src="${song.artwork}" alt="">
                    <span>${escapeHtml(song.title)}</span>
                </button>
            `;
        }).join('');
        searchResults.querySelectorAll('[data-play]').forEach(el => {
            el.addEventListener('click', () => playIndex(parseInt(el.dataset.index, 10)));
        });
    });
}

function bindPlayer() {
    btnPlay.addEventListener('click', togglePlay);
    btnPrev.addEventListener('click', prev);
    btnNext.addEventListener('click', next);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('loadedmetadata', () => {
        timeTotal.textContent = formatTime(audio.duration);
    });
    audio.addEventListener('timeupdate', updateProgress);
    document.querySelectorAll('[data-play]').forEach(el => {
        el.addEventListener('click', (e) => {
            const idx = e.currentTarget.dataset.index;
            if (idx != null) playIndex(parseInt(idx, 10));
        });
    });
}

function bindProgress() {
    progressBar.addEventListener('input', () => {
        const pct = parseFloat(progressBar.value);
        if (audio.duration) audio.currentTime = (pct / 100) * audio.duration;
    });
}

function bindVolume() {
    volumeBar.addEventListener('input', () => {
        setVolume(parseInt(volumeBar.value, 10));
        btnMute.textContent = volumeBar.value === '0' ? '🔇' : '🔊';
    });
    btnMute.addEventListener('click', () => {
        if (volumeBar.value === '0') {
            volumeBar.value = previousVolume;
            setVolume(previousVolume);
            btnMute.textContent = '🔊';
        } else {
            previousVolume = parseInt(volumeBar.value, 10);
            volumeBar.value = 0;
            setVolume(0);
            btnMute.textContent = '🔇';
        }
    });
}

function setVolume(val) {
    audio.volume = val / 100;
}

function formatTime(seconds) {
    if (!isFinite(seconds) || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function updateProgress() {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    progressBar.value = pct;
    timeCurrent.textContent = formatTime(audio.currentTime);
    timeTotal.textContent = formatTime(audio.duration);
}

function togglePlay() {
    if (currentIndex < 0) {
        if (SONGS.length) playIndex(0);
        return;
    }
    if (isPlaying) {
        audio.pause();
        btnPlay.textContent = '▶';
        btnPlay.classList.remove('playing');
    } else {
        audio.play();
        btnPlay.textContent = '⏸';
        btnPlay.classList.add('playing');
    }
    isPlaying = !isPlaying;
}

function playIndex(index) {
    if (index < 0 || index >= SONGS.length) return;
    currentIndex = index;
    const song = SONGS[index];
    audio.src = song.src;
    audio.load();
    audio.play();
    isPlaying = true;
    btnPlay.textContent = '⏸';
    btnPlay.classList.add('playing');
    nowArtwork.src = song.artwork;
    nowTitle.textContent = song.title;
    nowArtist.textContent = song.artist;
    timeTotal.textContent = '0:00';
    progressBar.value = 0;
    timeCurrent.textContent = '0:00';
    librarySongs.querySelectorAll('tr').forEach((row, i) => {
        row.classList.toggle('playing', i === index);
    });
}

function prev() {
    if (currentIndex < 0) return;
    if (audio.currentTime > 2) {
        audio.currentTime = 0;
        return;
    }
    const nextIdx = currentIndex - 1;
    if (nextIdx >= 0) playIndex(nextIdx);
    else audio.currentTime = 0;
}

function next() {
    if (currentIndex < 0 && SONGS.length) {
        playIndex(0);
        return;
    }
    let nextIdx = currentIndex + 1;
    if (shuffle) nextIdx = Math.floor(Math.random() * SONGS.length);
    if (nextIdx < SONGS.length) playIndex(nextIdx);
    else if (repeat) playIndex(0);
    else {
        audio.pause();
        isPlaying = false;
        btnPlay.textContent = '▶';
        btnPlay.classList.remove('playing');
    }
}

function onEnded() {
    if (repeat) {
        playIndex(currentIndex);
        return;
    }
    let nextIdx = currentIndex + 1;
    if (shuffle) nextIdx = Math.floor(Math.random() * SONGS.length);
    if (nextIdx < SONGS.length) playIndex(nextIdx);
    else {
        isPlaying = false;
        btnPlay.textContent = '▶';
        btnPlay.classList.remove('playing');
        currentIndex = -1;
    }
}

// Shuffle & repeat toggles
if (btnShuffle) {
    btnShuffle.addEventListener('click', () => {
        shuffle = !shuffle;
        btnShuffle.style.opacity = shuffle ? '1' : '0.6';
    });
}
if (btnRepeat) {
    btnRepeat.addEventListener('click', () => {
        repeat = !repeat;
        btnRepeat.style.opacity = repeat ? '1' : '0.6';
    });
}

// Delegate for dynamically added play buttons
document.addEventListener('click', (e) => {
    const card = e.target.closest('[data-play]');
    if (card && card.dataset.index != null) {
        playIndex(parseInt(card.dataset.index, 10));
    }
});

init();
