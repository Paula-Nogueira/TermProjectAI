// Shared by the browser and Node's built-in test runner.
(function (root) {
  // Models often re-type quotes slightly: curly vs straight quotes, dashes,
  // line breaks, capitalisation, or wrapping the excerpt in quote marks. Compare
  // on normalised text so those still count, while the excerpt must remain one
  // contiguous passage of the transcript.
  function normalizeForMatch(text) {
    return text
      .normalize("NFKC")
      .replace(/[\u2018\u2019\u201A\u201B\u2032`]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
      .replace(/[\u2010-\u2015\u2212]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function excerptInTranscript(excerpt, transcript) {
    const needle = normalizeForMatch(excerpt).replace(/^["'\s]+|["'\s]+$/g, "");
    return needle.length > 0 && normalizeForMatch(transcript).includes(needle);
  }

  function validateExtraction(data, transcript) {
    const errors = [];
    const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
    if (!isRecord(data)) return ["response must be a JSON object"];
    if (!Array.isArray(data.sources) || data.sources.length !== 1 || !isRecord(data.sources[0]) || data.sources[0].id !== "transcript-1" || data.sources[0].type !== "transcript") {
      errors.push("sources must contain the transcript-1 transcript source");
    }
    if (!isRecord(data.case)) errors.push("case must be an object");
    for (const key of ["people", "events", "relationships"]) {
      if (!Array.isArray(data[key])) errors.push(`${key} must be an array`);
    }
    if (errors.length) return errors;

    const ids = new Set(["transcript-1"]);
    const entityIds = new Set();
    const checkId = (item, label) => {
      if (!isRecord(item) || typeof item.id !== "string" || !item.id.trim()) {
        errors.push(`${label} needs a non-empty id`);
        return;
      }
      if (ids.has(item.id)) errors.push(`duplicate id '${item.id}'`);
      ids.add(item.id);
      entityIds.add(item.id);
    };
    const checkClaim = (item, label, needsDescription = true) => {
      if (!isRecord(item)) return;
      if (needsDescription && (typeof item.description !== "string" || !item.description.trim())) errors.push(`${label} needs a description`);
      if (item.uncertain !== undefined && typeof item.uncertain !== "boolean") errors.push(`${label}.uncertain must be a boolean`);
      if (!Array.isArray(item.evidence) || item.evidence.length === 0) {
        errors.push(`${label} needs at least one evidence excerpt`);
        return;
      }
      item.evidence.forEach((evidence, index) => {
        const name = `${label}.evidence[${index}]`;
        if (!isRecord(evidence) || evidence.sourceId !== "transcript-1" || typeof evidence.excerpt !== "string" || !evidence.excerpt.trim()) {
          errors.push(`${name} must reference transcript-1 and include an excerpt`);
          return;
        }
        if (typeof transcript !== "string" || !excerptInTranscript(evidence.excerpt, transcript)) errors.push(`${name}.excerpt is not an exact passage from the transcript`);
        for (const field of ["startSeconds", "endSeconds"]) {
          if (evidence[field] !== undefined && (typeof evidence[field] !== "number" || evidence[field] < 0)) errors.push(`${name}.${field} must be non-negative`);
        }
        if (typeof evidence.startSeconds === "number" && typeof evidence.endSeconds === "number" && evidence.endSeconds < evidence.startSeconds) {
          errors.push(`${name}.endSeconds must be at or after startSeconds`);
        }
      });
    };

    checkId(data.case, "case");
    checkClaim(data.case, "case");
    data.people.forEach((item, index) => { checkId(item, `people[${index}]`); checkClaim(item, `people[${index}]`); });
    data.events.forEach((item, index) => { checkId(item, `events[${index}]`); checkClaim(item, `events[${index}]`); });
    data.relationships.forEach((item, index) => {
      const label = `relationships[${index}]`;
      checkId(item, label);
      if (!isRecord(item) || typeof item.from !== "string" || typeof item.to !== "string" || typeof item.label !== "string" || !item.label.trim()) {
        errors.push(`${label} needs from, to, and a label`);
      } else {
        if (!entityIds.has(item.from)) errors.push(`${label}.from must reference the case, a person, or an event`);
        if (!entityIds.has(item.to)) errors.push(`${label}.to must reference the case, a person, or an event`);
      }
      checkClaim(item, label, false);
    });
    return errors;
  }

  root.ExtractionValidation = { validateExtraction, excerptInTranscript };
  if (typeof module !== "undefined" && module.exports) module.exports = root.ExtractionValidation;
})(typeof window !== "undefined" ? window : globalThis);
