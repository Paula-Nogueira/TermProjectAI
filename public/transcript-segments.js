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
  return { sentences, speakers, podcastNames: [...speakers, ...findCreditedNames(transcript)], numberedTranscript: lines.join("\n") };
}

// Names introduced with a podcast role, such as "Host, Steven Chua", "I'm
// Kathleen Goldhar", "hosted by me, Kathleen Goldhar", "Our producers are A
// and B", "Sound design by A, B and C", or "A is the Director". The name must
// follow the role directly, so "to uncover who the real Jesse James was" in
// the same sentence is not picked up.
const NAME = String.raw`[A-Z][A-Za-z'’-]+(?: [A-Z][A-Za-z'’-]+){1,2}`;
const NAME_LIST = String.raw`${NAME}(?:(?:, | and |, and )${NAME})*`;
// Role words match in any letter case; names must stay capitalised.
const anyCase = (text) => text.replace(/[a-z]/gi, (letter) => `[${letter.toLowerCase()}${letter.toUpperCase()}]`);
const ROLE_BEFORE = [
  "co-host", "cohost", "hosts are", "host is", "hosts", "host", "hosted by me", "hosted by", "narrated by",
  "produced by", "producers are", "producer is", "production by", "edited by", "editor is", "reporter is",
  "sound design by", "i'm", "im", "i am", "my name is",
].map(anyCase).join("|");
const SOUND_DESIGN_LIST = anyCase("sound design and ") + "[a-z ]+ " + anyCase("by");
const ROLE_AFTER = ["co-host", "host", "producer", "editor", "reporter", "narrator", "director", "manager"].map(anyCase).join("|");
const CREDIT_BEFORE = new RegExp(String.raw`\b(?:${SOUND_DESIGN_LIST}|${ROLE_BEFORE}),?:? (${NAME_LIST})`, "g");
const CREDIT_AFTER = new RegExp(String.raw`(${NAME}),? (?:is|was) (?:the |our |your )?(?:[A-Za-z]+ ){0,3}(?:${ROLE_AFTER})\b`, "g");

export function findCreditedNames(transcript) {
  const names = new Set();
  const addList = (list) => {
    for (const name of list.split(/, and |, | and /)) {
      if (new RegExp(`^${NAME}$`).test(name.trim())) names.add(name.trim());
    }
  };
  for (const match of transcript.matchAll(CREDIT_BEFORE)) addList(match[1]);
  for (const match of transcript.matchAll(CREDIT_AFTER)) addList(match[1]);
  return [...names];
}

const nameWords = (name) => String(name).toLowerCase().normalize("NFKD")
  .replace(/[̀-ͯ]/g, "").replace(/[^a-z\s'-]/g, " ").split(/\s+/).filter(Boolean);

// True when a person's name refers to one of the podcast's own people (a
// speaker label or a credited name), such
// as "Stephen Chua" for the label "STEVEN CHUA", or "Goldhar" for "KATHLEEN
// GOLDHAR". Initials-only labels such as "KG" are matched exactly.
export function isSpeakerName(name, speakers) {
  const person = nameWords(name);
  if (person.length === 0) return false;
  return speakers.some((label) => {
    const speaker = nameWords(label);
    if (speaker.length === 0) return false;
    if (person.join(" ") === speaker.join(" ")) return true;
    if (speaker.length === 1) return false;
    const [personFirst, personLast] = [person[0], person[person.length - 1]];
    const [speakerFirst, speakerLast] = [speaker[0], speaker[speaker.length - 1]];
    if (person.length === 1) return personFirst === speakerFirst || personFirst === speakerLast;
    return personLast === speakerLast && personFirst[0] === speakerFirst[0];
  });
}
