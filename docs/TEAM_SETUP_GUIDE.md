# Team setup guide: GitHub, commits and going live

This guide gets the prototype into your team's GitHub repository with a clean history that shows all three members contributing through branches and pull requests. Markers look at this under *System Design: Git workflows* and *Team Performance: Contribution*.

Time needed: about 1.5–2 hours in total, spread across the three members.

## Roles used in this guide

| Member | Role | Owns in the repo |
|---|---|---|
| **Member 1: Dhruval (S331855)** | Project Manager / Scrum Master (also QA lead) | Repo setup, README, CONTRIBUTING, CI, templates, client tests, Render deployment |
| **Member 2: Aayan (S340700)** | Technical Lead / Back-end developer | `server/` (database, API routes, auth, API tests), `docs/API.md` |
| **Member 3: Gurwinder (S341364)** | Front-end developer / UI-UX designer | `client/` (React pages, components, styling) |



## Step 1: Dhruval (Member 1) creates the repository (15 min)

1. On GitHub: **New repository** → name `ipswichrail` → Private or Public (ask the module leader which) → no README.
2. **Settings → Collaborators**: add Members 2 and 3, and the lecturers if required.
3. On your own computer, unzip the project somewhere *outside* the repo folder (for example `~/ipswichrail-source`). You will copy files from here in stages.
4. Clone the empty repository and add the first commit:

```bash
git clone https://github.com/<org-or-user>/ipswichrail.git
cd ipswichrail
cp ~/ipswichrail-source/.gitignore ~/ipswichrail-source/.nvmrc ~/ipswichrail-source/package.json .
cp ~/ipswichrail-source/README.md ~/ipswichrail-source/CONTRIBUTING.md .
git add . && git commit -m "chore: initialise repository with README and contribution guide"
git push -u origin main
git checkout -b develop && git push -u origin develop
```

5. **Settings → Branches**: add protection rules for `main` and `develop` (require a pull request and 1 approval).
6. Add the GitHub templates and CI on a branch:

```bash
git checkout -b chore/ci-and-templates
cp -r ~/ipswichrail-source/.github .
git add . && git commit -m "chore(ci): add GitHub Actions workflow and PR/issue templates"
git push -u origin chore/ci-and-templates
```

Open a pull request into `develop`. Member 2 reviews and approves, then merge.

7. **Projects → New project → Board**. Create columns *Product Backlog, Sprint Backlog, In Progress, In Review, Done* and add the user stories from the project documents as issues using the *User story* template. Take a screenshot for the slides. (Or use Trello if you prefer; just be consistent with the documents.)

## Step 2: Aayan (Member 2) builds the API (Sprint 1)

Clone the repo, then for each branch below: create it from `develop`, copy the files listed, commit, push, open a PR, have Member 1 or 3 review, and merge.

```bash
git clone https://github.com/<org-or-user>/ipswichrail.git && cd ipswichrail
git checkout develop
```

| Branch | Files to copy from the source | Commit message |
|---|---|---|
| `feature/1-db-schema` | `server/package.json`, `server/package-lock.json`, `server/src/db.js`, `server/src/validate.js` | `feat(api): add SQLite schema and validation helpers` |
| `feature/2-seed-data` | `server/src/seed.js` | `feat(api): seed stations, fleet and rolling timetable` |
| `feature/3-auth` | `server/src/middleware/`, `server/src/routes/auth.js` | `feat(auth): add register, login and JWT middleware` |
| `feature/4-search-api` | `server/src/routes/trains.js` | `feat(api): add station list, train search and departures` |
| `feature/5-booking-api` | `server/src/routes/bookings.js` | `feat(booking): create, amend and cancel bookings` |
| `feature/6-admin-api` | `server/src/routes/admin.js`, `server/src/app.js`, `server/src/index.js` | `feat(admin): add admin routes and wire up the Express app` |
| `test/7-api-tests` | `server/tests/`, `docs/API.md` | `test(api): add 26 integration tests and API reference` |

From `feature/6` onwards, check the API starts before you push:

```bash
cd server && npm install && npm start     # then open http://localhost:4000/api/health
```

After `test/7`, run `npm test` in `server/` before every push.

## Step 3: Gurwinder (Member 3) builds the React app (Sprint 2)

Start after Step 2 is merged.

| Branch | Files to copy | Commit message |
|---|---|---|
| `feature/8-react-setup` | `client/package.json`, `client/package-lock.json`, `client/vite.config.js`, `client/index.html`, `client/public/`, `client/src/main.jsx`, `client/src/api.js`, `client/src/format.js`, `client/src/index.css` | `feat(ui): scaffold Vite React app and design system` |
| `feature/9-auth-ui` | `client/src/AuthContext.jsx`, `client/src/pages/AuthPages.jsx`, `client/src/pages/Account.jsx` | `feat(ui): add login, register and account pages` |
| `feature/10-search-ui` | `client/src/components/SearchForm.jsx`, `client/src/pages/Home.jsx`, `client/src/pages/Results.jsx`, `client/src/pages/Departures.jsx` | `feat(ui): add search, results and departure board` |
| `feature/11-seat-booking-ui` | `client/src/components/SeatMap.jsx`, `client/src/pages/Service.jsx`, `client/src/pages/Confirmation.jsx` | `feat(booking): add seat map and booking confirmation` |
| `feature/12-manage-bookings-ui` | `client/src/pages/MyBookings.jsx` | `feat(booking): add My bookings with change and cancel` |
| `feature/13-admin-ui` | `client/src/pages/Admin.jsx`, `client/src/App.jsx` | `feat(admin): add admin panel and app routing` |

Check each step with `cd client && npm install && npm run lint && cd ..`. From `feature/13` onwards, also run `npm run build` in `client/`.

The CI workflow skips any part of the project that has not been added yet (no tests yet, no `App.jsx` yet), so every pull request should show a green tick.

`App.jsx` imports every page, so the build only passes once all pages are present. Commit `App.jsx` last, as shown above.

## Step 4: Dhruval (Member 1) adds UI tests, releases and deploys (Sprint 3)

| Branch | Files | Commit message |
|---|---|---|
| `test/14-ui-tests` | `client/src/test/` | `test(ui): add seat map, search form and formatting tests` |
| `chore/15-deployment` | `render.yaml`, `docs/` (remaining files) | `chore(deploy): add Render blueprint and team guide` |

Then release:

1. Open a PR from `develop` into `main` titled **Release v1.0 – Sprint 3**, and have it approved.
2. **Releases → Draft a new release**: tag `v1.0.0`, short release notes.
3. On render.com: **New → Blueprint** → pick the repo → **Apply**. Wait about 5 minutes.
4. Open the URL, log in with the demo accounts and make a test booking.
5. Put the live URL in the README (small PR: `docs(readme): add live demo URL`).

## Step 5: Evidence to screenshot for the slides and documents

- [ ] Commit graph (**Insights → Network**) showing branches merging into `develop` and `main`
- [ ] **Insights → Contributors** showing all three members
- [ ] A merged pull request with a review comment
- [ ] The CI run passing (**Actions** tab)
- [ ] The project board mid-sprint and at the end
- [ ] The live site URL in the browser
- [ ] Terminal output of `npm test` with all tests passing

## Before the presentation

- Open the live site 2 minutes before you start. The free Render tier sleeps when idle.
- Have the local version running as a backup (`npm run build && npm start`).
- Have the recorded demo video ready as a second backup.
