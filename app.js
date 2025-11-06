import { libraryTracks, playlists } from "./data.js";
import { initializePlayer, playTrack } from "./player.js";
import { initializeDnD } from "./dnd.js";
import { initializeRouting } from "./routes.js";
import { $, formatTime, lazyLoadImage } from "./utils.js";

// State management
let currentPlaylistId = null;
let currentView = "home";

// DOM Elements
const elements = {
  libraryMenu: $("#library-menu"),
  playlistsMenu: $("#playlists-menu"),
  playlistShortcuts: $("#playlist-shortcuts"),
  forYouFeed: $("#for-you-feed"),
  jumpBackFeed: $("#jump-back-feed"),
  playlistView: $("#playlist-view"),
  homeView: $("#home-view"),
  playlistTitle: $("#playlist-title"),
  playlistTracks: $("#playlist-tracks"),
  createPlaylistBtn: $("#create-playlist"),
  renamePlaylistBtn: $("#rename-playlist"),
  renameModal: $("#rename-modal"),
  newPlaylistName: $("#new-playlist-name"),
  cancelRename: $("#cancel-rename"),
  confirmRename: $("#confirm-rename"),
};

// Initialize application
function init() {
  renderPlaylistMenu();
  renderPlaylistShortcuts();
  renderFeedSections();
  initializePlayer();
  initializeDnD();
  initializeRouting();
  setupEventListeners();
}

// Playlist operations using array methods
export function addToPlaylist(trackId, playlistId) {
  // Using array.find to get track and array.findIndex to find playlist
  const track = libraryTracks.find((t) => t.id === trackId);
  const playlistIndex = playlists.findIndex((p) => p.id === playlistId);

  if (track && playlistIndex !== -1) {
    // Using array.push to add track to playlist
    playlists[playlistIndex].tracks.push(track);
    console.log(
      `Added track "${track.title}" to playlist "${playlists[playlistIndex].name}" using .push()`
    );

    // Update UI if this playlist is currently viewed
    if (currentPlaylistId === playlistId) {
      renderPlaylistTracks(playlistId);
    }
    return true;
  }
  return false;
}

export function removeFromPlaylist(playlistId, index) {
  const playlistIndex = playlists.findIndex((p) => p.id === playlistId);

  if (
    playlistIndex !== -1 &&
    index >= 0 &&
    index < playlists[playlistIndex].tracks.length
  ) {
    // Using array.splice to remove track at specific index
    const removedTrack = playlists[playlistIndex].tracks.splice(index, 1)[0];
    console.log(
      `Removed track "${removedTrack.title}" from playlist "${playlists[playlistIndex].name}" using .splice(${index}, 1)`
    );

    if (currentPlaylistId === playlistId) {
      renderPlaylistTracks(playlistId);
    }
    return true;
  }
  return false;
}

export function moveItem(playlistId, fromIndex, toIndex) {
  const playlistIndex = playlists.findIndex((p) => p.id === playlistId);

  if (playlistIndex !== -1) {
    const playlist = playlists[playlistIndex];

    // Using array.splice to remove and insert element
    const [movedItem] = playlist.tracks.splice(fromIndex, 1);
    playlist.tracks.splice(toIndex, 0, movedItem);

    console.log(
      `Moved item from index ${fromIndex} to ${toIndex} in playlist "${playlist.name}" using .splice()`
    );

    if (currentPlaylistId === playlistId) {
      renderPlaylistTracks(playlistId);
    }
    return true;
  }
  return false;
}

export function sortPlaylist(playlistId, compareFn) {
  const playlistIndex = playlists.findIndex((p) => p.id === playlistId);

  if (playlistIndex !== -1) {
    // Using array.sort to sort playlist
    playlists[playlistIndex].tracks.sort(compareFn);
    console.log(
      `Sorted playlist "${playlists[playlistIndex].name}" using .sort()`
    );

    if (currentPlaylistId === playlistId) {
      renderPlaylistTracks(playlistId);
    }
    return true;
  }
  return false;
}

export function renamePlaylist(playlistId, newName) {
  const playlistIndex = playlists.findIndex((p) => p.id === playlistId);

  if (playlistIndex !== -1 && newName.trim()) {
    // Direct mutation of object property
    playlists[playlistIndex].name = newName.trim();
    console.log(`Renamed playlist to "${newName}"`);

    renderPlaylistMenu();
    renderPlaylistShortcuts();

    if (currentPlaylistId === playlistId) {
      elements.playlistTitle.textContent = newName;
    }
    return true;
  }
  return false;
}

// Rendering functions
function renderPlaylistMenu() {
  elements.playlistsMenu.innerHTML = "";

  playlists.forEach((playlist) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = `#/playlist/${playlist.id}`;
    a.className = "nav-link";
    a.textContent = playlist.name;
    a.setAttribute("data-playlist-id", playlist.id);
    li.appendChild(a);
    elements.playlistsMenu.appendChild(li);
  });
}

function renderPlaylistShortcuts() {
  elements.playlistShortcuts.innerHTML = "";

  playlists.forEach((playlist) => {
    const button = document.createElement("button");
    button.className = "playlist-shortcut";
    button.textContent = playlist.name;
    button.setAttribute("data-playlist-id", playlist.id);
    button.addEventListener("click", () => {
      window.location.hash = `/playlist/${playlist.id}`;
    });
    elements.playlistShortcuts.appendChild(button);
  });
}

function renderFeedSections() {
  renderFeedSection("for-you", elements.forYouFeed);
  renderFeedSection("jump-back", elements.jumpBackFeed);
}

