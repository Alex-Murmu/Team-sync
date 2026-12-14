export function splitIntoChunks(
  text: string,
  { size = 1200, overlap = 200 }: { size?: number; overlap?: number } = {}
): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (normalized.length === 0) return [];
  if (normalized.length <= size) return [normalized];

  const chunks: string[] = [];
  const step = Math.max(1, size - overlap);

  for (let start = 0; start < normalized.length; start += step) {
    const end = Math.min(start + size, normalized.length);
    const chunk = normalized.slice(start, end).trim();
    if (chunk.length > 0) chunks.push(chunk);
    if (end === normalized.length) break;
  }

  return chunks;
}
