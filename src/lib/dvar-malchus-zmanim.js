const INDEX_URL = 'https://dvarmalchus.com/';

export function findBookletUrl(html, weekStart) {
  const matches = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap((match) => {
    const row = match[1];
    const link = row.match(/href=["'](Download\/[a-z0-9-]+\.pdf)["']/i);
    const date = row.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})\b/i);
    if (!link || !date) return [];
    const parsed = new Date(`${date[1]} ${date[2]}, ${date[3]} 00:00:00 UTC`);
    return parsed.toISOString().slice(0, 10) === weekStart ? [new URL(link[1], INDEX_URL).href] : [];
  });
  if (matches.length !== 1) throw new Error('Booklet for the requested week was not uniquely identified');
  return matches[0];
}

export async function extractBookletTimes(bytes) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
  const document = await task.promise;
  try {
    for (let pageNumber = document.numPages; pageNumber > Math.max(0, document.numPages - 20); pageNumber--) {
      const page = await document.getPage(pageNumber);
      const items = (await page.getTextContent()).items.filter((item) => item.str);
      const text = items.map((item) => item.str).join(' ');
      if (!text.includes('זמני יום ראשון ויום שבת') || !text.includes('שקיעה') || !text.includes('הכוכבים')) continue;
      const cities = items.filter((item) => /^תל אביב\s*\([חק]\)/.test(item.str));
      if (!cities.length) continue;
      if (cities.length !== 1) throw new Error('Tel Aviv row was not uniquely identified');
      const city = cities[0];
      const values = items.filter((item) => Math.abs(item.transform[5] - city.transform[5]) < 3 && /^\d{1,2}:\d{2}$/.test(item.str.trim()))
        .sort((a, b) => b.transform[4] - a.transform[4]).map((item) => item.str.trim());
      if (values.length !== 16) throw new Error('Unexpected timetable columns');
      const minutes = (value) => {
        const [hour, minute] = value.split(':').map(Number);
        if (hour > 23 || minute > 59) throw new Error('Invalid time in timetable');
        return hour * 60 + minute;
      };
      const sunsets = values.slice(10, 12).map(minutes);
      const nightfalls = values.slice(12, 14).map(minutes);
      if (nightfalls.some((time, index) => time - sunsets[index] < 15 || time - sunsets[index] > 60)) throw new Error('Unexpected sunset or nightfall values');
      return { sunsets, nightfalls, page: pageNumber };
    }
    throw new Error('Weekly timetable was not found in booklet');
  } finally {
    await task.destroy();
  }
}

export async function fetchDvarMalchusTimes(weekStart) {
  const index = await fetch(INDEX_URL, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!index.ok) throw new Error(`Booklet index returned ${index.status}`);
  const url = findBookletUrl(await index.text(), weekStart);
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error(`Booklet download returned ${response.status}`);
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > 40 * 1024 * 1024) throw new Error('Booklet is too large');
  return { source: 'dvar-malchus', week_start: weekStart, url, ...await extractBookletTimes(bytes) };
}
