// Splits a transcript into numbered sentences and finds its speakers.
//
// The model cites evidence by sentence number instead of copying quotes, and
// the page fills in the exact sentence text. That keeps evidence exact (the
// model cannot "fix" a transcription typo inside a quote) and costs about two
// output tokens per citation instead of twenty or more.

// A line starting with "NAME:" or "Name Surname:" (up to four words) starts a
// new speaker turn, as in "STEVEN CHUA: ..." or "KG: ...".
const SPEAKER_LINE = /^([A-Za-z][A-Za-z.'-]*(?: [A-Za-z][A-Za-z.'-]*){0,3}):\s+(.*)$/;

// Split after . ! ? or … (plus closing quotes or brackets) when the next
// sentence starts with a capital letter or digit. "B.C. find" stays together.
const SENTENCE_BREAK = /(?<=[.!?…]["'”’)\]]*)\s+(?=["'“‘(\[]?[A-Z0-9])/;

export function segmentTranscript(transcript) {
  const sentences = [];
  const speakers = [];
  const lines = [];
  for (const rawLine of transcript.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(SPEAKER_LINE);
    const speaker = match ? match[1] : "";
    if (speaker && !speakers.includes(speaker)) speakers.push(speaker);
    const parts = (match ? match[2] : line).split(SENTENCE_BREAK).filter((part) => part.trim());
    const numbered = parts.map((text) => {
      sentences.push({ text: text.trim(), speaker });
      return `[${sentences.length - 1}] ${text.trim()}`;
    });
    lines.push(`${speaker ? `${speaker}: ` : ""}${numbered.join(" ")}`);
  }
  return { sentences, speakers, numberedTranscript: lines.join("\n") };
}

const nameWords = (name) => String(name).toLowerCase().normalize("NFKD")
  .replace(/[̀-ͯ]/g, "").replace(/[^a-z\s'-]/g, " ").split(/\s+/).filter(Boolean);

// True when a person's name matches a speaker label: the same name, or the
// same surname ("Stephen Chua" or "Chua" for "STEVEN CHUA"). Deliberately
// simple; the prompt also tells the model to leave the podcast's people out.
export function isSpeakerName(name, speakers) {
  const person = nameWords(name);
  if (person.length === 0) return false;
  return speakers.some((label) => {
    const speaker = nameWords(label);
    if (speaker.length === 0) return false;
    if (person.join(" ") === speaker.join(" ")) return true;
    return speaker.length > 1 && person[person.length - 1] === speaker[speaker.length - 1];
  });
}
