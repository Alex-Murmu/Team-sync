"use client";

import { useRef, useState } from "react";
import type { ResumeStatus } from "@team-sync/types";
import {
  RESUME_MAX_BYTES,
  resumeContentTypeSchema,
} from "@team-sync/validators";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";

const STATUS: Record<
  ResumeStatus,
  { label: string; variant: "secondary" | "warning" | "success" | "destructive" }
> = {
  PENDING: { label: "Pending upload", variant: "secondary" },
  UPLOADED: { label: "Queued", variant: "warning" },
  PARSING: { label: "Parsing…", variant: "warning" },
  PARSED: { label: "Parsed", variant: "success" },
  FAILED: { label: "Failed", variant: "destructive" },
};

const ACTIVE: ResumeStatus[] = ["PENDING", "UPLOADED", "PARSING"];

const DOCX =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function detectContentType(
  file: File
): (typeof resumeContentTypeSchema.options)[number] | null {
  if (file.type === "application/pdf") return "application/pdf";
  if (file.type === DOCX) return DOCX;

  // Some systems report an empty MIME type; fall back to the extension.
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".docx")) return DOCX;
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function summarize(json: unknown): {
  summary: string | null;
  skills: number;
  experience: number;
  education: number;
} | null {
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;

  const record = json as Record<string, unknown>;
  const count = (value: unknown) => (Array.isArray(value) ? value.length : 0);

  return {
    summary:
      typeof record.summary === "string" && record.summary.trim().length > 0
        ? record.summary.trim()
        : null,
    skills: count(record.skills),
    experience: count(record.experience),
    education: count(record.education),
  };
}

