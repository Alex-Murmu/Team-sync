"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { InterviewDifficulty } from "@team-sync/types";
import { interviewDifficultySchema } from "@team-sync/validators";
import {
  Badge,
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { Field } from "./field";
import { DIFFICULTY_LABEL } from "../lib/interview";

const DURATIONS = [10, 20, 30, 45, 60] as const;
const QUESTION_COUNTS = [4, 6, 8, 10] as const;

function splitStack(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ].slice(0, 12);
}

export function InterviewConfigView() {
  const profile = trpc.profile.get.useQuery();
  const skills = trpc.profile.skills.list.useQuery();
  const resumes = trpc.resume.list.useQuery();

  if (profile.isLoading || skills.isLoading || resumes.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (profile.error || !profile.data) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {profile.error?.message ?? "Could not load your profile."}
      </p>
    );
  }

  const parsedResumes = (resumes.data?.resumes ?? []).filter(
    (resume) => resume.status === "PARSED"
  );

  return (
    <InterviewConfigForm
      defaultRole={profile.data.profile.desiredRole ?? ""}
      defaultStack={skills.data?.skills.map((skill) => skill.name).slice(0, 6) ?? []}
      resumes={parsedResumes.map((resume) => ({
        id: resume.id,
        fileName: resume.fileName,
        isPrimary: resume.isPrimary,
      }))}
    />
  );
}

