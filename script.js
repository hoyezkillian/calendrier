const grid = document.getElementById("calendar-grid");
const intro = document.getElementById("intro");
const calendar = document.getElementById("calendar");
const discoverButton = document.getElementById("discover");
const feedback = document.getElementById("feedback");
const dialog = document.getElementById("message-dialog");
const dialogDay = document.getElementById("dialog-day");
const dialogMessage = document.getElementById("dialog-message");
const closeDialogButton = document.getElementById("dialog-close");
const openedStorageKey = "advent-calendar-opened-2026";

function getToday() {
  const requestedDate = new URLSearchParams(window.location.search).get("date");
  if (requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
    const parsedDate = new Date(`${requestedDate}T00:00:00Z`);
    if (!Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === requestedDate) {
      return requestedDate;
    }
  }

  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function getOpenedDays() {
  try {
    const savedDays = JSON.parse(localStorage.getItem(openedStorageKey) || "[]");
    return new Set(Array.isArray(savedDays) ? savedDays.filter((day) => Number.isInteger(day) && day >= 1 && day <= 24) : []);
  } catch (error) {
    console.warn("Impossible de lire les cases déjà ouvertes.", error);
    return new Set();
  }
}

let openedDays = getOpenedDays();

function isAvailable(day) {
  return getToday() >= `2026-12-${String(day).padStart(2, "0")}`;
}

function saveOpenedDays() {
  try {
    localStorage.setItem(openedStorageKey, JSON.stringify([...openedDays]));
  } catch (error) {
    console.warn("Impossible d'enregistrer les cases ouvertes.", error);
    feedback.textContent = "La sauvegarde n'a pas pu être effectuée sur cet appareil.";
  }
}

function appendMessageWithLinks(container, message) {
  const linkPattern = /https?:\/\/[^\s]+/g;
  let lastIndex = 0;

  for (const match of message.matchAll(linkPattern)) {
    container.append(document.createTextNode(message.slice(lastIndex, match.index)));
    const link = document.createElement("a");
    link.href = match[0];
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = match[0];
    container.append(link);
    lastIndex = match.index + match[0].length;
  }

  container.append(document.createTextNode(message.slice(lastIndex)));
}

function showMessage(day) {
  dialogDay.textContent = `Case ${day} · 24`;
  dialogMessage.replaceChildren();
  appendMessageWithLinks(dialogMessage, window.adventMessages[day]);
  dialog.showModal();
  closeDialogButton.focus();
}

function openDay(day, tile) {
  if (!isAvailable(day)) {
    feedback.textContent = `Patience, pas encore le ${day} décembre 🎄`;
    tile.classList.remove("is-shaking");
    void tile.offsetWidth;
    tile.classList.add("is-shaking");
    return;
  }

  feedback.textContent = "";
  if (openedDays.has(day)) {
    showMessage(day);
    return;
  }

  openedDays.add(day);
  saveOpenedDays();
  tile.classList.add("is-open", "is-falling");
  tile.setAttribute("aria-label", `Case ${day}, ouverte. Cliquer pour lire le message.`);
  tile.addEventListener("animationend", (event) => {
    if (event.target !== tile.querySelector(".tile-door")) return;
    const door = tile.querySelector(".tile-door");
    if (door) door.remove();
    tile.classList.remove("is-falling");
    tile.setAttribute("aria-expanded", "true");
    showMessage(day);
  }, { once: true });
}

function createTile(day) {
  const message = window.adventMessages[day];
  if (typeof message !== "string") {
    throw new Error(`Le message du jour ${day} est manquant dans messages.js.`);
  }

  const tile = document.createElement("button");
  const available = isAvailable(day);
  const isOpen = available && openedDays.has(day);
  tile.className = "calendar-tile";
  tile.type = "button";
  tile.setAttribute("aria-label", isOpen ? `Case ${day}, ouverte. Cliquer pour lire le message.` : `Ouvrir la case ${day}`);
  if (!available) {
    tile.classList.add("is-locked");
    tile.setAttribute("aria-label", `Case ${day}, verrouillée jusqu'au ${day} décembre`);
  }

  const messageText = document.createElement("span");
  messageText.className = "tile-message";
  messageText.textContent = message;
  tile.append(messageText);

  const fallbackNumber = document.createElement("span");
  fallbackNumber.className = "tile-number-fallback";
  fallbackNumber.textContent = String(day);
  tile.append(fallbackNumber);

  if (!isOpen) {
    const door = document.createElement("span");
    door.className = "tile-door";
    door.setAttribute("aria-hidden", "true");

    const image = document.createElement("img");
    image.src = `images/vignettes/${String(day).padStart(2, "0")}.png`;
    image.alt = "";
    image.addEventListener("error", () => {
      image.classList.add("is-missing");
      tile.classList.add("has-no-image");
    }, { once: true });
    door.append(image);

    if (!available) {
      const lock = document.createElement("span");
      lock.className = "lock-icon";
      lock.setAttribute("aria-hidden", "true");
      lock.textContent = "🔒";
      door.append(lock);
    }
    tile.append(door);
  } else {
    tile.classList.add("is-open");
  }

  tile.addEventListener("click", () => {
    if (tile.classList.contains("is-open")) {
      showMessage(day);
    } else {
      openDay(day, tile);
    }
  });

  return tile;
}

for (let day = 1; day <= 24; day += 1) {
  grid.append(createTile(day));
}

discoverButton.addEventListener("click", () => {
  intro.classList.add("is-hidden");
  calendar.classList.add("is-visible");
  calendar.setAttribute("aria-hidden", "false");
  window.setTimeout(() => {
    intro.hidden = true;
    calendar.querySelector(".calendar-tile")?.focus();
  }, 720);
});

closeDialogButton.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
