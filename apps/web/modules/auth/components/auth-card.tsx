"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { Button, Card, CardContent, Input } from "@team-sync/ui";

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

const CROSSHAIRS = [
  "-top-[6.5px] -left-[6.5px]",
  "-top-[6.5px] -right-[6.5px]",
  "-bottom-[6.5px] -left-[6.5px]",
  "-bottom-[6.5px] -right-[6.5px]",
];

export function AuthCard({
  title,
  subtitle,
  oauthLabel = "Continue with GitHub",
  legalNote,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  oauthLabel?: string;
  legalNote?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  const [oauthUnavailable, setOauthUnavailable] = useState(false);

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 grid-rows-[1fr_auto_1fr] overflow-x-hidden bg-background text-foreground antialiased md:grid-cols-[1fr_minmax(400px,460px)_1fr] ">
      <div className="hidden border-r border-b border-border/60 md:block" />
      <div className="flex min-w-0 flex-col items-center justify-end border-b border-border/60 px-4 pt-8 pb-5 text-center sm:px-6 sm:pt-10 sm:pb-6 md:pt-12 md:pb-8">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        <p className="mt-2 max-w-[280px] text-xs leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
      </div>
      <div className="hidden border-b border-l border-border/60 md:block" />

      <div className="hidden border-r border-b border-border/60 md:block" />
      <div className="relative flex min-w-0 items-center justify-center border-b border-border/60 px-4 py-4 sm:px-6 sm:py-5 md:p-2">
        {CROSSHAIRS.map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 hidden h-3 w-3 items-center justify-center md:flex ${pos}`}
          >
            <span className="h-[1px] w-full bg-border" />
            <span className="absolute h-full w-[1px] bg-border" />
          </span>
        ))}

        <Card className="w-full max-w-[440px] rounded-sm border-border/80 bg-card py-8 shadow-none sm:py-20 md:max-w-none">
          <CardContent className="px-4 sm:px-6">
            <Button
              type="button"
              onClick={() => setOauthUnavailable(true)}
              className="h-11 w-full rounded-sm sm:h-10"
            >
              <GitHubIcon />
              {oauthLabel}
            </Button>
            {oauthUnavailable ? (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                GitHub sign-in is not enabled yet. Please use your email below.
              </p>
            ) : null}

            <div className="my-4 flex items-center gap-3 sm:my-5">
              <div className="h-[1px] flex-1 bg-border/80" />
              <span className="text-xs text-muted-foreground">or with email</span>
              <div className="h-[1px] flex-1 bg-border/80" />
            </div>

            {children}

            {legalNote ? (
              <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
                {legalNote}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
      <div className="hidden border-b border-l border-border/60 md:block" />

      <div className="hidden border-r border-border/60 md:block" />
      <div className="flex min-w-0 items-start justify-center px-4 pt-5 pb-8 text-center sm:px-6 sm:pt-6 sm:pb-12">
        <p className="text-xs text-muted-foreground">{footer}</p>
      </div>
      <div className="hidden border-l border-border/60 md:block" />
    </div>
  );
}

const INPUT_CLASS =
  "h-11 rounded-sm border-border bg-secondary pr-3 pl-10 text-base text-foreground shadow-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-0 sm:h-10 sm:text-sm dark:bg-secondary";

export function AuthInput({
  icon: Icon,
  error,
  type = "text",
  className = "",
  ...props
}: ComponentProps<typeof Input> & {
  icon: LucideIcon;
  error?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-1">
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type={isPassword && showPassword ? "text" : type}
          aria-invalid={Boolean(error)}
          className={`${INPUT_CLASS} ${isPassword ? "pr-11 sm:pr-10" : ""} ${className}`}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
