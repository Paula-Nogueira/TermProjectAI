// Normalize board input independently of the DOM so the preparation rules can
// be checked with Node's built-in test runner.
function prepareBoardData(data) {
  const input = data && typeof data === "object" ? data : {};
  const caseItem = input.case && typeof input.case.id === "string" ? input.case : null;
  const seen = new Set(caseItem ? [caseItem.id] : []);
  const unique = (items) => (Array.isArray(items) ? items : []).filter((item) => {
    if (!item || typeof item.id !== "string" || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  const people = unique(input.people);
  const events = unique(input.events);
  const nodeIds = new Set([...seen]);
  const relationships = (Array.isArray(input.relationships) ? input.relationships : []).filter((item) =>
    item && typeof item.from === "string" && typeof item.to === "string"
      && nodeIds.has(item.from) && nodeIds.has(item.to));
  return { caseItem, people, events, relationships };
}

if (typeof module !== "undefined" && module.exports) module.exports = { prepareBoardData };
if (typeof window !== "undefined") window.BoardData = { prepareBoardData };
