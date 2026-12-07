# Unseen Unblocker

Unseen is a static website. It has no build step or server-side dependencies; the published site is served directly from this folder.

## Publish with GitHub Pages

1. Create a GitHub repository and upload the contents of this folder, including `index.html`, `src/`, and `assets/`.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the branch containing the site and the `/ (root)` folder, then save.
4. Open the published URL shown on the Pages settings screen.

The root `index.html` and relative asset paths support both a domain root and a GitHub project URL such as `https://username.github.io/repository/`.

The stylesheet and scripts use a shared version query in `index.html` to avoid stale cached copies after deployment. Bump that query value when publishing updates to those files.

## Publish with another static host

Create a static-site project from the repository and use the repository root as the publish directory. Leave the build command empty. For Netlify, Cloudflare Pages, or similar hosts, the output/publish directory is `.`.

## Local preferences

Open tabs and the bookmark toggle, along with appearance settings and Link Vault links, are stored in the browser's `localStorage` for the published site's origin. The browser keeps these preferences on that device; they do not sync between devices or browsers. Clearing site data removes them.

Games and some visual resources load third-party content, so an internet connection may be needed for those parts to work.

## Set up live chat

The Chat tab uses Supabase for accounts, messages, channels, friends, and live updates. Signup supports an optional email, and sign-in accepts either email or username. It has one fixed server, **Unseen Community**. The owner can create text channels and moderate members, but nobody can create another server. Profiles support bios, friends can accept, deny, cancel, or remove requests, and groups let you select existing friends. Owner warnings, mutes, bans, and removals are recorded in chat with the moderator, reason, and duration; timed mutes and bans expire automatically.

For a step-by-step project setup, see [`assets/Supabase Chat Setup.txt`](./assets/Supabase%20Chat%20Setup.txt). The owner assignment and verification SQL, without surrounding instructions, is in [`assets/Steezy Owner Setup SQL.txt`](./assets/Steezy%20Owner%20Setup%20SQL.txt).

### Supabase project options

The options shown during project creation should be:

- **Enable Data API: On.** The site uses Supabase's REST API and Realtime client.
- **Automatically expose new tables: Off is preferred.** The setup SQL explicitly grants the required roles access and enables row-level security (RLS).
- **Enable automatic RLS: Off is fine.** The SQL script enables RLS and installs the policies itself.
- **Postgres: Keep the default.** Do not choose the OrioleDB beta for this setup.

The Supabase Free plan is enough to start testing a small chat. Current listed limits include 500 MB database, 5 GB egress, 50,000 monthly active users, and up to two active projects. Free projects may pause after a week of inactivity, so it is not ideal for an always-on community. Check [Supabase pricing](https://supabase.com/pricing) for current limits.

### Configure the code and database

1. Create a Supabase project with the options above.
2. Open **SQL Editor** and run the entire [`supabase-chat.sql`](./supabase-chat.sql) file first—not the owner assignment snippet. It creates the fixed `Unseen Community` chat data model, the initial `#general` text channel, profile bios, a private username-login lookup, friend and conversation tables, timed moderation records and history, RLS policies, and Realtime publication entries. It also backfills profiles and login records for existing Supabase accounts whose signup metadata includes a valid username. If you already ran an earlier version of this script, run this updated script again before proceeding.
3. In **Project Settings → API**, copy the **Project URL** and **anon/public** (or publishable) key. In `src/chat.js`, replace:

   ```js
   const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
   const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
   const GIPHY_API_KEY = "YOUR_GIPHY_API_KEY";
   ```

   The Supabase URL and anon/publishable key are public browser values. **Never use a Supabase `service_role` or secret key in this file.** The database's RLS policies protect the data.
4. To enable GIF search, create a GIPHY developer API key and replace `YOUR_GIPHY_API_KEY`. GIFs are selected from GIPHY; the app does not upload files or allow arbitrary image attachments.
5. Deploy the username sign-in Edge Function from PowerShell in the project folder. Install the [Supabase CLI](https://supabase.com/docs/guides/cli/getting-started), then run `supabase login`, `supabase link --project-ref YOUR_PROJECT_REF`, and `supabase functions deploy chat-auth`. The project ref is the part between `https://` and `.supabase.co` in the Project URL. The function uses Supabase-provided environment values; the service-role key must remain server-side.
6. In **Authentication → Sign In / Providers → Email**, enable Email/password. Turn off **Confirm email** to permit email-less signups; those users cannot receive password-recovery messages. If a signup includes an email, its confirmation behavior follows the project setting.
7. Before publishing, run the site on a local web server (such as VS Code Live Server) or private preview. Create the first account with the exact username `Steezy`. Do not let other people sign up until the next step is complete.
8. Only after running the full setup SQL and creating the `Steezy` account, use the owner-assignment SQL in [`assets/Steezy Owner Setup SQL.txt`](./assets/Steezy%20Owner%20Setup%20SQL.txt) to assign and verify owner permissions:

   ```sql
   update public.chat_settings
   set owner_id = (
     select id from public.chat_profiles where username = 'Steezy'
   )
   where id = true;
   ```

   Confirm it was assigned with:

   ```sql
   select settings.owner_id, profile.username
   from public.chat_settings as settings
   join public.chat_profiles as profile on profile.id = settings.owner_id
   where settings.id = true;
   ```

   The protected owner account ID—not a display name—grants owner permissions. The SQL also reserves `Steezy` after setup. Refresh the Chat tab or sign out and back in to show owner tools.
9. Publish the static site. Username sign-in requires the deployed `chat-auth` Edge Function; email sign-in uses Supabase Auth directly.

If the SQL editor reports `relation "public.chat_settings" does not exist` on a line beginning with `update public.chat_settings`, it is running the owner assignment—not the schema. Creating an account does not create that table. Run the entire root [`supabase-chat.sql`](./supabase-chat.sql) file in the SQL Editor for the same project configured in `src/chat.js`, then confirm `select to_regclass('public.chat_settings');` returns `public.chat_settings` before running the owner assignment.

If Chat shows **Connect your Supabase project** even though the constants are set, check the browser console and the deployed `src/chat.js` URL. The host must return the JavaScript file with HTTP 200 and a JavaScript content type; a redirect to an HTML 403/error page prevents the chat module from starting. Upload the full folder structure, including `src/chat.js`, under the site's document root.

The Supabase JavaScript client is loaded from jsDelivr. Keep the Supabase project URL and public anon/publishable key in `src/chat.js` to connect automatically. Real-time channels, messages, friend requests, and DMs require an internet connection.
