import { prepareBoardData } from "./board-data.js";
import { loadLatestBoard } from "./session-store.js";

const canvas = document.querySelector("#board-canvas");
const nodeLayer = document.querySelector("#board-nodes");
const svg = document.querySelector("#connections");
const status = document.querySelector("#board-status");
const svgNS = "http://www.w3.org/2000/svg";
const cardWidth = 300;
const columnX = { people: 24, case: 400, events: 776 };
const firstRowY = 202;
const rowGap = 218;
let activeData = null;

function makeSvg(tag, attributes = {}) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function renderCard(item, type, index) {
  const card = document.createElement("article");
  card.className = `board-card ${type}-card${item.uncertain === true ? " is-uncertain" : ""}`;
  card.dataset.nodeId = item.id;
  const x = columnX[type];
  const y = type === "case" ? 24 : firstRowY + index * rowGap;
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
  card.style.width = `${cardWidth}px`;

  const typeLabel = document.createElement("p");
  typeLabel.className = "card-type";
  typeLabel.textContent = type === "case" ? "Case" : type === "people" ? "Person" : "Event";
  const description = document.createElement("p");
  description.className = "card-description";
  description.textContent = typeof item.description === "string" && item.description.trim()
    ? item.description : "No description was supplied.";
  card.append(typeLabel, description);
  if (item.uncertain === true) {
    const flag = document.createElement("span");
    flag.className = "uncertainty-flag";
    flag.textContent = "Uncertain";
    card.append(flag);
  }
  nodeLayer.append(card);
  return card;
}

function drawConnections(relationships) {
  const bounds = canvas.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${canvas.offsetWidth} ${canvas.offsetHeight}`);
  svg.setAttribute("width", canvas.offsetWidth);
  svg.setAttribute("height", canvas.offsetHeight);
  svg.replaceChildren();
  const lineLayer = makeSvg("g", { class: "connection-lines" });
  const labelLayer = makeSvg("g", { class: "connection-labels" });

  for (const relationship of relationships) {
    const fromElement = nodeLayer.querySelector(`[data-node-id="${CSS.escape(relationship.from)}"]`);
    const toElement = nodeLayer.querySelector(`[data-node-id="${CSS.escape(relationship.to)}"]`);
    if (!fromElement || !toElement) continue;
    const from = fromElement.getBoundingClientRect();
    const to = toElement.getBoundingClientRect();
    const fromCenterX = from.left + from.width / 2 - bounds.left;
    const toCenterX = to.left + to.width / 2 - bounds.left;
    const goesRight = toCenterX >= fromCenterX;
    const startX = (goesRight ? from.right : from.left) - bounds.left;
    const startY = from.top + from.height / 2 - bounds.top;
    const endX = (goesRight ? to.left : to.right) - bounds.left;
    const endY = to.top + to.height / 2 - bounds.top;
    const bend = Math.max(48, Math.abs(endX - startX) * 0.38) * (goesRight ? 1 : -1);
    // Drawn as a rope: a dark shadow, the red cord, and a twisted highlight.
    const pathData = `M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`;
    const isUncertain = relationship.uncertain === true;
    const ropeShadow = makeSvg("path", { d: pathData, class: "connection-rope-shadow" });
    const path = makeSvg("path", {
      d: pathData,
      class: `connection-line${isUncertain ? " uncertain-line" : ""}`
    });
    const ropeTwist = makeSvg("path", {
      d: pathData,
      class: `connection-rope-twist${isUncertain ? " uncertain-rope-twist" : ""}`
    });
    lineLayer.append(ropeShadow, path, ropeTwist);

    const label = typeof relationship.label === "string" && relationship.label.trim()
      ? relationship.label : "related to";
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2 - 9;
    const text = makeSvg("text", { x: midX, y: midY, "text-anchor": "middle", class: "connection-label" });
    text.textContent = label;
    labelLayer.append(text);
    const textWidth = Math.min(250, Math.max(56, label.length * 7.1));
    const background = makeSvg("rect", {
      x: midX - textWidth / 2, y: midY - 16, width: textWidth, height: 24, rx: 5,
      class: "connection-label-bg"
    });
    labelLayer.insertBefore(background, text);
  }
  svg.append(lineLayer, labelLayer);
}

export function renderPegboard(data) {
  activeData = data;
  const { caseItem: uniqueCase, people: uniquePeople, events: uniqueEvents, relationships } = prepareBoardData(data);
  const all = [...(uniqueCase ? [uniqueCase] : []), ...uniquePeople, ...uniqueEvents];

  nodeLayer.replaceChildren();
  svg.replaceChildren();
  canvas.style.height = `${Math.max(470, firstRowY + Math.max(uniquePeople.length, uniqueEvents.length, 1) * rowGap + 20)}px`;
  if (uniqueCase) renderCard(uniqueCase, "case", 0);
  uniquePeople.forEach((item, index) => renderCard(item, "people", index));
  uniqueEvents.forEach((item, index) => renderCard(item, "events", index));
  requestAnimationFrame(() => drawConnections(relationships));

  const missingCase = all.length > 0 && !uniqueCase;
  status.textContent = `${missingCase ? "Case card unavailable · " : ""}Read-only board · ${uniquePeople.length} people · ${uniqueEvents.length} events · ${relationships.length} relationships${all.length === 0 ? " · No case data supplied" : ""}`;
}

export function clearPegboard() {
  activeData = null;
  nodeLayer.replaceChildren();
  svg.replaceChildren();
  status.textContent = "No current extraction is shown.";
}

// The Board page shows the latest board from this tab, or the fictional
// sample when there is none (or the address ends in ?sample). The page's HTML
// describes the sample; the text is swapped when showing the user's board.
if (document.querySelector(".board-page")) {
  const latest = new URLSearchParams(location.search).has("sample") ? null : loadLatestBoard();
  const setText = (selector, text) => { const element = document.querySelector(selector); if (element) element.textContent = text; };
  const switchLink = document.querySelector("#board-switch");
  if (latest) {
    setText("#board-eyebrow", "Research workspace · Your transcript");
    setText("#board-intro", "Read-only board of the claims extracted from the transcript you submitted in this tab. They have not been independently verified.");
    setText("#board-title", "Board from your latest transcript");
    setText(".board-footnote", "Connections and descriptions reflect what your transcript says; they are not verified facts.");
    if (switchLink) { switchLink.href = "board.html?sample"; switchLink.textContent = "View the fictional sample board"; }
    renderPegboard(latest.extraction);
  } else {
    if (switchLink && loadLatestBoard()) { switchLink.href = "board.html"; switchLink.textContent = "Back to your transcript's board"; }
    fetch("sample-extraction.json")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(renderPegboard)
      .catch((error) => { status.textContent = `The sample board could not be loaded (${error.message}).`; });
  }
}
// Full screen for the board, where the browser allows it (not on iPhones).
const fullscreenButton = document.querySelector("#board-fullscreen");
const boardWall = document.querySelector(".board-wall");
if (fullscreenButton && boardWall && document.fullscreenEnabled) {
  fullscreenButton.hidden = false;
  fullscreenButton.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else boardWall.requestFullscreen().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
  });
}
window.addEventListener("resize", () => {
  if (activeData) drawConnections(Array.isArray(activeData.relationships) ? activeData.relationships : []);
});
