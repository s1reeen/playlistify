import { showHomeView, showPlaylistView } from "./app.js";

export function initializeRouting() {
  window.addEventListener("hashchange", handleHashChange);
  handleHashChange();
}

function handleHashChange() {
  const hash = window.location.hash.slice(1) || "/";

  if (hash === "/") {
    showHomeView();
  } else if (hash.startsWith("/playlist/")) {
    const playlistId = hash.split("/")[2];
    showPlaylistView(playlistId);
  } else {
    showHomeView();
  }

  updateActiveNavLinks();
}

function updateActiveNavLinks() {
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.remove("active");
  });

  const hash = window.location.hash.slice(1) || "/";
  const activeLink = document.querySelector(`.nav-link[href="#${hash}"]`);
  if (activeLink) {
    activeLink.classList.add("active");
  }
}
