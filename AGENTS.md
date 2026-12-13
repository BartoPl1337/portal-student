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

- Build features in the Next.js app. Reuse the shared layout in `components/sidebar-wrapper.tsx`, navigation in `components/app-sidebar.tsx`, and header in `components/dashboard-header.tsx`. See `components/dashboard.tsx` for an example.
- Keep the floating glass sidebar with compact and expanded modes, and the bottom dock on phones. Use Manrope, Polish UI copy, and Tailwind utilities with the shared glass treatments in `components/portal-styles.ts`.
- Use the theme variables and preferences from `components/portal-preferences.tsx` so new screens respect the selected palette, wallpaper, and transparency. Jade and the mountain wallpaper are defaults.
- Check new views on desktop and mobile, including readable text against the wallpaper and enough space for navigation.
