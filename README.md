# MealMile — landing page

The public marketing site for MealMile. It's a static site with no build step and no npm packages: plain HTML, CSS and JavaScript.

```
index.html            landing page markup and copy
privacy.html          Privacy Policy (DPDP Act 2023 structure; includes the account-deletion section)
terms.html            Terms of Service
about.html            redirect to index.html (the app links to /about.html)
assets/css/style.css  landing page: design tokens, layout, animations
assets/css/legal.css  privacy and terms pages
assets/js/main.js     motion: loader, hero route, scroll story, kinetic type
assets/img/           logo mark, app icon, dish and restaurant photos
```

Open `mealmile-website.code-workspace` in VS Code to work on the site as its own workspace.

## Run it locally

```bash
cd mealmile_landing
python3 -m http.server 8080
# open http://localhost:8080
```

Use a local server, not `file://`. The logo is drawn with a CSS mask, and browsers block masks loaded from `file://`.

## Before going live

**1. Fill in the highlighted blanks.** In `privacy.html` and `terms.html`, everything you need to supply is wrapped in `<span class="fill">…</span>` and shows yellow on the page. Search for `class="fill"`:

| Blank | Used in |
|---|---|
| Legal entity name | privacy, terms |
| Registered address | privacy, terms |
| Grievance Officer name and email | privacy, terms (required under the Consumer Protection (E-Commerce) Rules, 2020 and the DPDP Act, 2023) |
| Support email for account deletion | privacy |
| City whose courts handle disputes | terms |

**2. Have a lawyer review both pages.** They are written from what the app and backend actually do (data collected, providers, refunds go to the wallet, soft-delete on account deletion), but they are a draft, not legal advice.

**3. Confirm these business decisions,** which the pages state:
- Remaining wallet balance is forfeited when an account is deleted.
- Refunds go to the MealMile Wallet (this is what the backend does today). Consider also offering refunds to the original payment method.
- Users must be 18 or older.

**4. Landing page placeholders:**

| What | Where |
|---|---|
| App Store link | `index.html`, the store button marked `data-todo="app-store-url"` |
| Contact / partner email | `index.html`, every `mailto:hello@mealmile.in` |
| Social preview image | `og:image` in `index.html`. It uses the app icon; a 1200×630 image would look better. |

**5. Put these URLs in the store consoles** once the site is live on your domain:
- Privacy policy (Play Console and App Store Connect): `https://<domain>/privacy.html`
- Account deletion URL (Play Console, Data safety): `https://<domain>/privacy.html#delete-account`

If the site will live at `mealmile.in`, the current app's links to `/privacy.html`, `/terms.html` and `/about.html` start working with no app update.

**6. Change two things in the app** before the next store submission, so it matches the policy:
- Remove `ACCESS_BACKGROUND_LOCATION`. The app has no background tracking service, and Play requires a separate review and justification for background location.
- Remove the `AD_ID` / `ADVERTISING_ID` permissions. The app shows no ads, and declaring them changes your Data safety answers.

## Brand

| Token | Value | Source |
|---|---|---|
| Green | `#1BA04D` | App icon background |
| Olive | `#7C8C2D` | App theme `primaryColor` |
| Saffron accent | `#FF7043` | App theme dark `accentColor` |
| Display font | Poppins | Font used throughout the app |
| Body font | Inter | |

`assets/img/mark-white.png` is the app icon's pin mark with the green background removed. CSS uses it as a mask (`.mark`), so it can be shown in any colour.

## Deploy

Any static host works. The two simplest options:

**AWS (matches the infra plan): S3 + CloudFront**
1. Create a private S3 bucket and upload the folder contents (`aws s3 sync . s3://<bucket> --exclude ".git/*" --exclude "README.md"`).
2. Create a CloudFront distribution with the bucket as origin (Origin Access Control) and default root object `index.html`.
3. Request an ACM certificate in **us-east-1** for the domain (and `www.`), and attach it to the distribution.
4. In Route 53 (or your DNS provider), point the domain to the distribution with an A/AAAA alias, or a CNAME for `www`.

**Fastest: Vercel or Netlify.** Import the repo with no build command and `.` as the output directory, then add the domain in the dashboard.

## Accessibility and performance

- Respects `prefers-reduced-motion`: animations are switched off and the final states are shown.
- Animations are driven only by `transform` and `opacity`, with a single requestAnimationFrame loop for scroll.
- There are no third-party scripts. The only external request is Google Fonts.
