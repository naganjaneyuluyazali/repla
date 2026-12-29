# Repla — household updates

A responsive web-app starter for household updates linked to an address. Residents can view a feed and manage subscription categories; a demo administrator can publish sample updates.

## Included
- Responsive dashboard for mobile and desktop
- Household address and member overview
- Feed filters and subscription toggles
- Demo publishing and home settings
- Browser-local persistence via localStorage
- GitHub Pages deployment workflow
- Starter Supabase/Postgres schema in `supabase/schema.sql`

## Deploy to GitHub Pages
1. Open repository **Settings → Pages**.
2. Choose **GitHub Actions** as the deployment source.
3. Push to `main` or run the workflow manually from the Actions tab.
4. When the workflow succeeds, the published URL appears in Settings → Pages.

## Important limitations
This version is in demo mode. Data is stored only in the current browser; invitations, login, email delivery, and shared backend persistence are not connected. Do not use it for real household data yet.

## Supabase setup for shared data
1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. Configure the project URL and publishable/anon key in `settings.js` (never expose a service-role key in browser code).
3. Implement secure household creation and invitation acceptance before enabling real membership. The schema intentionally has no client-side policy for adding members.
4. Add authentication redirect URLs for the deployed site, then test RLS with separate accounts.
5. Integrate the front-end feed and subscriptions with Supabase and complete a security review before launch.

The SQL is a starter schema, not a production security review. The current front end does not yet read/write the database.