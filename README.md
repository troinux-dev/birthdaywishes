# Birthday Wishes

A fullscreen birthday site for each person, built with Next.js and Supabase and hosted on Hostinger.

Each birthday gets its own link, made from the **date of birth (yyyyMMdd) + first name**:

| Where | Link |
|---|---|
| Always works | `https://<your-domain>/b/19861210thandeka` |
| With your own domain + wildcard DNS | `https://19861210thandeka.<your-domain>` |

Every birthday site has two pages:
1. **Celebrate:** "Happy Birthday [Name Surname]" and "Here's to [Age] years…", with balloons, bunting and confetti. Uploaded photos float inside some balloons.
2. **Slideshow:** a fullscreen slideshow of the messages, photos and videos.

The age is worked out from the date of birth. **Visitors don't log in.** Only admins (email + password) can create, edit or delete birthdays.
Google login is built in but switched off.

---

## Supabase

The schema in `supabase/schema.sql` is **already applied** to the project `viwuuyrcbmnqbzfysjgq`, with one sample birthday (`19961210amara`).
Re-running the file is safe.

You still need to do this once in the Supabase dashboard:

1. **Create your admin login.** Go to **Authentication → Users → Add user → Create new user** and tick *Auto Confirm User*.
2. **Make that email an admin.** In the SQL Editor, run:
   ```sql
   insert into public.admins (email) values ('you@example.com');
   ```
3. **Turn off public sign-ups.** Go to **Authentication → Sign In / Providers** and switch off *Allow new users to sign up*. Leave Email on and Google off.
4. **Set the URLs.** Go to **Authentication → URL Configuration**:
   - Site URL: `https://celestial-olive-fish-72.hostingersite.com` (change it when you connect your own domain)
   - Redirect URLs: add `http://localhost:3000` for local development

The publishable key in `.env.production` is public by design, and Row Level Security protects the data.
**Never** commit the `service_role` / secret key.

## Hostinger (Node.js web app)

The site deploys from `main` of this repo.

| Setting | Value |
|---|---|
| Framework | Next.js |
| Node version | 22.x (20.9 or newer is required) |
| Install | `npm install` |
| Build | `npm run build` |
| Start | `npm start` |
| Env vars | Already in `.env.production`. Anything set in hPanel overrides it. |

### Subdomains per birthday (optional, needs your own domain)

1. Connect your own domain to the Hostinger app.
2. Add a wildcard DNS record `*` that points to the same place as the main domain. If hPanel doesn't allow a wildcard for Node.js apps, add a subdomain per birthday instead.
3. Set `NEXT_PUBLIC_ROOT_DOMAIN=yourdomain.com` (in `.env.production` or hPanel) and redeploy.
   The dashboard then shows `19861210thandeka.yourdomain.com` links.
   `proxy.ts` routes `19861210thandeka.yourdomain.com/…` to `/b/19861210thandeka/…`.

Until then, the `/b/<slug>` links work everywhere, including on the `hostingersite.com` address.

## Using it

- Open the main domain and sign in to see the dashboard, where you can create a birthday (first name, surname, date of birth) and copy its link.
- **Open & edit** opens that person's site with the Customize panel (`E`). There you can edit details, upload photos and videos (≤ 50 MB, videos ≤ 60 s) and add messages.
- Open screens pick up new messages and photos live, and name or date changes within 30 seconds.
- Shortcuts: `F` fullscreen · `→` start the slideshow · `←`/`→` previous/next slide · `Space` pause. The controls hide after 3 seconds.

## Local development

```bash
cp .env.production .env.local
npm install
npm run dev
# http://localhost:3000                       → dashboard
# http://localhost:3000/b/19961210amara       → sample birthday
# http://19961210amara.localhost:3000         → same, via subdomain
```

## Turning on Google login later

1. In Supabase, go to **Authentication → Sign In / Providers → Google**, enable it and add the OAuth client ID and secret.
2. Set `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true` and redeploy. Google users still need their email in `public.admins`.

## Layout

```
app/page.tsx                    Dashboard (sign in, create/list/delete birthdays)
app/b/[slug]/layout.tsx         Loads one birthday; 404 card if the link is wrong
app/b/[slug]/page.tsx           Page 1: celebration
app/b/[slug]/wishes/page.tsx    Page 2: slideshow
proxy.ts                        Subdomain → /b/<slug> routing
components/AuthProvider.tsx     Session, admin check, sign-in form
components/BirthdayProvider.tsx Data for one birthday (Supabase + realtime)
components/Editor.tsx           Customize panel
supabase/schema.sql             Tables, RLS, slug trigger, storage bucket
```
