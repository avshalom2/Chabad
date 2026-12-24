import partC from "./transcripts/Jn8kGjTad9I.json" with { type: "json" };
import partB from './transcripts/ScKwadBzjLU.json' with { type: 'json' };

// First caption for each part of chapter 9. Split long quotations at natural
// pauses so the text above the transcript stays readable on small screens.
const partBPassages = [
  [[0], [12, 'וכמו ששני'], [15, 'כך שתי הנפשות']],
  [[17], [21, 'ויהיו לבוש'], [22, 'שיתלבשו כולם']],
  [[27], [33, 'ולהוליד'], [41, 'ואהבת']],
  [[44]],
  [[52], [55, 'עד שתתפשט']],
  [[63], [65, 'כמו שכתוב'], [68, 'והיינו']],
];

const lessons = {
  ScKwadBzjLU: { cues: partB, passages: partBPassages },
  Jn8kGjTad9I: { cues: partC, passages: [0, 6, 9, 15, 24, 28, 32, 34].map(from => [[from]]) },
};

export function syncedLesson(videoId, html) {
  if (!Object.hasOwn(lessons, videoId)) return null;
  const { cues, passages } = lessons[videoId];
  const quotes = [...html.matchAll(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi)];
  if (quotes.length !== passages.length) return null;
  const sources = [];
  for (const [i, parts] of passages.entries()) {
    const text = quotes[i][1].replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
    const offsets = parts.map(([, phrase]) => phrase ? text.indexOf(phrase) : 0);
    if (offsets.includes(-1)) {
      sources.push({ from: parts[0][0], text });
      continue;
    }
    parts.forEach(([from], j) => sources.push({ from, text: text.slice(offsets[j], offsets[j+1]).trim() }));
  }
  return { cues, sources };
}