function InterviewConfigForm({
  defaultRole,
  defaultStack,
  resumes,
}: {
  defaultRole: string;
  defaultStack: string[];
  resumes: Array<{ id: string; fileName: string; isPrimary: boolean }>;
}) {
  const router = useRouter();
  const utils = trpc.useUtils();

  const primary = resumes.find((resume) => resume.isPrimary) ?? resumes[0];
  const [targetRole, setTargetRole] = useState(defaultRole);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("MEDIUM");
  const [duration, setDuration] = useState("30");
  const [questionCount, setQuestionCount] = useState("6");
  const [resumeId, setResumeId] = useState(primary?.id ?? "none");
  const [stackText, setStackText] = useState(defaultStack.join(", "));
  const [context, setContext] = useState("");
  const [error, setError] = useState<string | null>(null);

  const stack = splitStack(stackText);

  const create = trpc.interview.create.useMutation({
    onSuccess(data) {
      utils.interview.list.invalidate();
      utils.interview.stats.invalidate();
      router.push(`/interviews/${data.interview.id}`);
    },
    onError(mutationError) {
      setError(mutationError.message);
    },
  });

  function toggleSkill(name: string) {
    const current = splitStack(stackText);
    const next = current.includes(name)
      ? current.filter((item) => item !== name)
      : [...current, name];
    setStackText(next.join(", "));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (targetRole.trim().length < 2) {
      setError("Enter the role you want to practise for.");
      return;
    }

    create.mutate({
      targetRole: targetRole.trim(),
      difficulty,
      techStack: stack,
      durationMinutes: Number(duration),
      questionCount: Number(questionCount),
      resumeId: resumeId === "none" ? null : resumeId,
      context: context.trim(),
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Practice studio</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
          Set up a mock interview
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          The interviewer uses your target role, stack and resume context. You can
          review the generated questions before starting the timer.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form
          className="space-y-6 rounded-xl border border-border bg-card p-6"
          onSubmit={submit}
        >
          <div className="space-y-4">
            <div>
              <h2 className="font-semibold text-foreground">Role and focus</h2>
              <p className="text-sm text-muted-foreground">
                Be specific: “Senior Backend Engineer” gets sharper questions than
                “Engineer”.
              </p>
            </div>

            <Field htmlFor="interview-target-role" label="Target role">
              <Input
                id="interview-target-role"
                maxLength={120}
                onChange={(event) => setTargetRole(event.target.value)}
                placeholder="e.g. Senior Backend Engineer"
                value={targetRole}
              />
            </Field>

            <Field
              hint="Comma separated. Questions are tailored to these technologies."
              htmlFor="interview-tech-stack"
              label="Tech stack"
            >
              <Input
                id="interview-tech-stack"
                onChange={(event) => setStackText(event.target.value)}
                placeholder="TypeScript, PostgreSQL, React"
                value={stackText}
              />
            </Field>

            {defaultStack.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {defaultStack.map((skill) => {
                  const selected = stack.includes(skill);
                  return (
                    <button
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        selected
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                      key={skill}
                      onClick={() => toggleSkill(skill)}
                      type="button"
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="space-y-4 border-t border-border pt-6">
            <div>
              <h2 className="font-semibold text-foreground">Format</h2>
              <p className="text-sm text-muted-foreground">
                Difficulty changes the depth and pressure of the questions.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Difficulty">
                <Select
                  onValueChange={(value) =>
                    setDifficulty(value as InterviewDifficulty)
                  }
                  value={difficulty}
                >
                  <SelectTrigger aria-label="Difficulty">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {interviewDifficultySchema.options.map((value) => (
                      <SelectItem key={value} value={value}>
                        {DIFFICULTY_LABEL[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Duration">
                <Select onValueChange={setDuration} value={duration}>
                  <SelectTrigger aria-label="Duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATIONS.map((value) => (
                      <SelectItem key={value} value={String(value)}>
                        {value} minutes
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Questions">
                <Select onValueChange={setQuestionCount} value={questionCount}>
                  <SelectTrigger aria-label="Questions">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_COUNTS.map((value) => (
                      <SelectItem key={value} value={String(value)}>
                        {value} questions
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-6">
            <div>
              <h2 className="font-semibold text-foreground">Context</h2>
              <p className="text-sm text-muted-foreground">
                Resume chunks are retrieved with pgvector, so questions can probe
                your real projects instead of generic prompts.
              </p>
            </div>

            <Field
              hint={
                resumes.length === 0
                  ? "Upload and parse a resume in your profile to unlock resume-aware questions."
                  : "Only parsed resumes are listed."
              }
              label="Resume"
            >
              <Select onValueChange={setResumeId} value={resumeId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No resume context</SelectItem>
                  {resumes.map((resume) => (
                    <SelectItem key={resume.id} value={resume.id}>
                      {resume.fileName}
                      {resume.isPrimary ? " (primary)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field
              hint="Optional: paste a job description or the areas you want to focus on."
              htmlFor="interview-context"
              label="Extra context"
            >
              <Textarea
                id="interview-context"
                maxLength={4000}
                onChange={(event) => setContext(event.target.value)}
                placeholder="Paste a job description, or say what you want to practise…"
                rows={5}
                value={context}
              />
            </Field>
          </div>

          {error ? (
            <p
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            <Button disabled={create.isPending} type="submit">
              {create.isPending ? "Generating questions…" : "Generate interview"}
            </Button>
            <Button
              onClick={() => router.push("/interviews")}
              type="button"
              variant="ghost"
            >
              Cancel
            </Button>
            <p className="text-xs text-muted-foreground">
              Uses the built-in interviewer by default. No API key required.
            </p>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">What you get</h2>
            <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
              <Bullet>Questions grounded in your resume and target stack</Bullet>
              <Bullet>A chat-style interview with a countdown timer</Bullet>
              <Bullet>Follow-up questions when an answer stays shallow</Bullet>
              <Bullet>
                A scorecard with technical, clarity and depth feedback
              </Bullet>
            </ul>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">Ready context</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="secondary">{stack.length} technologies</Badge>
              <Badge variant="secondary">{Number(questionCount)} questions</Badge>
              <Badge variant="secondary">{duration} min</Badge>
            </div>
            {resumes.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                No parsed resume yet — the interview will use your profile instead.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span
        aria-hidden
        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-highlight"
      />
      {children}
    </li>
  );
}
