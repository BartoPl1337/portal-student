<!-- convex-ai-start -->
This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read `convex/_generated/ai/guidelines.md` first** for important guidelines on how to correctly use Convex APIs and patterns. The file contains rules that override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running `npx convex ai-files install`.
<!-- convex-ai-end -->

## Student Portal UI

For new portal screens and changes to existing ones, follow the approved dashboard design unless the user requests a different direction. Use `prototypes/Student-Portal.html` as the visual reference. The other HTML prototypes are earlier explorations.

- Build features in the Next.js app. Reuse the shared layout in `components/sidebar-wrapper.tsx`, navigation in `components/app-sidebar.tsx`, and header in `components/dashboard-header.tsx`. See `components/dashboard.tsx` for an example.
- Keep the floating glass sidebar with compact and expanded modes, and the bottom dock on phones. Use Manrope, Polish UI copy, and Tailwind utilities with the shared glass treatments in `components/portal-styles.ts`.
- Use the theme variables and preferences from `components/portal-preferences.tsx` so new screens respect the selected palette, wallpaper, and transparency. Jade and the mountain wallpaper are defaults.
- Check new views on desktop and mobile, including readable text against the wallpaper and enough space for navigation.
