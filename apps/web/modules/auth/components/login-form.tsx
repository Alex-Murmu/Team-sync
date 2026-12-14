"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@team-sync/ui";
import { loginSchema } from "@team-sync/validators";

import { trpc } from "@/lib/trpc/react";
import { AuthCard, AuthInput } from "./auth-card";
import { fieldErrorsFrom, formErrorMessage } from "../lib/errors";

function safeNextPath(value: string | null): string {
  // Only allow same-origin absolute paths, never protocol-relative URLs.
  return value?.startsWith("/") && !value.startsWith("//")
    ? value
    : "/dashboard";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const login = trpc.auth.login.useMutation({
    onSuccess() {
      utils.auth.me.invalidate();
      router.push(safeNextPath(searchParams.get("next")));
      router.refresh();
    },
  });

  const formError = formErrorMessage(login.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    setErrors({});
    login.mutate(parsed.data);
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to continue to your workspace."
      oauthLabel="Sign in with GitHub"
      footer={
        <>
          New to Team Sync?{" "}
          <Link
            className="font-semibold text-foreground hover:underline"
            href="/signup"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-3.5" method="post" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <p
            className="rounded-sm border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <AuthInput
          id="email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="Email address"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-label="Email address"
          error={errors.email?.[0]}
        />

        <AuthInput
          id="password"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-label="Password"
          error={errors.password?.[0]}
        />

        <Button
          type="submit"
          variant="outline"
          disabled={login.isPending}
          className="mt-1 h-11 w-full rounded-lg border-border bg-secondary text-foreground shadow-none hover:bg-accent hover:text-foreground sm:h-10 dark:border-border dark:bg-secondary dark:hover:bg-accent"
        >
          {login.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
