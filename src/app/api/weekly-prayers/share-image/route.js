import { defaultStoreHours as defaults } from '@/lib/store-hours-defaults.js';
import { readFile } from 'fs/promises';
import path from 'path';

import { getWeeklyPrayerSchedule } from '@/lib/weekly-prayers.js';
import { getInitialStoreHours } from '@/lib/store-hours-cache.js';
import { siteConfig } from '@/lib/site-config.js';
import { prayerImageKey, readPrayerImage, savePrayerImage } from '@/lib/prayer-image-cache.js';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

const IMAGE_WIDTH = 864;
const IMAGE_HEIGHT = 1212;

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function groupTimes(times = []) {
  return times.reduce((groups, time) => {
    const key = `${time.prayer_type}:${time.day_group}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(time);
    return groups;
  }, {});
}

function sortedTimes(groups, prayerType, dayGroup) {
  return [...(groups[`${prayerType}:${dayGroup}`] || [])]
    .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
    .map((time) => time.time_value ? `${time.time_value}${time.note ? ` ${time.note}` : ''}` : '')
    .filter(Boolean);
}

function formatTimes(times) {
  return times.join(', ');
}

function dateRange(schedule) {
  if (schedule.hebrew_date_range_text) return schedule.hebrew_date_range_text;

  const from = schedule.hebrew_date_from;
  const to = schedule.hebrew_date_to;
  const month = schedule.hebrew_month;

  if (from && to && month) return `${from} - ${to} ${month}`;
  if (from && month) return `${from} ${month}`;
  return '';
}

function textLine(text, x, y, size = 28, weight = 600, color = '#080808') {
  return `<text x="${x}" y="${y}" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" font-size="${size}" font-weight="${weight}" fill="${color}">${escapeXml(text)}</text>`;
}

function sectionBar(text, y) {
  return `
    <rect x="327" y="${y - 28}" width="210" height="40" rx="12" fill="#d5d5d5"/>
    ${textLine(text, 432, y, 29, 800)}
  `;
}

async function getTemplateImageDataUri() {
  const imagePath = path.join(process.cwd(), 'public', 'prayer-times-background.png');
  const image = await readFile(imagePath);
  return `data:image/png;base64,${image.toString('base64')}`;
}

export async function GET() {
  const [schedule, templateImage, storeHours] = await Promise.all([
    getWeeklyPrayerSchedule(),
    getTemplateImageDataUri(),
    getInitialStoreHours(),
  ]);

  const groups = groupTimes(schedule.times || []);
  const parasha = schedule.parasha_name || 'השבוע';
  const range = dateRange(schedule);
  const dayLabels = { sun_thu: 'א׳–ה׳', friday: 'שישי', shabbat: 'שבת', motzei_shabbat: 'מוצאי שבת', sunset: 'מנחה (לפני שקיעה)' };
  const sections = [
    { key: 'shacharit', title: 'שחרית', days: ['sun_thu', 'friday', 'shabbat'] },
    { key: 'mincha', title: 'מנחה', days: ['sun_thu', 'sunset', 'friday', 'shabbat'] },
    { key: 'maariv', title: 'ערבית', days: ['sun_thu', 'friday', 'shabbat', 'motzei_shabbat'] },
  ].map((section) => ({ ...section, lines: section.days.flatMap((day) => {
    const times = sortedTimes(groups, section.key, day);
    return times.length ? [`${dayLabels[day]}: \u2066${formatTimes(times)}\u2069`] : [];
  }) })).filter((section) => section.lines.length);
  const rows = sections.reduce((count, section) => count + 1 + section.lines.length, 0);
  const rowHeight = Math.min(52, 440 / Math.max(rows, 1));
  const fontSize = Math.min(28, Math.max(18, rowHeight * 0.68));
  let cursor = 500;
  const prayerContent = sections.map((section) => {
    const bar = sectionBar(section.title, cursor);
    cursor += rowHeight;
    const lines = section.lines.map((line) => { const result = textLine(line, 432, cursor, fontSize, 600); cursor += rowHeight; return result; });
    return bar + lines.join('');
  }).join('');
  const storeDays = storeHours?.days || defaults.days;
  const storeTime = storeHours?.hours || defaults.hours;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${IMAGE_WIDTH}" height="${IMAGE_HEIGHT}" viewBox="0 0 ${IMAGE_WIDTH} ${IMAGE_HEIGHT}" direction="rtl" color-scheme="only light" style="color-scheme: only light; background: #ffffff;">
  <defs>
    <style>
      :root,
      svg,
      rect,
      text,
      image {
        color-scheme: only light;
        forced-color-adjust: none;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    </style>
  </defs>

  <image href="${templateImage}" x="0" y="0" width="${IMAGE_WIDTH}" height="${IMAGE_HEIGHT}" preserveAspectRatio="none"/>

  <rect x="65" y="128" width="734" height="806" fill="#ffffff" opacity="0.86"/>
  <rect x="0" y="1060" width="864" height="120" fill="#ffffff"/>

  <g font-family="Assistant, Arial, sans-serif" style="font-family: Assistant, Arial, sans-serif;">
    ${textLine('ב״ה', 432, 38, 24, 500, '#35546a')}
    ${textLine('בית חב״ד אזור התעשייה הרצליה פיתוח', 432, 190, 31, 800)}
    ${textLine('רח׳ משכית 22', 432, 241, 34, 600)}
    ${textLine('(שע״י מוסדות חב״ד הרצליה (ע״ר))', 432, 278, 21, 500)}
    ${textLine(`שעות הפתיחה (${storeDays}):`, 432, 327, 32, 800)}
    ${textLine(`\u2066${storeTime}\u2069`, 432, 383, 39, 800)}
    ${textLine(`פרשת ${parasha}${range ? ` - ${range}` : ''}`, 432, 453, 32, 800)}
    ${prayerContent}
    ${textLine(`לפרטים – WhatsApp בלבד: \u2066${siteConfig.contact.phone}\u2069`, 432, 1095, 20, 500, '#425b6c')}
    ${textLine(siteConfig.contact.email, 432, 1130, 20, 500, '#425b6c')}
    ${textLine('יחי אדוננו מורנו ורבינו מלך המשיח לעולם ועד', 432, 1165, 20, 500, '#425b6c')}
  </g>
</svg>`;

  // Render before the image reaches the browser, which can otherwise recolor
  // SVG when a device or browser forces dark mode.
  const font = await readFile(path.join(process.cwd(), 'public', 'fonts', 'Assistant.ttf'));
  const cacheKey = prayerImageKey(svg, font);
  let png = await readPrayerImage(cacheKey);
  if (!png && process.platform === 'linux' && !process.env.FONTCONFIG_FILE) {
    const fontConfigPath = path.join(process.cwd(), 'public', 'fonts', 'prayer-fonts.conf');
    await readFile(fontConfigPath);
    process.env.FONTCONFIG_FILE = fontConfigPath;
  }
  if (!png) {
    const { default: sharp } = await import('sharp');
    png = await sharp(Buffer.from(svg)).png().toBuffer();
    await savePrayerImage(cacheKey, png);
  }
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-store',
    },
  });
}
