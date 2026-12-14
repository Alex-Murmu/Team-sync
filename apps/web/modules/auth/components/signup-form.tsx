"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2, Lock, Mail, User } from "lucide-react";
import { Button } from "@team-sync/ui";
import { registerSchema } from "@team-sync/validators";

import { trpc } from "@/lib/trpc/react";
import { AuthCard, AuthInput } from "./auth-card";
import { fieldErrorsFrom, formErrorMessage } from "../lib/errors";

export function SignupForm() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const signup = trpc.auth.signup.useMutation({
    onSuccess() {
      // The cookie is already set; refresh the session query before routing.
      utils.auth.me.invalidate();
      router.push("/dashboard");
      router.refresh();
    },
  });

  const formError = formErrorMessage(signup.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = registerSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    setErrors({});
    signup.mutate(parsed.data);
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Get started in less than a minute. No credit card required."
      oauthLabel="Sign up with GitHub"
      legalNote="By signing up, you agree to our Terms and Privacy Policy."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-foreground hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-3.5" method="post" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <AuthInput
          id="name"
          name="name"
          type="text"
          icon={User}
          autoComplete="name"
          placeholder="Full name"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label="Full name"
          error={errors.name?.[0]}
        />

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
          autoComplete="new-password"
          placeholder="Password (8+ characters)"
          minLength={8}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-label="Password (8+ characters)"
          error={errors.password?.[0]}
        />

        <Button
          type="submit"
          variant="outline"
          disabled={signup.isPending}
          className="mt-1 h-11 w-full rounded-lg border-border bg-secondary text-foreground shadow-none hover:bg-accent hover:text-foreground sm:h-10 dark:border-border dark:bg-secondary dark:hover:bg-accent"
        >
          {signup.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
