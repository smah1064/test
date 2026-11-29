# Store listings for the إبداع apps

Everything the two stores ask for when the app is first put up, ready to paste in. Nothing here has been
uploaded: that needs the Google Play and Apple developer accounts.

| File | What it is |
| --- | --- |
| `listing.json` | The texts, Arabic and English, for Google Play and the App Store, with each store's length limits |
| `screenshots.json` | The six screens shown, their captions, and words the pictures must never show |
| `screenshots/play/<ar\|en>/` | Google Play phone pictures, 1080 × 1920 |
| `screenshots/ios-6.9/<ar\|en>/` | App Store iPhone pictures, 1290 × 2796 (the 6.9" size; Apple scales it down for smaller iPhones) |
| `screenshots/play-feature-graphic-<ar\|en>.png` | Google Play's banner, 1024 × 500 |
| `play-icon-512.png`, `app-store-icon-1024.png` | The icons (see `README.md`) |
| `privacy-forms.md` | Draft answers for Play's Data safety form and Apple's App Privacy form, and the other store questions |

`npm test` checks the texts against the limits and the pictures against the sizes (`test/store.test.mjs`).

## Where each text goes

**Google Play** (Play Console › Main store listing; add Arabic as the default language and English as a translation):
`play.title` → App name, `play.short` → Short description, `description` (the lines joined) → Full description,
`whatsNew` → Release notes.

**App Store** (App Store Connect; primary language Arabic, plus English): `apple.name` → Name,
`apple.subtitle` → Subtitle, `apple.promo` → Promotional Text, `description` → Description, `apple.keywords` →
Keywords, `whatsNew` → What's New, `common.supportUrl` → Support URL, `common.marketingUrl` → Marketing URL,
`common.privacyUrl` → Privacy Policy URL.

Both: category Shopping, free, Egypt.

## Remaking the pictures

The pictures are real shop pages opened the way the app opens them, from an empty private copy of the shop (no
customer data, nothing from the live site). The website on the `mobile-apps` branch is an older copy, so the
script is pointed at a checkout of the branch the live site is deployed from:

```bash
EBDA3_SITE_DIR=/path/to/newest/website node scripts/store-screenshots.mjs
```

`--only ios-6.3` also makes the 1179 × 2556 iPhone size, in case App Store Connect asks for it (Apple's help
pages disagree on which iPhone size is the required one; check the upload page). Remake the pictures when the
shop's look changes. Pictures made on 29 Nov 2026 from website commit b3b8699.

## Rules the listing follows

- No promise of cash on delivery: payment at launch is prepayment only. The script refuses a page that shows
  those words, so the photo-prints page (which still shows them) is not among the screens.
- No licensed characters, no prices, no "best" or "number one" claims (Google Play rejects those in listings).
- Only what the app does today: notifications and Google/Facebook sign-in are not mentioned until they are on.

## Before sending to review

- **The shop must be open, or the reviewers need a way in.** While the shop is in private preview the app shows
  the "coming soon" page, and both stores reject an app they cannot use. Either submit after the shop opens, or
  give the reviewers access in the review notes (the owner decides how).
- Google Play asks for a contact email shown publicly on the listing; Apple asks for a contact name, phone and
  email for the reviewer. The owner supplies these in the consoles (not in this repository).
- The screenshots show prices from the day they were made; remake them if prices change a lot.
