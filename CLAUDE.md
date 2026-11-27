# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Yomahub (优迈空间) is a static portfolio website showcasing high-performance open source frameworks. This is a single-page application (SPA) built with React 19, TypeScript, and Vite. The design is clean with a few strong, focused motions — the projects orbiting the logo in the hero, a variable-font wordmark, and a horizontally scrolling project stream — and ships in a light and a dark theme.

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (runs on http://localhost:3000)
npm run dev

# Build for production (outputs to dist/)
npm run build

# Preview production build
npm run preview
```

## Architecture

### Tech Stack Characteristics

- **CDN-First Approach**: Tailwind CSS loaded via CDN in [index.html](index.html). React/lucide-react use ESM import maps pointing to esm.sh CDN for production builds.
- **No Routing**: Single page, normal window scrolling (no scroll-snap). The project section pins itself and turns vertical scroll into horizontal movement.
- **Tailwind + one stylesheet**: Simple layout/spacing uses Tailwind utility classes inline. Everything Tailwind can't express (variable-font settings, scroll-driven custom properties, keyframes) lives in [index.css](index.css), linked from [index.html](index.html). Tailwind's CDN stylesheet loads after it, so a single-class rule in index.css loses to a Tailwind utility on the same property.
- **No animation library**: All motion is hand-written (CSS + one shared `requestAnimationFrame` loop that writes to the DOM).
- **Type-Safe Data-Driven**: All project data centralized in [constants.tsx](constants.tsx), typed via [types.ts](types.ts).

### Application Structure

```
App.tsx (root component)
  └── #backdrop (one soft glow behind the page, tinted by the project on stage)
  └── Navbar (floating glass pill, hides on scroll down; mobile overlay menu)
  │   └── ThemeToggle (light / dark switch)
  └── main
      ├── Hero (variable-font wordmark, decoding tagline)
      │   └── Ecosystem (logo tile with the projects orbiting it; each one jumps to its panel)
      ├── ProjectsMarquee (two counter-running strips: project names, tags)
      ├── ProjectsGrid (pinned horizontal stream on wide screens, stacked on narrow)
      │   └── ProjectCard[] (mapped from PROJECTS constant)
      └── Footer (links, copyright + ICP, closing wordmark that widens on scroll)
```

Shared helpers: `Scramble` (decoding text), `Magnetic` (pointer-following wrapper), `Marquee` (endless strip).

### Key Files

- [constants.tsx](constants.tsx) - Single source of truth for all project data. Modify this to add/edit projects.
- [types.ts](types.ts) - TypeScript interfaces, primarily `Project` type definition.
- [index.html](index.html) - Inline script that sets the theme before first paint, Tailwind configuration (fonts, `yoma-*` colors), the Google Fonts link for the variable display face *Anybody*, import maps for CDN dependencies.
- [index.css](index.css) - Theme variables for both themes, global styles, all component effect styles and keyframes.
- [lib/motion.ts](lib/motion.ts) - The single shared rAF loop. `useFrame(cb)` gives every component scroll position, smoothed scroll velocity, pointer position and frame delta; `useLayout(cb)` re-measures on resize / page growth / font load.
- [lib/theme.ts](lib/theme.ts) - Theme switching: stores the choice in `localStorage` (`yoma-theme`), follows the system setting until the visitor chooses, and reveals the new theme with a circular view transition from the toggle.
- [lib/color.ts](lib/color.ts) - `hexToTriple`: turns a project's hex `accent` into the "r g b" form the stylesheet expects.
- [components/Ecosystem.tsx](components/Ecosystem.tsx) - The hero's orbit system. Dispatches the `yoma:goto-project` window event, which `ProjectsGrid` handles.
- [vite.config.ts](vite.config.ts) - Development server config (port 3000, host 0.0.0.0), path aliases (`@/*`), environment variable injection.

### Component Patterns

All components follow these conventions:

1. **Functional components** with `React.FC` type
2. **Per-frame work never goes through React state**: subscribe with `useFrame` and write to the DOM (`style`, custom properties) via refs. React state changes only on discrete events (active project, menu open).
3. **Custom properties drive CSS**: `ProjectsGrid` sets `--d` / `--ad` (a panel's distance from the viewport centre) on each panel every frame; the rules in index.css derive rotation, parallax, opacity and the name's font width from those two numbers.
4. **Project colors** come from `theme.accent` in constants, passed down as the `--accent` custom property. Add the `tinted` class to any element that sets `--accent`: it also gets `--accent-ink`, a version of the color that stays readable as text in the light theme.
5. **Lucide icons** for UI elements, either as `icon` prop (React component) or `logo` prop (SVG path)
6. **Reduced motion**: `prefers-reduced-motion` stops the orbit (planets stay put), the pinned stream (panels stack), the theme-switch transition and looping animations. Keep new effects behind the same checks.

### Styling System

- **Clean, with motion in a few focal places**: a calm background (one soft glow, no particle or starfield layers — the owner rejected a full-screen particle field as noisy), the logo's teal as the signature color, and each project's own brand color tinting the glow while that project is on screen.
- **Two themes**: the `data-theme` attribute on `<html>` is `dark` or `light`; index.css defines every color variable for both (`--bg`, `--surface`, `--ink`, `--mute`, `--teal-ink`, shadow and glow strengths). Never hard-code a page color in a component — use the variables or the `yoma-*` Tailwind colors, and check new UI in both themes.
- **Typography**: *Anybody* (variable width 50–150 and weight 100–900) for the wordmark, project names and other Latin display text – its width axis is animated (`font-variation-settings`). Body and Chinese text use the system stack (SF Pro / PingFang SC).
- **Custom Color Palette**: Tailwind's `yoma-bg`, `yoma-ink`, `yoma-mute`, `yoma-accent` point at the theme variables `--bg`, `--ink`, `--mute`, `--teal-ink`, so they follow the theme. Variables hold "r g b" triples, used as `rgb(var(--ink) / .5)`. `--teal` (#0ABAB5) is the brand fill and is the same in both themes.
- **Pinned containers use `overflow: clip`**, not `hidden`: a hidden container still scrolls when a link inside it takes focus, which shifts the project track.

### Path Aliases

The `@/*` alias resolves to the project root (configured in both [tsconfig.json](tsconfig.json) and [vite.config.ts](vite.config.ts)).

## Adding/Modifying Projects

Edit the `PROJECTS` array in [constants.tsx](constants.tsx). Each project requires:

- `id`: Unique identifier
- `name`, `description`, `longDescription`: Chinese text content
- `tags`: Array of technology tags
- `link`: Repository URL (Gitee or GitHub)
- `website`: (Optional) Official project website
- `icon` OR `logo`: Either a Lucide icon component or path to SVG in `/public/logo/`
- `theme`: Object with `accent` (hex brand color – drives the panel, its orbiting disc in the hero and the page glow), plus the legacy Tailwind classes `bgGradient`, `textColor`, `accentColor`, optional `titleColor` (only read by the unused `ProjectSection.tsx`)
- `stats`: (Optional) Display metric like "7.3K+ Stars"

Pick a bright `accent`: buttons put black text on it, and the light theme darkens it automatically where it is used as text. The logo always sits on a white disc, so dark logos are fine. The hero orbit shares the projects out over three orbits automatically (extras go to the outer ones), and the repository button reads "GitHub 仓库" or "Gitee 仓库" depending on the `link` host.

## Environment Variables

The project is configured for a `GEMINI_API_KEY` in [.env.local](.env.local), but this is currently unused in the codebase. Vite injects it as `process.env.GEMINI_API_KEY` and `process.env.API_KEY`.

## Build Output

Production builds output to `dist/` directory. The build uses Vite's optimized bundling with React 19's new JSX transform (`jsx: 'react-jsx'` in tsconfig).
