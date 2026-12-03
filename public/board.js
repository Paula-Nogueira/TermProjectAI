(() => {
// Fictional fixture matching fixtures/sample-extraction.json. Keeping it here
// lets the board open directly from disk without requiring a local web server.
const sample = {
  sources: [{ id: "transcript-1", type: "transcript" }],
  case: {
    id: "case-1",
    description: "A fictional podcast discusses a missing brass survey token from the fictional Alderwick Museum.",
    evidence: [{ sourceId: "transcript-1", excerpt: "Tonight, we're looking at the missing brass survey token from the fictional Alderwick Museum archive." }]
  },
  people: [
    { id: "person-mara-vale", description: "Mara Vale is identified as the archive volunteer on duty that evening.", evidence: [{ sourceId: "transcript-1", excerpt: "Volunteer Mara Vale was closing the archive room that Thursday." }] },
    { id: "person-eli-rowan", description: "Eli Rowan is described as a visitor who asked to see the survey collection.", evidence: [{ sourceId: "transcript-1", excerpt: "A visitor, Eli Rowan, had asked to see the old survey collection earlier that afternoon." }] }
  ],
  events: [
    { id: "event-closing", description: "Mara Vale was closing the archive room on Thursday.", evidence: [{ sourceId: "transcript-1", excerpt: "Volunteer Mara Vale was closing the archive room that Thursday." }] },
    { id: "event-token-missing", description: "The token was noticed missing during Friday's inventory.", evidence: [{ sourceId: "transcript-1", excerpt: "The token was noticed missing during Friday's inventory." }] },
    { id: "event-open-window", description: "A staff member thought a side window might have been left open; this was not confirmed.", uncertain: true, evidence: [{ sourceId: "transcript-1", excerpt: "One staff member thought the side window might have been left open, though no one could confirm it." }] }
  ],
  relationships: [
    { id: "rel-mara-closing", from: "person-mara-vale", to: "event-closing", label: "was closing", evidence: [{ sourceId: "transcript-1", excerpt: "Volunteer Mara Vale was closing the archive room that Thursday." }] },
    { id: "rel-eli-collection", from: "person-eli-rowan", to: "case-1", label: "asked to see collection discussed in", evidence: [{ sourceId: "transcript-1", excerpt: "A visitor, Eli Rowan, had asked to see the old survey collection earlier that afternoon." }] },
    { id: "rel-token-case", from: "event-token-missing", to: "case-1", label: "concerns", evidence: [{ sourceId: "transcript-1", excerpt: "The token was noticed missing during Friday's inventory." }] },
    { id: "rel-window-case", from: "event-open-window", to: "case-1", label: "possible context for", uncertain: true, evidence: [{ sourceId: "transcript-1", excerpt: "One staff member thought the side window might have been left open, though no one could confirm it." }] }
  ]
};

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

function renderBoard(data) {
  activeData = data;
  const { caseItem: uniqueCase, people: uniquePeople, events: uniqueEvents, relationships } = window.BoardData.prepareBoardData(data);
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

window.renderPegboard = renderBoard;
window.clearPegboard = () => {
  activeData = null;
  nodeLayer.replaceChildren();
  svg.replaceChildren();
  status.textContent = "No current extraction is shown.";
};

if (document.querySelector(".board-page")) renderBoard(sample);
window.addEventListener("resize", () => {
  if (activeData) drawConnections(Array.isArray(activeData.relationships) ? activeData.relationships : []);
});
})();
