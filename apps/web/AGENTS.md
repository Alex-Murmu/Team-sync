# AGENT.md — UI Architecture, Design System & Theme Guidelines

## 1. Monorepo Architecture & Component Rules (STRICT)

You are working inside a Turborepo monorepo with the following layout:
- `apps/web`: Next.js frontend application (consumes UI components; **never** defines raw shadcn primitives locally).
- `apps/api` & `apps/worker`: Backend services.
- `packages/ui`: Shared UI design system package (`@team-sync/ui`).
  - `packages/ui/src/components/`: All shadcn/ui primitives and composite UI components live here.
  - `packages/ui/src/lib/`: Utilities (e.g., `cn()`).
  - `packages/ui/src/index.ts`: Barrel export file. Every new component added to `packages/ui` **must** be exported from `index.ts`.
  - `packages/ui/components.json`: shadcn CLI configuration.

### Mandatory UI Rules
1. **Use `packages/ui` Exclusively:** Never install or create shadcn components inside `apps/web/components/ui`. All components must live in `packages/ui/src/components/` and be imported in `apps/web` via `@team-sync/ui`.
2. **Adding New Components:** When a UI pattern requires a new shadcn component, install or add it directly inside `packages/ui` (using `pnpm dlx shadcn@latest add <component>` from `packages/ui`), verify its styling matches the active theme tokens, and re-export it in `packages/ui/src/index.ts`.
3. **Only Shadcn & Theme-Matched Components:** Do not introduce third-party component libraries (e.g., MUI, AntD, Chakra) or unstyled ad-hoc widgets. Build all custom UI blocks by composing shadcn primitives (`Button`, `Badge`, `Card`, `NavigationMenu`, `Dialog`, `Input`, `Separator`, etc.) styled strictly with semantic Tailwind CSS variables.
4. **No Hardcoded Hex Colors in JSX:** Never write raw hex codes (`#000000`, `#10b981`, etc.) inside component classNames. Always use semantic CSS variable tokens (`bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `bg-muted`, `text-muted-foreground`, `bg-card`).

---

## 2. Theme System Architecture (`globals.css`)

The application supports **three switchable design themes** controlled via a `data-theme` attribute on `<html>` (e.g., `<html data-theme="sagepilot">`, `<html data-theme="cal">`, `<html data-theme="hybrid">`):

1. **`sagepilot` (Light / AI Workforce Editorial Aesthetic)**
2. **`cal` (Dark / High-Contrast Agentic Utility Aesthetic)**
3. **`hybrid` (Adaptive Daylight SaaS Aesthetic)**

Whenever updating `globals.css` (in `packages/ui` or `apps/web/src/app/globals.css`), preserve all three theme definitions so switching `data-theme` cleanly transforms surfaces, typography feel, borders, and accents without breaking component contracts.

---

## 3. Visual Specifications for Each Theme

### Theme 1: `sagepilot` (Light Editorial & Mint AI Aesthetic)
Inspired by clean, airy light-mode AI product interfaces:
- **Canvas & Surfaces:** Pure crisp white (`#FFFFFF`) background with subtle off-white (`#F8FAFC`) secondary surfaces and hairline `1px` borders (`#E5E7EB`).
- **Typography & Hierarchy:** Deep charcoal/near-black primary headings (`#111827`) with tight tracking (`tracking-tight`), paired with vibrant emerald/mint green (`#10B981` / `#059669`) highlight spans on key hero phrases. Body copy uses neutral slate (`#4B5563`).
- **Buttons & Pills:**
  - Primary CTA: Solid dark charcoal/black pill or rounded button (`#111827` background, `#FFFFFF` text, `rounded-full` or `rounded-xl`).
  - Secondary CTA: Minimal ghost/text button with subtle directional chevron (`>` / `→`).
  - Status Pills / Agent Badges: Floating white capsules (`rounded-full`) with soft elevation (`shadow-sm`), subtle gray border, and a vibrant green status dot or icon badge.
- **Background Accents:** Optional subtle ASCII/dot-matrix emerald radial patterns (`opacity-30`) behind hero sections—never behind dense data tables or forms.

### Theme 2: `cal` (Dark High-Contrast & Agentic Scheduling Aesthetic)
Inspired by dark-mode developer/scheduling interfaces:
- **Canvas & Surfaces:** True obsidian black (`#0A0A0A` / `#09090B`) canvas with elevated dark graphite cards/containers (`#141414` / `#18181B`) and crisp subtle borders (`#262626` / `rgba(255,255,255,0.1)`).
- **Navbar & Floating Containers:** Floating rounded container navbar (`rounded-2xl` or `rounded-full` with `border-border/60 bg-card/80 backdrop-blur-md`).
- **Typography & Hierarchy:** High-contrast pure white (`#FAFAFA`) bold display headings (`font-bold tracking-tight`) with inline visual pill embeds (e.g., mini status cards or icon badges nested cleanly alongside headings). Muted gray (`#A1A1AA`) subheadings.
- **Buttons & Pills:**
  - Primary CTA: Stark high-contrast white button (`#FFFFFF` background, `#09090B` text, `rounded-xl`, `font-medium`).
  - Secondary CTA: Dark elevated surface button (`#18181B` background, `#FAFAFA` text, `1px solid #27272A` border).
  - Micro-Badges: Dark pill (`#18181B`) with a sharp `NEW` tag badge and subtle warm amber/orange (`#F97316`) or emerald (`#22C55E`) status checkmarks.

### Theme 3: `hybrid` (Clean Neutral Workspace Aesthetic)
A balanced light/dark enterprise productivity theme for dense dashboards, tables, and multi-team workflows:
- **Canvas & Surfaces:** Soft alabaster (`#FAFAFA`) background in light mode (`#09090B` in dark mode) with pure white (`#FFFFFF`) elevated cards (`#121215` in dark mode) and crisp `1px` structural borders (`#E4E4E7`).
- **Accents & Controls:** Deep indigo/slate primary actions (`#18181B` or `#2563EB`), `0.5rem` (`rounded-lg`) border radius across inputs/cards for structured information density, and high legibility for charts, calendars, and data grids.

---

## 4. Reference `globals.css` Token Structure

Ensure `globals.css` defines semantic CSS variables mapped to Tailwind v4 `@theme inline` (or Tailwind v3 `@layer base`) as follows:

```css
@import "tailwindcss";

:root,
[data-theme="sagepilot"] {
  --background: #ffffff;
  --foreground: #111827;
  --card: #ffffff;
  --card-foreground: #111827;
  --popover: #ffffff;
  --popover-foreground: #111827;
  --primary: #111827;
  --primary-foreground: #ffffff;
  --secondary: #f3f4f6;
  --secondary-foreground: #111827;
  --muted: #f8fafc;
  --muted-foreground: #6b7280;
  --accent: #ecfdf5;
  --accent-foreground: #059669;
  --brand-highlight: #10b981;
  --destructive: #ef4444;
  --destructive-foreground: #ffffff;
  --border: #e5e7eb;
  --input: #e5e7eb;
  --ring: #10b981;
  --radius: 0.75rem;
}

[data-theme="cal"] {
  --background: #0a0a0a;
  --foreground: #fafafa;
  --card: #141414;
  --card-foreground: #fafafa;
  --popover: #141414;
  --popover-foreground: #fafafa;
  --primary: #ffffff;
  --primary-foreground: #09090b;
  --secondary: #1c1c1f;
  --secondary-foreground: #fafafa;
  --muted: #18181b;
  --muted-foreground: #a1a1aa;
  --accent: #27272a;
  --accent-foreground: #fafafa;
  --brand-highlight: #f97316;
  --destructive: #ef4444;
  --destructive-foreground: #fafafa;
  --border: #262626;
  --input: #262626;
  --ring: #d4d4d8;
  --radius: 0.75rem;
}

[data-theme="hybrid"] {
  --background: #fafafa;
  --foreground: #09090b;
  --card: #ffffff;
  --card-foreground: #09090b;
  --popover: #ffffff;
  --popover-foreground: #09090b;
  --primary: #18181b;
  --primary-foreground: #fafafa;
  --secondary: #f4f4f5;
  --secondary-foreground: #18181b;
  --muted: #f4f4f5;
  --muted-foreground: #71717a;
  --accent: #f4f4f5;
  --accent-foreground: #18181b;
  --brand-highlight: #2563eb;
  --destructive: #dc2626;
  --destructive-foreground: #fafafa;
  --border: #e4e4e7;
  --input: #e4e4e7;
  --ring: #18181b;
  --radius: 0.5rem;
}