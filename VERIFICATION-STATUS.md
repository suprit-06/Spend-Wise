# Verification report

NOT READY TO DEPLOY: Real Chrome tests intermittently showed only one account after two distinct registrations completed. Repeating the test produced failures (4 of 5 in one run). The cause is not yet established. Do not treat a single passing run as verification of atomic account writes.

ESLint passes. Six unit tests pass. Browser checks have passed individually for duplicate emails, account recovery export, login/protected routes, transaction creation/search/deletion, budget creation, goal contribution, analytics navigation, backup download, account deletion, and pagination. The complete browser suite remains failing intermittently due to the cross-tab issue. Dashboard and analytics totals, type filtering, mobile layout, and recovery for all stored record types remain incompletely tested.

Production build passed. Same-machine Chrome benchmark, cache disabled, five navigations per dataset, navigation start to transaction heading and two animation frames, median milliseconds / total DOM elements:

| Transactions | Baseline ms / elements | Updated ms / elements |
|---:|---:|---:|
| 0 | 147 / 79 | 149 / 79 |
| 100 | 172 / 1,886 | 181 / 990 |
| 1,000 | 471 / 18,086 | 175 / 990 |
| 5,000 | 2,429 / 90,086 | 171 / 990 |
| 10,000 | 3,519 / 180,086 | 165 / 990 |

Baseline is commit 3134610. These results measure navigation plus rendering on this machine, not the original audit's exact timing metric. See scripts/benchmark.mjs for the procedure.
