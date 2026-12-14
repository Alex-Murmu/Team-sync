/**
 * Deterministic, dependency-free embeddings.
 *
 * They are hashed bag-of-words vectors: good enough for lexical similarity and
 * for exercising the pgvector pipeline without an API key. When an embedding
 * provider is configured later, only this module changes — stored vectors and
 * the SQL operators stay the same.
 */
export const EMBEDDING_DIMENSIONS = 1536;

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are",
  "was", "were", "have", "has", "had", "not", "but", "all", "can", "will",
  "our", "their", "they", "them", "his", "her", "its", "into", "about", "over",
  "also", "more", "than", "then", "when", "what", "which", "who", "how", "why",
  "a", "an", "of", "to", "in", "on", "at", "by", "as", "is", "it", "or", "be",
  "we", "i", "my", "me", "do", "does", "did", "so", "if", "up", "out",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

/** FNV-1a: fast, stable across processes (unlike Math.random or Date). */
function hash(value: string): number {
  let hashValue = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    hashValue ^= value.charCodeAt(index);
    hashValue = Math.imul(hashValue, 0x01000193);
  }

  return hashValue >>> 0;
}

export function embedText(text: string): number[] {
  const vector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  const tokens = tokenize(text);

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token) continue;

    const tokenHash = hash(token);
    const tokenIndex = tokenHash % EMBEDDING_DIMENSIONS;
    vector[tokenIndex] = (vector[tokenIndex] ?? 0) + (tokenHash & 1 ? 1 : -1);

    // Bigrams capture a little word order ("machine learning").
    const next = tokens[index + 1];
    if (next) {
      const bigramHash = hash(`${token} ${next}`);
      const bigramIndex = bigramHash % EMBEDDING_DIMENSIONS;
      vector[bigramIndex] =
        (vector[bigramIndex] ?? 0) + (bigramHash & 1 ? 0.5 : -0.5);
    }
  }

  let norm = 0;
  for (const value of vector) norm += value * value;
  norm = Math.sqrt(norm);

  if (norm === 0) return vector;
  return vector.map((value) => Number((value / norm).toFixed(6)));
}

/** pgvector accepts the textual representation `[0.1,0.2,...]`. */
export function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    const left = a[index] ?? 0;
    const right = b[index] ?? 0;
    dot += left * right;
    normA += left * left;
    normB += right * right;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
