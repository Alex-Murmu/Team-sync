
'use client';

import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Sparkles, X } from 'lucide-react';

export type EngagementRole = 'candidate' | 'hiring';

interface EngagementModalProps {
  isOpen: boolean;
  initialRole?: EngagementRole;
  onClose: () => void;
}

export function EngagementModal({
  isOpen,
  initialRole = 'hiring',
  onClose,
}: EngagementModalProps) {
  if (!isOpen) return null;

  // Keying the content on the requested role resets the internal form state
  // without synchronising it from an effect.
  return (
    <EngagementModalContent
      initialRole={initialRole}
      key={initialRole}
      onClose={onClose}
    />
  );
}

function EngagementModalContent({
  initialRole,
  onClose,
}: {
  initialRole: EngagementRole;
  onClose: () => void;
}) {
  const [role, setRole] = useState<EngagementRole>(initialRole);
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState('');
  const [contextInput, setContextInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setEmail('');
    setContextInput('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#131720] p-6 text-white shadow-2xl sm:p-8">
        <button
          onClick={resetAndClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Role Switcher */}
        <div className="mb-6 inline-flex rounded-xl border border-white/10 bg-[#0b0d12] p-1">
          <button
            type="button"
            onClick={() => {
              setRole('candidate');
              setSubmitted(false);
            }}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition ${
              role === 'candidate'
                ? 'bg-[#e8eaed] text-[#0f1115]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            For Candidates
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('hiring');
              setSubmitted(false);
            }}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition ${
              role === 'hiring'
                ? 'bg-[#e8eaed] text-[#0f1115]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            For Hiring Teams
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-medium text-white">
              {role === 'candidate'
                ? 'Candidate profile queued'
                : 'Hiring workspace ready'}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
              {role === 'candidate'
                ? `We sent a direct warm-intro link to ${email}. Connect with engineering leads without recruiter black holes.`
                : `We sent your workspace invite to ${email}. Start collaborating directly with vetted candidates.`}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-6 rounded-xl bg-[#e8eaed] px-5 py-2.5 text-sm font-medium text-[#0f1115] transition hover:bg-white"
            >
              Back to overview
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h3 className="text-xl font-medium tracking-tight text-white">
                {role === 'candidate'
                  ? 'Talk directly with the team building the product.'
                  : 'Engage high-signal candidates in real time.'}
              </h3>
              <p className="mt-1.5 text-sm text-slate-400">
                {role === 'candidate'
                  ? 'Share your GitHub or portfolio once and unlock async technical conversations with hiring managers.'
                  : 'Replace slow resume screening with collaborative work trials and direct candidate threads.'}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {role === 'candidate' ? 'Email address' : 'Work email'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    role === 'candidate'
                      ? 'alex@domain.com'
                      : 'lead@company.com'
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b0d12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-white/30"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {role === 'candidate'
                    ? 'Primary stack or GitHub handle'
                    : 'Open roles you are hiring for'}
                </label>
                <input
                  type="text"
                  value={contextInput}
                  onChange={(e) => setContextInput(e.target.value)}
                  placeholder={
                    role === 'candidate'
                      ? 'Next.js, TypeScript, Node.js — github.com/username'
                      : 'Senior Full-Stack Engineer, AI Product Designer'
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b0d12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-white/30"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3">
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-slate-300" />
                Zero cold-spam guarantee
              </span>
              <button
                type="submit"
                className="group inline-flex items-center gap-2.5 rounded-xl bg-[#e8eaed] py-2 pr-2 pl-4 text-sm font-medium text-[#0f1115] transition hover:bg-white"
              >
                <span>
                  {role === 'candidate'
                    ? 'Join as Candidate'
                    : 'Launch Team Space'}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f1115] text-white">
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}