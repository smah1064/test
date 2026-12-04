# Local sign-in for the golden test data (seed 1)

**Local test values only. Never used on the live site.**

Sign in at `http://localhost:<port>/admin` on a server started on a copy of the data (see README.md).
Every team member has the same local password: `golden-test-2026`.

| Role | Name | Sign-in name | Password | Role in the site |
|---|---|---|---|---|
| Management («الإدارة») | منى | `mona` | `golden-test-2026` | owner |
| Finance | سارة | `sara` | `golden-test-2026` | finance |
| Operations | أحمد | `ahmed` | `golden-test-2026` | operations |
| Catalogue | كريم | `karim` | `golden-test-2026` | catalogue |
| Storekeeper | حسن | `hassan` | `golden-test-2026` | warehouse |
| Marketing | ندى | `nada` | `golden-test-2026` | marketing |

Other members:

| Who | Sign-in name | What it is |
|---|---|---|
| عزت | `ezzat` | One of the two protected Management accounts (`src/owners.js`). Same password. Shown locked in «الفريق والصلاحيات»: no buttons, the server refuses any change. |
| شريف | `sherif` | The second protected Management account. Same password, same lock. |
| طارق | `tarek` | Operations, **turned off**. Cannot sign in (he did the early order steps, so his name is in the history). |
| يارا | `yara` | Operations, **no password yet**: a set-up link is waiting, never opened. Cannot sign in. |

**Emergency sign-in:** the server is started with `ADMIN_PASSWORD=pw`. On the sign-in screen use only the password `pw`
(no name): it signs in as Management.

Customer accounts (for the customer site, if needed): every one uses the local password `local-test-2026`. Names, phones
and e-mails are made up (see the tables in README.md for the names).
