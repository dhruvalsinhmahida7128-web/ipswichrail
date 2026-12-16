# Contributing and Git workflow

## Branching model (simplified Git Flow)

| Branch | Purpose | Rules |
|---|---|---|
| `main` | Released, deployed code. Render deploys from here. | Protected. Merge only from `develop` at the end of a sprint, via pull request. |
| `develop` | Integration branch for the current sprint. | Protected. Merge only via reviewed pull request with CI passing. |
| `feature/<issue>-<short-name>` | One user story or task, e.g. `feature/12-seat-map` | Branch from `develop`; delete after merge. |
| `fix/<issue>-<short-name>` | Bug fixes, e.g. `fix/31-double-booking` | Same as feature branches. |
| `docs/<name>` | Documentation only | Same as feature branches. |

## Workflow

1. Pick a card from **Sprint Backlog** on the board and move it to **In Progress**. Assign yourself.
2. `git checkout develop && git pull && git checkout -b feature/<issue>-<name>`
3. Commit small, focused changes (see the message format below).
4. Run `npm test` before pushing.
5. Open a pull request into `develop` using the template. Link the issue (`Closes #12`).
6. At least **one other member reviews** the PR. CI must be green before merging.
7. **Squash-merge**, delete the branch and move the card to **Done**.

## Commit messages (Conventional Commits)

```
<type>(<scope>): <summary in present tense>

feat(booking): add seat map with six-seat limit
fix(api): return 409 when a seat is already taken
test(admin): cover schedule validation
docs(readme): add deployment steps
chore(ci): cache npm dependencies
```

Types: `feat`, `fix`, `test`, `docs`, `refactor`, `style`, `chore`.

## Definition of Done

- Acceptance criteria on the issue are met
- Automated tests are added or updated and passing in CI
- Code reviewed and approved by another team member
- Works in the deployed build (or is ready for the next deploy)
- Documentation updated where behaviour changed

## Code style

- Front end: functional React components with hooks; one page per file in `client/src/pages`.
- Back end: one router per resource; validate input at the route; throw `HttpError` for expected failures.
- Never commit `.env` files, secrets or database files (`server/data/` is git-ignored).