export function ResumeSection() {
  const fileInput = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = trpc.resume.list.useQuery(undefined, {
    refetchInterval: (query) => {
      const data = query.state.data as
        | { resumes: Array<{ status: ResumeStatus }> }
        | undefined;

      return data?.resumes.some((resume) => ACTIVE.includes(resume.status))
        ? 2500
        : false;
    },
  });

  const createUpload = trpc.resume.createUpload.useMutation();
  const confirm = trpc.resume.confirm.useMutation();
  const download = trpc.resume.download.useMutation();
  const setPrimary = trpc.resume.setPrimary.useMutation();
  const reparse = trpc.resume.reparse.useMutation();
  const importParsed = trpc.resume.importParsed.useMutation();
  const remove = trpc.resume.delete.useMutation();

  async function refresh() {
    await list.refetch();
    utils.profile.completion.invalidate();
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;

    setError(null);
    const contentType = detectContentType(file);

    if (!contentType) {
      setError("Use a PDF or DOCX file.");
      return;
    }
    if (file.size > RESUME_MAX_BYTES) {
      setError(`File must be at most ${formatBytes(RESUME_MAX_BYTES)}.`);
      return;
    }

    setUploading(true);

    try {
      const upload = await createUpload.mutateAsync({
        fileName: file.name,
        contentType,
        size: file.size,
      });

      const body = new FormData();
      for (const [key, value] of Object.entries(upload.fields)) {
        body.append(key, value);
      }
      body.append("file", file);

      const response = await fetch(upload.url, { method: "POST", body });
      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      await confirm.mutateAsync({ resumeId: upload.resumeId });
      await refresh();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Could not upload the resume."
      );
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function handleDownload(id: string) {
    setError(null);
    // Open the tab synchronously so popup blockers allow the signed URL.
    const tab = window.open("", "_blank");

    try {
      const { url } = await download.mutateAsync({ id });
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (downloadError) {
      tab?.close();
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "Could not create a download link."
      );
    }
  }

  async function handlePrimary(id: string) {
    setBusyId(id);
    try {
      await setPrimary.mutateAsync({ id });
      await list.refetch();
    } catch (primaryError) {
      setError(
        primaryError instanceof Error
          ? primaryError.message
          : "Could not update the primary resume."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleReparse(id: string) {
    setBusyId(id);
    try {
      await reparse.mutateAsync({ id });
      await list.refetch();
    } catch (reparseError) {
      setError(
        reparseError instanceof Error
          ? reparseError.message
          : "Could not queue the resume again."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleImport(id: string) {
    setBusyId(id);
    try {
      const result = await importParsed.mutateAsync({ id });
      setNotice((current) => ({
        ...current,
        [id]:
          result.imported === 0
            ? "Everything in this resume is already on your profile."
            : `Added ${result.imported} item${result.imported === 1 ? "" : "s"} (${result.skills} skills, ${result.experiences} roles, ${result.educations} education).`,
      }));
      utils.profile.completion.invalidate();
      utils.profile.experience.list.invalidate();
      utils.profile.education.list.invalidate();
      utils.profile.skills.list.invalidate();
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : "Could not import the parsed resume."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string, fileName: string) {
    if (!window.confirm(`Delete "${fileName}"? This cannot be undone.`)) return;

    setBusyId(id);
    try {
      await remove.mutateAsync({ id });
      await refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the resume."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      className="scroll-mt-24 rounded-xl border border-border bg-card p-6"
      id="resume"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-foreground">Resume</h2>
          <p className="text-sm text-muted-foreground">
            PDF or DOCX, up to 10 MB. We extract the text and build a structured
            profile you can review.
          </p>
        </div>
        <input
          ref={fileInput}
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
          type="file"
        />
        <Button
          disabled={uploading}
          onClick={() => fileInput.current?.click()}
          type="button"
        >
          {uploading ? "Uploading…" : "Upload resume"}
        </Button>
      </div>

      {error ? (
        <p
          className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-4 space-y-3">
        {list.isLoading ? (
          <div className="h-20 animate-pulse rounded-lg bg-muted" />
        ) : null}

        {list.data?.resumes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No resume yet. Upload one to populate your profile automatically.
          </p>
        ) : null}

        {list.data?.resumes.map((resume) => {
          const status = STATUS[resume.status as ResumeStatus] ?? STATUS.PENDING;
          const parsed = summarize(resume.parsedJson);
          const busy = busyId === resume.id;

          return (
            <div
              className="rounded-lg border border-border p-4"
              key={resume.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-foreground">
                      {resume.fileName}
                    </p>
                    <Badge variant={status.variant}>{status.label}</Badge>
                    {resume.isPrimary ? (
                      <Badge variant="outline">Primary</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatBytes(resume.sizeBytes)} ·{" "}
                    {resume.mimeType === "application/pdf" ? "PDF" : "DOCX"}
                    {resume.parseError ? ` · ${resume.parseError}` : ""}
                  </p>
                  {parsed?.summary ? (
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {parsed.summary}
                    </p>
                  ) : null}
                  {parsed ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {parsed.skills} skills · {parsed.experience} roles ·{" "}
                      {parsed.education} education entries detected
                    </p>
                  ) : null}
                  {notice[resume.id] ? (
                    <p className="mt-2 text-xs text-foreground">
                      {notice[resume.id]}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {resume.status === "PARSED" && resume.parsedJson ? (
                    <Button
                      disabled={busy}
                      onClick={() => void handleImport(resume.id)}
                      size="sm"
                      variant="secondary"
                    >
                      Add to profile
                    </Button>
                  ) : null}
                  <Button
                    disabled={busy}
                    onClick={() => void handleDownload(resume.id)}
                    size="sm"
                    variant="outline"
                  >
                    Download
                  </Button>
                  {!resume.isPrimary && resume.status === "PARSED" ? (
                    <Button
                      disabled={busy}
                      onClick={() => void handlePrimary(resume.id)}
                      size="sm"
                      variant="outline"
                    >
                      Make primary
                    </Button>
                  ) : null}
                  {resume.status === "PARSED" || resume.status === "FAILED" ? (
                    <Button
                      disabled={busy}
                      onClick={() => void handleReparse(resume.id)}
                      size="sm"
                      variant="outline"
                    >
                      Re-parse
                    </Button>
                  ) : null}
                  <Button
                    disabled={busy}
                    onClick={() => void handleDelete(resume.id, resume.fileName)}
                    size="sm"
                    variant="ghost"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
