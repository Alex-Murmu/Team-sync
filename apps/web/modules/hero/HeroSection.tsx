import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@team-sync/ui';
import { BinaryBridgeCanvas } from './BinaryBridgeCanvas';

interface HeroSectionProps {
  primaryHeading?: string;
  secondaryHeading?: string;
  description?: string;
  ctaLabel?: string;
}

export function HeroSection({
  primaryHeading = 'Where great talent',
  secondaryHeading = 'meets your hiring team.',
  description = 'BridgeHire is a direct engagement platform for candidates and hiring teams. Skip the black-hole job boards, collaborate on real workflows, and hire faster together.',
  ctaLabel = 'Get started',
}: HeroSectionProps) {
  return (
    <section className="bg-background bg-hero-radial text-foreground relative flex min-h-screen w-full flex-col justify-between overflow-hidden">
      {/* Continuous Film Grain Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Hero Copy & CTA */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pt-16 pb-6 text-center sm:pt-20">
        <h1 className="hero-display max-w-4xl text-4xl font-normal sm:text-6xl md:text-[64px]">
          <span className="text-foreground block">{primaryHeading}</span>
          <span className="text-hero-secondary mt-1 block">
            {secondaryHeading}
          </span>
        </h1>

        <p className="hero-body mt-6 max-w-2xl text-sm sm:text-base">
          {description}
        </p>

        {/* Primary CTA & Auth Links */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <Button
            asChild
            className="group shadow-cta hover:shadow-cta-hover h-auto gap-3.5 rounded-xl py-2 pr-2 pl-5 hover:bg-primary/95 active:scale-[0.99]"
          >
            <Link href="/signup">
              <span>{ctaLabel}</span>
              <span className="bg-primary-foreground text-primary flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105">
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </Button>

          <div className="text-muted-foreground mt-1 flex items-center gap-4 text-xs">
            <Link
              href="/login"
              className="hover:text-foreground transition-colors"
            >
              Sign in →
            </Link>
            <span className="text-muted-foreground/40">•</span>
            <Link
              href="/signup"
              className="hover:text-foreground transition-colors"
            >
              Sign up →
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Animated Binary Bridge */}
      <div className="relative z-10 w-full">
        <BinaryBridgeCanvas height={290} />
      </div>
    </section>
  );
}
