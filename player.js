import { libraryTracks, playlists } from "./data.js";
import { getCurrentPlaylistId } from "./app.js";
import { $, formatTime } from "./utils.js";

let currentTrackIndex = -1;
let currentQueue = [];
let isPlaying = false;
let isShuffled = false;
let isRepeating = false;
let volume = 1;
let isMuted = false;

const audio = $("#audio-player");
const elements = {
  playBtn: $("#play-btn"),
  prevBtn: $("#prev-btn"),
  nextBtn: $("#next-btn"),
  shuffleBtn: $("#shuffle-btn"),
  repeatBtn: $("#repeat-btn"),
  muteBtn: $("#mute-btn"),
  progressBar: $(".progress-bar"),
  progressFill: $(".progress-fill"),
  volumeBar: $(".volume-bar"),
  volumeFill: $(".volume-fill"),
  timeCurrent: $(".time-current"),
  timeTotal: $(".time-total"),
  currentCover: $("#current-cover"),
  currentTitle: $("#current-title"),
  currentArtist: $("#current-artist"),
};

export function initializePlayer() {
  setupEventListeners();
  updatePlayerDisplay();
}

function setupEventListeners() {
  // Audio events
  audio.addEventListener("loadedmetadata", updateDuration);
  audio.addEventListener("timeupdate", updateProgress);
  audio.addEventListener("ended", handleTrackEnd);
  audio.addEventListener("error", handleAudioError);

  // Control buttons
  elements.playBtn.addEventListener("click", togglePlay);
  elements.prevBtn.addEventListener("click", playPrevious);
  elements.nextBtn.addEventListener("click", playNext);
  elements.shuffleBtn.addEventListener("click", toggleShuffle);
  elements.repeatBtn.addEventListener("click", toggleRepeat);
  elements.muteBtn.addEventListener("click", toggleMute);

  // Progress bar
  elements.progressBar.addEventListener("click", seek);

  // Volume control
  elements.volumeBar.addEventListener("click", setVolume);
}

/**
 * Создаёт плейсхолдер-обложку, если у трека нет cover
 */
function createCoverPlaceholder(track) {
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");

  // фон
  const gradient = ctx.createLinearGradient(0, 0, 200, 200);
  gradient.addColorStop(0, "#1db954");
  gradient.addColorStop(1, "#191414");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 200, 200);

  // текст
  ctx.fillStyle = "white";
  ctx.font = "bold 20px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (track) {
    const artistInitial = track.artist?.charAt(0).toUpperCase() ?? "";
    const titleInitial = track.title?.charAt(0).toUpperCase() ?? "";
    ctx.fillText(`${artistInitial}${titleInitial}`, 100, 100);
  } else {
    ctx.fillText("♪", 100, 100);
  }

  elements.currentCover.src = canvas.toDataURL();
  elements.currentCover.style.display = "block";
  elements.currentCover.alt = "Track placeholder";
}

/**
 * Обновляет отображение плеера (текст, обложка)
 */
function updatePlayerDisplay() {
  if (currentTrackIndex >= 0 && currentQueue[currentTrackIndex]) {
    const track = currentQueue[currentTrackIndex];
    elements.currentTitle.textContent = track.title;
    elements.currentArtist.textContent = track.artist;

    if (track.cover) {
      const coverPath = `/audio/${track.cover}`;
      elements.currentCover.src = coverPath;
      elements.currentCover.style.display = "block";
      elements.currentCover.alt = `${track.title} cover`;

      // предзагрузка для плавного появления
      const img = new Image();
      img.src = coverPath;
      img.onload = () => {
        elements.currentCover.classList.add("loaded");
      };
    } else {
      // если обложки нет — рисуем плейсхолдер
      createCoverPlaceholder(track);
    }
  } else {
    elements.currentTitle.textContent = "-";
    elements.currentArtist.textContent = "-";
    createCoverPlaceholder(null);
  }
}

/**
 * Воспроизведение трека из библиотеки или плейлиста
 */
export function playTrack(trackId, context = "library") {
  console.log(`Playing track ${trackId} from context: ${context}`);

  let track;
  let queue = [];

  if (context === "library") {
    track = libraryTracks.find((t) => t.id === trackId);
    queue = [...libraryTracks];
  } else if (context.startsWith("playlist-")) {
    const playlistId = context.replace("playlist-", "");
    const playlist = playlists.find((p) => p.id === playlistId);
    if (playlist) {
      queue = [...playlist.tracks];
      track = queue.find((t) => t.id === trackId);
    }
  }

  if (!track && context !== "library") {
    // Fallback в библиотеку
    track = libraryTracks.find((t) => t.id === trackId);
    queue = [...libraryTracks];
  }

  if (track) {
    currentTrackIndex = queue.findIndex((t) => t.id === trackId);
    currentQueue = queue;

    // путь к аудио
    const audioPath = `/audio/${track.file}`;
    console.log(`Setting audio source to: ${audioPath}`);
    audio.src = audioPath;

    // сразу обновляем UI (обложку тоже)
    updatePlayerDisplay();

    // пробуем играть
    audio
      .play()
      .then(() => {
        isPlaying = true;
        elements.playBtn.textContent = "⏸";
        elements.playBtn.setAttribute("title", "Pause");
        console.log("Audio started playing successfully");
      })
      .catch((error) => {
        console.error("Play failed:", error);
        // пробуем без слеша
        const alternativePath = `audio/${track.file}`;
        console.log(`Trying alternative path: ${alternativePath}`);
        audio.src = alternativePath;
        audio.play().catch((err) => {
          console.error("Alternative path also failed:", err);
        });
      });
  } else {
    console.error("Track not found:", trackId);
  }
}

