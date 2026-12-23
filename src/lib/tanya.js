// Keep the lesson editable as ordinary rich text. Only embed a validated YouTube ID.
export function lessonVideoId(html) {
  return html?.match(/<a\b[^>]*\bhref=["']https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?=["'&#?])/i)?.[1];
}
