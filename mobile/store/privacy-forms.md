# Draft answers for the stores' privacy and content forms

Drafts for the owner to confirm: the forms are filled in by the account holder, who is answerable for them.
They follow the shop's privacy policy (https://ebda3.me/privacy, November 2026) and the iPhone app's privacy
manifest (`ios/App/App/PrivacyInfo.xcprivacy`). If the policy changes, change these too.

## Google Play › Data safety

| Question | Answer |
| --- | --- |
| Does the app collect or share any of the required user data types? | Yes |
| Is all of the user data encrypted in transit? | Yes (HTTPS only) |
| Account creation | Username/password; also possible to order without an account |
| Can users request that their data is deleted? | Yes. Delete-account link: https://ebda3.me/privacy (in the app: Account › Password › Delete my account; or the form at https://ebda3.me/rights) |

Data types. For each: **Collected: yes. Shared: no. Processed ephemerally: no. Purpose: App functionality**
(and Account management for the account details).

| Play category | Type | Required or optional | Why |
| --- | --- | --- | --- |
| Personal info | Name | Required (to order) | Delivery, the account |
| Personal info | Email address | Optional | Order emails, the account |
| Personal info | Phone number | Required (to order) | Delivery, contact about the order |
| Personal info | Address | Required (to order) | Delivery |
| Personal info | User IDs | Optional | The account (and Google/Facebook sign-in once it is on) |
| Financial info | Purchase history | Required (to order) | The customer's orders |
| Photos and videos | Photos | Optional | Photos the customer puts in a design |
| Files and docs | Files and docs | Optional | Files the customer uploads to print (e.g. a PDF) |
| App activity | Other user-generated content | Optional | The designs and their texts |

Not collected: location, contacts, messages, audio, health, calendar, web browsing, app activity/analytics,
crash logs, diagnostics, device or other IDs. No advertising, no analytics, no tracking.

"Shared: no" is right under Google's definition: the printing house, the courier, the email provider (Brevo)
and the AI provider (Google Gemini, only when the customer uses an AI tool) work on the shop's behalf as
service providers, which Google does not count as sharing. The privacy policy names all four.

**Change these answers when:**
- Notifications are turned on → add *Device or other IDs* (the notification token), collected, App functionality.
- Prepayment starts → check with the payment provider whether *Financial info › User payment info* applies
  (usually not, when the card is typed on the provider's own page).

## App Store Connect › App Privacy

"Do you or your third-party partners collect data from this app?" **Yes.**

Each of these: **Used for App Functionality · Linked to the user's identity · Not used for tracking.**

- Contact Info › Name
- Contact Info › Email Address
- Contact Info › Phone Number
- Contact Info › Physical Address
- User Content › Photos or Videos
- Purchases › Purchase History

These six match the app's privacy manifest. Two more fit Apple's definitions and should be added to the form,
and to the manifest with the next iPhone change, so that both say the same:

- User Content › Other User Content (the designs and their texts)
- Identifiers › User ID (the account)

Tracking: **No.** No data is used to track, and the app contains no advertising or analytics code.

## The other store questions

| Question | Answer |
| --- | --- |
| Google Play › Ads | No ads |
| Google Play › App access | All of the shop works without signing in; see "Before sending to review" in `LISTING.md` while the shop is private |
| Google Play › Target audience | 18 and over (the app is a shop for adults; kids' books are bought by parents). Not designed for children |
| Google Play › Content rating questionnaire | Category: Shopping / utility. No violence, sexual content, gambling, drugs or bad language. Users can't talk to each other. The app doesn't share location. Purchases of physical goods |
| Google Play › News, health, finance, government apps | None of these |
| App Store › Age rating | 4+ (all "None"). Unrestricted web access: No (the app shows only the shop; other sites open in the phone's browser) |
| App Store › Sign-in required for review | No |
| App Store › Uses encryption (export compliance) | Only standard HTTPS: exempt |
| App Store › Content rights | The app shows the shop's own and licensed content |
| App Store › In-app purchases | None: the app sells physical goods, which are paid for through the shop's checkout, as Apple's rules allow |

## What the owner still decides

1. The public contact email for the Google Play listing, and the reviewer contact for Apple.
2. How the stores' reviewers get into the shop if the app is sent before the shop opens.
3. Whether to confirm these answers as they are.
