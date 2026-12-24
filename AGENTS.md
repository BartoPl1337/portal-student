<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

`node_modules/convex/docs/index.md` lists every page.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

## Student Portal UI

For new portal screens and changes to existing ones, follow the approved dashboard design unless the user requests a different direction. Use `prototypes/Student-Portal.html` as the visual reference. The other HTML prototypes are earlier explorations.

- Keep each page’s components in `components/<route>/` (use `dashboard` for `/`). Keep portal data in `components/data/`, layout components in `components/layout/`, and reusable controls in `components/shared/` or `components/ui/`.
- Use one main component per file with matching kebab-case names (e.g. `RoomCard` in `room-card.tsx`). Let the page component compose its sections. Split independent views, repeated items and complex state into focused components and hooks. Keep small helpers local and avoid splitting simple views just to meet a line count.
- Put types shared within a feature in its `types.ts` when useful. Keep state near its consumers and pass only the props they need.
- Build features in the Next.js app. Reuse the shared layout in `components/layout/sidebar-wrapper.tsx`, navigation in `components/layout/app-sidebar.tsx`, and header in `components/layout/dashboard-header.tsx`. See `components/dashboard/dashboard.tsx` for an example.
- Keep the floating glass sidebar with compact and expanded modes, and the bottom dock on phones. Use Manrope, Polish UI copy, and Tailwind utilities with the shared glass treatments in `components/shared/portal-styles.ts`.
- Use the theme variables and preferences from `components/settings/use-preferences.ts` so new screens respect the selected palette, wallpaper, and transparency. Jade and the mountain wallpaper are defaults.
- Check new views on desktop and mobile, including readable text against the wallpaper and enough space for navigation.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
