import {
  embedText,
  parseResumeText,
  splitIntoChunks,
  toVectorLiteral,
} from "@team-sync/ai";
import { prisma, query, type Prisma } from "@team-sync/database";
import { getObjectBytes } from "@team-sync/storage";
import { extractTextFromFile } from "../lib/extract-text";

const MAX_STORED_TEXT = 150_000;
const MAX_CHUNKS = 60;

/**
 * Downloads the original file, extracts text, asks the AI layer for structured
 * data (with a deterministic fallback when no LLM is configured) and stores
 * overlapping chunks plus embeddings for later RAG queries.
 */
export async function parseResumeJob(resumeId: string) {
  const resume = await prisma.resume.findUnique({
    where: { id: resumeId },
    select: {
      id: true,
      userId: true,
      fileKey: true,
      mimeType: true,
    },
  });

  if (!resume) {
    throw new Error(`Resume ${resumeId} not found`);
  }

  await prisma.resume.update({
    where: { id: resumeId },
    data: { status: "PARSING", parseError: null },
  });

  try {
    const bytes = await getObjectBytes(resume.fileKey);
    const text = (await extractTextFromFile(resume.mimeType, bytes))
      .replace(/\u0000/g, "")
      .trim();

    if (text.length < 40) {
      throw new Error("Could not extract readable text from this file");
    }

    const parsed = await parseResumeText(text);
    const storedText = text.slice(0, MAX_STORED_TEXT);

    await prisma.$transaction([
      prisma.documentChunk.deleteMany({
        where: { ownerType: "RESUME", ownerId: resumeId },
      }),
      prisma.resume.update({
        where: { id: resumeId },
        data: {
          status: "PARSED",
          parsedText: storedText,
          parsedJson: parsed as unknown as Prisma.InputJsonValue,
          parseError: null,
        },
      }),
    ]);

    const chunks = splitIntoChunks(storedText, {
      size: 1200,
      overlap: 200,
    }).slice(0, MAX_CHUNKS);

    for (let index = 0; index < chunks.length; index += 1) {
      const content = chunks[index];
      if (!content) continue;

      await query(
        `INSERT INTO document_chunks
           (owner_type, owner_id, chunk_index, content, embedding, metadata)
         VALUES ('RESUME', $1, $2, $3, $4::vector, $5::jsonb)`,
        [
          resumeId,
          index,
          content,
          toVectorLiteral(embedText(content)),
          JSON.stringify({
            resumeId,
            userId: resume.userId,
            chunkIndex: index,
          }),
        ]
      );
    }

    return {
      resumeId,
      status: "PARSED",
      chunks: chunks.length,
      skills: parsed.skills.length,
      experience: parsed.experience.length,
      education: parsed.education.length,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    await prisma.resume
      .update({
        where: { id: resumeId },
        data: { status: "FAILED", parseError: message.slice(0, 500) },
      })
      .catch(() => undefined);

    throw error;
  }
}
