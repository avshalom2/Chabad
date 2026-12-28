export function productSku(slug) {
  return slug.match(/^mezuzah-(uk[0-9]+)$/i)?.[1].toUpperCase();
}

export function inquiryUrl({ title, slug }, phone) {
  const sku = productSku(slug);
  const message = [
    'שלום, אשמח לברר לגבי המוצר הבא',
    title,
    sku && `מק״ט ${sku}`,
    `https://www.chabadmaskit.org.il/articles/${encodeURIComponent(slug)}`,
    'האם הוא זמין ומה המחיר?',
  ].filter(Boolean).join('\n');
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