function play() {
  if (!audio.src) return;

  audio
    .play()
    .then(() => {
      isPlaying = true;
      elements.playBtn.textContent = "⏸";
      elements.playBtn.setAttribute("title", "Pause");
    })
    .catch((error) => {
      console.error("Play failed:", error);
    });
}

function pause() {
  audio.pause();
  isPlaying = false;
  elements.playBtn.textContent = "▶";
  elements.playBtn.setAttribute("title", "Play");
}

function togglePlay() {
  if (!audio.src) {
    // если ничего не выбрано — запускаем первый трек
    if (libraryTracks.length > 0) {
      playTrack(libraryTracks[0].id, "library");
    }
    return;
  }

  if (isPlaying) {
    pause();
  } else {
    play();
  }
}

function playPrevious() {
  if (currentQueue.length === 0) {
    currentQueue = [...libraryTracks];
  }
  if (currentQueue.length === 0) return;

  currentTrackIndex =
    (currentTrackIndex - 1 + currentQueue.length) % currentQueue.length;
  const track = currentQueue[currentTrackIndex];
  audio.src = `/audio/${track.file}`;
  updatePlayerDisplay();
  play();
}

function playNext() {
  if (currentQueue.length === 0) {
    currentQueue = [...libraryTracks];
  }
  if (currentQueue.length === 0) return;

  if (isRepeating && currentTrackIndex === currentQueue.length - 1) {
    currentTrackIndex = 0;
  } else {
    currentTrackIndex = (currentTrackIndex + 1) % currentQueue.length;
  }

  const track = currentQueue[currentTrackIndex];
  audio.src = `/audio/${track.file}`;
  updatePlayerDisplay();
  play();
}

function toggleShuffle() {
  isShuffled = !isShuffled;
  elements.shuffleBtn.style.color = isShuffled ? "#1db954" : "";

  if (isShuffled && currentQueue.length > 0) {
    // перемешиваем
    const shuffledQueue = [...currentQueue];
    for (let i = shuffledQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledQueue[i], shuffledQueue[j]] = [
        shuffledQueue[j],
        shuffledQueue[i],
      ];
    }

    // текущий трек делаем первым
    const currentTrack = currentQueue[currentTrackIndex];
    const idx = shuffledQueue.findIndex((t) => t.id === currentTrack.id);
    if (idx > 0) {
      [shuffledQueue[0], shuffledQueue[idx]] = [
        shuffledQueue[idx],
        shuffledQueue[0],
      ];
    }

    currentQueue = shuffledQueue;
    currentTrackIndex = 0;
  } else if (!isShuffled) {
    // вернуть порядок
    const currentTrack = currentQueue[currentTrackIndex];
    const context = getCurrentPlaylistId()
      ? `playlist-${getCurrentPlaylistId()}`
      : "library";

    if (context === "library") {
      currentQueue = [...libraryTracks];
    } else {
      const playlistId = context.replace("playlist-", "");
      const playlist = playlists.find((p) => p.id === playlistId);
      currentQueue = playlist ? [...playlist.tracks] : [...libraryTracks];
    }

    currentTrackIndex = currentQueue.findIndex((t) => t.id === currentTrack.id);
  }
}

function toggleRepeat() {
  isRepeating = !isRepeating;
  elements.repeatBtn.style.color = isRepeating ? "#1db954" : "";
  elements.repeatBtn.textContent = isRepeating ? "🔂" : "🔁";
}

function toggleMute() {
  isMuted = !isMuted;
  audio.muted = isMuted;
  elements.muteBtn.textContent = isMuted ? "🔇" : "🔊";
  elements.volumeFill.style.background = isMuted ? "#b3b3b3" : "#ffffff";
}

function seek(e) {
  if (!audio.duration) return;
  const rect = elements.progressBar.getBoundingClientRect();
  const percent = (e.clientX - rect.left) / rect.width;
  audio.currentTime = percent * audio.duration;
}

function setVolume(e) {
  const rect = elements.volumeBar.getBoundingClientRect();
  let newVolume = (e.clientX - rect.left) / rect.width;
  newVolume = Math.max(0, Math.min(1, newVolume));

  volume = newVolume;
  audio.volume = volume;
  elements.volumeFill.style.width = `${volume * 100}%`;
  isMuted = volume === 0;
  elements.muteBtn.textContent = isMuted ? "🔇" : "🔊";
}

function updateDuration() {
  elements.timeTotal.textContent = formatTime(audio.duration);
}

function updateProgress() {
  if (audio.duration) {
    const progress = (audio.currentTime / audio.duration) * 100;
    elements.progressFill.style.width = `${progress}%`;
    elements.timeCurrent.textContent = formatTime(audio.currentTime);
  }
}

function handleTrackEnd() {
  if (isRepeating) {
    audio.currentTime = 0;
    play();
  } else {
    playNext();
  }
}

function handleAudioError(e) {
  console.error("Audio error:", e);
  console.error("Audio error details:", audio.error);
  console.error("Current src:", audio.src);

  // пробуем другой путь
  if (audio.src.startsWith("/audio/")) {
    const alternativePath = audio.src.replace("/audio/", "audio/");
    console.log("Trying alternative path:", alternativePath);
    audio.src = alternativePath;
    audio.play().catch((err) => {
      console.error("Alternative path also failed:", err);
    });
  }
}

// Public API
export function getCurrentTrack() {
  return currentTrackIndex >= 0 ? currentQueue[currentTrackIndex] : null;
}

export function getPlayerState() {
  return {
    isPlaying,
    isShuffled,
    isRepeating,
    volume,
    isMuted,
    currentTrack: getCurrentTrack(),
    progress: audio.currentTime,
    duration: audio.duration,
  };
}
