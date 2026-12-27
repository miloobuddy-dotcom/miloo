# Miloo web: three Vercel projects

The web folder holds three independent sites. Each one deploys on its own, so each folder is self-contained.

| Folder | What it is | Vercel "Root Directory" |
|---|---|---|
| `public/` | Marketing site: home, features, Meet Miloo, Support, Download, guides. Includes the support-form API in `public/api/feedback.js` and the build tools in `public/tools/`. | `web/public` |
| `admin/` | Admin dashboard (Firebase, demo mode until configured). Set `noindex`. | `web/admin` |
| `brand/` | Brand guide (colors, mascot, theme). Set `noindex`; not linked from the public site. | `web/brand` |

No build step. Plain HTML, CSS and JS, plus one edge function.

## Public site
- Edit pages in `public/tools/gen-public.mjs`, then run `node web/public/tools/gen-public.mjs`. It writes the pages, the sitemap, `robots.txt`, `llms.txt`, and copies the brand theme and mascot images into `admin/` and `brand/`.
- Local preview: `cd web/public && python3 -m http.server 8080`, then open http://localhost:8080. The support form can't send from a static server; it works on Vercel.
- Checks: `node web/public/tools/seo-audit.mjs` (titles, descriptions, H1, JSON-LD) and `node --test web/public/tools/test/i18n.test.mjs`.

### Waitlist, privacy page and domain
- **Waitlist:** while `COMING_SOON = true` in `public/tools/gen-public.mjs`, the home and Download pages show a "Tell me when it's live" email form. It posts to `/api/feedback` (type `waitlist`) and each signup arrives as an email through the same Resend setup. Nothing is stored anywhere else, so keep that mailbox as the list.
- **Privacy page:** `privacy.html` is generated. Part A (the website) is written in `gen-public.mjs`. Part B is the app's own policy, exported to `public/tools/privacy-app.json` from `lib/ui/privacy_policy.dart` by `tool/export_privacy.py` in the app project. Re-run that script after the app policy changes.
- **One address:** pages use `https://www.miloobuddy.in` in canonical tags and the sitemap, and `public/vercel.json` redirects `miloobuddy.in` to it. If you ever switch the main address, change `SITE` in the generator and the redirect together, or the two will loop.

### Support form email (Vercel)
`public/api/feedback.js` emails each report through Resend. In the Vercel project for `web/public`, add these under Settings > Environment Variables:

| Name | Value |
|---|---|
| `RESEND_API_KEY` | Your Resend API key (secret, never in files) |
| `FEEDBACK_TO` | Where reports go (default `miloobuddy@gmail.com`) |
| `FEEDBACK_FROM` | Sender, e.g. `Miloo AI <support@miloobuddy.in>` once the domain is verified in Resend |
| `ALLOWED_ORIGIN` | `https://miloobuddy.in` (optional; this is the default) |

Rotate any key that has been shared or stored in a project file.

## Brand and theme
Edit `public/tools/brand.json` (or use the admin "Theme & Mascot" tab, then download the JSON), then run the generator. It updates the brand guide and the admin preview.

## Firebase (admin only, optional)
The public site doesn't use Firebase. The admin dashboard does: paste the web config into `admin/js/firebase-config.js`, enable Firestore and Email/Password auth, and put the admin email in `firestore.rules` (`REPLACE_WITH_ADMIN_EMAIL`). Do not put passwords in any file.

## App side
The app needs no Firebase packages. It sends events over REST (`lib/services/firestore_sink.dart`) only when built with your project values and only for users who opted in:
```
flutter build apk --release --split-per-abi --dart-define=FB_PROJECT_ID=<project-id> --dart-define=FB_API_KEY=<web-api-key>
```
Without those flags nothing is sent. Events: `task_done`, `session`, `task_rescued`, `career_chosen`.

## Privacy
Users are anonymous IDs. The app sends coarse values only (goal, minutes, hour). Phone-usage data never leaves the device.

## Miloo animation
- Component: `<miloo-mascot emotion="happy" size="medium" animated loop interactive controlled>` (`public/js/miloo-mascot.js`). Events: `press`, `animationcomplete`; properties `onPress`, `onAnimationComplete`.
- Controller: `Miloo.set('sad', {hold: 3000})`, `Miloo.react('task_done')` (`window.Miloo`).
- Motion data: `public/assets/miloo/motions.json` (copy of `assets/miloo/motions.json`). Tests: `node --test web/test/miloo-motion.test.js`.
- Honors `prefers-reduced-motion`; pauses when off screen or the tab is hidden.