function renderFeedSection(tag, container) {
  container.innerHTML = "";

  // Filter tracks by tag and take first 7
  const filteredTracks = libraryTracks
    .filter((track) => track.tags.includes(tag))
    .slice(0, 7);

  filteredTracks.forEach((track) => {
    const card = createTrackCard(track, true);
    container.appendChild(card);
  });
}

function renderPlaylistTracks(playlistId) {
  elements.playlistTracks.innerHTML = "";

  const playlist = playlists.find((p) => p.id === playlistId);
  if (!playlist) return;

  elements.playlistTitle.textContent = playlist.name;

  if (playlist.tracks.length === 0) {
    const emptyMsg = document.createElement("div");
    emptyMsg.className = "empty-playlist";
    emptyMsg.textContent =
      "This playlist is empty. Drag tracks here to add them.";
    elements.playlistTracks.appendChild(emptyMsg);
    return;
  }

  playlist.tracks.forEach((track, index) => {
    const trackElement = createPlaylistTrackElement(track, index);
    elements.playlistTracks.appendChild(trackElement);
  });
}

// В функции createTrackCard обновляем создание карточки трека:
function createTrackCard(track, draggable = true) {
  const card = document.createElement("div");
  card.className = "track-card";
  card.setAttribute("data-track-id", track.id);
  card.setAttribute("draggable", draggable);

  // Используем обложку из данных или создаем placeholder
  let coverHTML = "";
  if (track.cover) {
    coverHTML = `<img src="/audio/${track.cover}" alt="${track.title}" loading="lazy" class="track-cover">`;
  } else {
    // Создаем placeholder с инициалами
    const artistInitial = track.artist.charAt(0).toUpperCase();
    const titleInitial = track.title.charAt(0).toUpperCase();
    coverHTML = `
            <div class="cover-placeholder" data-initials="${artistInitial}${titleInitial}">
                <span>${artistInitial}${titleInitial}</span>
            </div>
        `;
  }

  card.innerHTML = `
        <div class="track-cover-container">
            ${coverHTML}
        </div>
        <div class="track-info">
            <div class="title">${track.title}</div>
            <div class="artist">${track.artist}</div>
        </div>
    `;

  // Lazy load images
  const img = card.querySelector("img");
  if (img) {
    lazyLoadImage(img);
  }

  // Add click event to play track
  card.addEventListener("click", (e) => {
    if (!e.target.closest(".track-card")) return;
    playTrack(track.id, "library");
  });

  return card;
}

// Обновляем createPlaylistTrackElement для правильной структуры
function createPlaylistTrackElement(track, index) {
  const element = document.createElement("div");
  element.className = "track-item";
  element.setAttribute("data-track-id", track.id);
  element.setAttribute("data-index", index);
  element.setAttribute("draggable", true);

  let coverHTML = "";
  if (track.cover) {
    coverHTML = `<img src="/audio/${track.cover}" alt="${track.title}" class="track-cover-small">`;
  } else {
    const artistInitial = track.artist.charAt(0).toUpperCase();
    const titleInitial = track.title.charAt(0).toUpperCase();
    coverHTML = `<div class="cover-placeholder-small" data-initials="${artistInitial}${titleInitial}">${artistInitial}${titleInitial}</div>`;
  }

  element.innerHTML = `
        <div class="drag-handle">⋮⋮</div>
        <div class="track-number">${index + 1}</div>
        <div class="track-cover-container">
            ${coverHTML}
        </div>
        <div class="track-info">
            <div class="title">${track.title}</div>
            <div class="artist">${track.artist}</div>
        </div>
        <div class="duration">-:--</div>
    `;

  // Add click event to play track from playlist
  element.addEventListener("click", (e) => {
    if (e.target.closest(".drag-handle")) return;
    if (currentPlaylistId) {
      playTrack(track.id, `playlist-${currentPlaylistId}`);
    } else {
      playTrack(track.id, "library");
    }
  });

  return element;
}

// View management
export function showHomeView() {
  currentView = "home";
  elements.homeView.classList.add("active");
  elements.playlistView.classList.remove("active");
  currentPlaylistId = null;
}

export function showPlaylistView(playlistId) {
  currentView = "playlist";
  elements.homeView.classList.remove("active");
  elements.playlistView.classList.add("active");
  currentPlaylistId = playlistId;
  renderPlaylistTracks(playlistId);
}

// Getter for current playlist ID (for player)
export function getCurrentPlaylistId() {
  return currentPlaylistId;
}

// Event handlers
function setupEventListeners() {
  // Create playlist
  elements.createPlaylistBtn.addEventListener("click", () => {
    const emptyPlaylist = playlists.find((p) => p.tracks.length === 0);
    if (emptyPlaylist) {
      window.location.hash = `/playlist/${emptyPlaylist.id}`;
    } else {
      alert("All playlists are in use!");
    }
  });

  // Rename playlist
  elements.renamePlaylistBtn.addEventListener("click", () => {
    if (currentPlaylistId) {
      const playlist = playlists.find((p) => p.id === currentPlaylistId);
      if (playlist) {
        elements.newPlaylistName.value = playlist.name;
        elements.renameModal.classList.add("active");
      }
    }
  });

  // Modal handlers
  elements.cancelRename.addEventListener("click", () => {
    elements.renameModal.classList.remove("active");
  });

  elements.confirmRename.addEventListener("click", () => {
    if (currentPlaylistId && elements.newPlaylistName.value.trim()) {
      renamePlaylist(currentPlaylistId, elements.newPlaylistName.value);
      elements.renameModal.classList.remove("active");
    }
  });

  elements.newPlaylistName.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      elements.confirmRename.click();
    }
  });

  // Close modal on background click
  elements.renameModal.addEventListener("click", (e) => {
    if (e.target === elements.renameModal) {
      elements.renameModal.classList.remove("active");
    }
  });
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", init);
