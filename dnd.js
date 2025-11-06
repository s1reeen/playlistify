import { addToPlaylist, removeFromPlaylist, moveItem } from "./app.js";
import { playTrack } from "./player.js";
import { $ } from "./utils.js";

let dragSource = null;
let dragData = null;

export function initializeDnD() {
  setupGlobalEventListeners();
}

function setupGlobalEventListeners() {
  document.addEventListener("dragstart", handleDragStart);
  document.addEventListener("dragend", handleDragEnd);
  document.addEventListener("dragover", handleDragOver);
  document.addEventListener("dragenter", handleDragEnter);
  document.addEventListener("dragleave", handleDragLeave);
  document.addEventListener("drop", handleDrop);
}

function handleDragStart(e) {
  const trackElement = e.target.closest("[data-track-id]");
  if (!trackElement) return;

  dragSource = trackElement;
  dragData = {
    trackId: trackElement.getAttribute("data-track-id"),
    sourceType: trackElement.closest(".track-grid") ? "library" : "playlist",
    playlistId: trackElement
      .closest("[data-playlist-id]")
      ?.getAttribute("data-playlist-id"),
    index: trackElement.getAttribute("data-index"),
  };

  e.dataTransfer.setData("text/plain", dragData.trackId);
  e.dataTransfer.effectAllowed = "move";

  trackElement.classList.add("dragging");
}

function handleDragEnd(e) {
  if (dragSource) {
    dragSource.classList.remove("dragging");
    document.querySelectorAll(".drag-over").forEach((el) => {
      el.classList.remove("drag-over");
    });
  }
  dragSource = null;
  dragData = null;
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
}

function handleDragEnter(e) {
  const dropTarget = getDropTarget(e.target);
  if (dropTarget) {
    dropTarget.classList.add("drag-over");
  }
}

function handleDragLeave(e) {
  const dropTarget = getDropTarget(e.target);
  if (dropTarget && !dropTarget.contains(e.relatedTarget)) {
    dropTarget.classList.remove("drag-over");
  }
}

function handleDrop(e) {
  e.preventDefault();

  const dropTarget = getDropTarget(e.target);
  if (!dropTarget || !dragData) return;

  dropTarget.classList.remove("drag-over");

  const dropData = getDropData(dropTarget, e);

  if (dropData.type === "playlist-add") {
    // Add track from library to playlist
    handleAddToPlaylist(dropData.playlistId);
  } else if (dropData.type === "playlist-reorder") {
    // Reorder within playlist
    handlePlaylistReorder(dropData.playlistId, dropData.index);
  }

  // Double click to play
  if (e.detail === 2 && dragData.trackId) {
    const context =
      dragData.sourceType === "library"
        ? "library"
        : `playlist-${dragData.playlistId}`;
    playTrack(dragData.trackId, context);
  }
}

function getDropTarget(element) {
  return element.closest(".track-list, .playlist-shortcut, [data-playlist-id]");
}

function getDropData(dropTarget, event) {
  if (dropTarget.classList.contains("track-list")) {
    // Dropping into playlist track list
    const playlistId = document
      .querySelector("#playlist-title")
      .parentElement.closest("[data-playlist-id]")
      ?.getAttribute("data-playlist-id");

    if (playlistId) {
      const trackElements = Array.from(
        dropTarget.querySelectorAll(".track-item")
      );
      const dropIndex = getDropIndex(trackElements, event.clientY);
      return { type: "playlist-reorder", playlistId, index: dropIndex };
    }
  } else if (
    dropTarget.classList.contains("playlist-shortcut") ||
    dropTarget.hasAttribute("data-playlist-id")
  ) {
    // Dropping onto playlist shortcut
    const playlistId = dropTarget.getAttribute("data-playlist-id");
    return { type: "playlist-add", playlistId };
  }

  return null;
}

function getDropIndex(trackElements, clientY) {
  for (let i = 0; i < trackElements.length; i++) {
    const rect = trackElements[i].getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      return i;
    }
  }
  return trackElements.length;
}

function handleAddToPlaylist(playlistId) {
  if (dragData.sourceType === "library") {
    // Using array.push via addToPlaylist function
    addToPlaylist(dragData.trackId, playlistId);
  }
}

function handlePlaylistReorder(playlistId, dropIndex) {
  if (
    dragData.sourceType === "playlist" &&
    dragData.playlistId === playlistId
  ) {
    const fromIndex = parseInt(dragData.index);
    let toIndex = dropIndex;

    // Adjust target index if dragging forward
    if (fromIndex < toIndex) {
      toIndex--;
    }

    if (fromIndex !== toIndex) {
      // Using array.splice via moveItem function
      moveItem(playlistId, fromIndex, toIndex);
    }
  }
}
