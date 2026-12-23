# Releasing Nexmio Work

Two editions, two workflows, nothing moved by hand, and nothing that waits for you.

| Edition                 | How it starts                                                        | Microsoft Store                | GitHub release             | Website                                |
| ----------------------- | -------------------------------------------------------------------- | ------------------------------ | -------------------------- | -------------------------------------- |
| **Nexmio Work Preview** | you push a tag (`pnpm release:tag`)                                  | "Nexmio Work Preview", private | published as a pre-release | the Preview card                       |
| **Nexmio Work**         | you run **Release Stable** (`pnpm release:stable`) for a Preview tag | "Nexmio Work", public          | becomes the latest release | the main download and the Store button |

Make as many Preview releases as you like. They are how you test on a Windows computer that can only get apps from the Store. When one is good enough, make that tag Stable. Until then only Preview exists.

**Pictures of the guide.** If a screen shown in the in-app help changed, run `pnpm help:shots`, look at the pictures and commit them.

## Version numbers

Versions are `X.Y.Z` (Semantic Versioning). Raise one number by one and set the numbers after it to 0; after 1.9.0 comes 1.10.0. The biggest change in a release decides, however many changes it has.

| Raise         | When                                                                                  | Example       |
| ------------- | ------------------------------------------------------------------------------------- | ------------- |
| **X** (major) | A big step: much looks or works differently, or old files or settings must be changed | 1.4.2 → 2.0.0 |
| **Y** (minor) | Something new you can do                                                              | 1.0.3 → 1.1.0 |
| **Z** (patch) | Bug fixes and small adjustments of what is there, nothing new to learn                | 1.1.0 → 1.1.1 |

A number is used once, by Preview or by a fix for Stable: `pnpm release:tag` stops when the tag exists, so take the next free one.

## A Preview release

1. **Finish the changelog.** Rename `[Unreleased]` to `## [X.Y.Z] - <date>` in `CHANGELOG.md`. The top-level bullets under Added and Changed are the "What's new" in the app, on GitHub and in the Store. Write them for a person, not a developer.
2. **Change the version:** `pnpm release:bump X.Y.Z` (it changes `package.json`, `Cargo.toml`, `Cargo.lock`, `CLAUDE.md` and `docs/MSIX.md`, and stops if the changelog has no section). Commit it on a branch and merge it to `main`.
3. **Tag and push:** `pnpm release:tag`. It stops on uncommitted changes, when you are not on `main`, or when the tag exists.
4. **The Store changes.** Before the tag, compare `docs/STORE-LISTING.md`, `docs/store/`, `PRIVACY.md` and the MSIX manifest with the last tag, and check that they still say what the app does. Add every field that changed to [STORE-CHANGES.md](STORE-CHANGES.md). After the release, tell the owner which fields in Partner Center to update ("What's new" and the package are always uploaded), or that only those two are needed. Remove an item when the owner says it is entered. The same holds when a Preview is made Stable.

GitHub builds Preview at once: Windows installer, Linux packages and the Store package "Nexmio Work Preview". The Store package is sent to Partner Center by the run, with the texts and the pictures, and sent for certification (Preview is hidden, so only its direct link gets it). It is also kept as a download of the run (**Actions → the run → Artifacts → `nexmio-work-preview-msix`**), and the Store texts (description, search terms and "What's new") are in the artifact `release-texts`. The release is published as a pre-release. The run ends; nothing waits.

## Making a Preview Stable

When a version has been in use and is good enough: `pnpm release:stable v0.26.0` (or **GitHub → Actions → Release Stable → Run workflow**, and type the tag). It builds the same tag as "Nexmio Work", sends the Store package, the texts and the pictures to Partner Center and sends the submission for certification (the package is also kept as a download, `nexmio-work-stable-msix`), and makes the release the latest one, which the website's main download follows. Starting it is the decision, so nothing asks again: the website shows the new version and the Store gets it at once. If you want a second question, add yourself as required reviewer to the environment `stable`.

The workflow stops before building anything if the tag is not `vX.Y.Z` or is not the version in `package.json`.

## Fixing a bug in Stable while Preview moves on

Stable and Preview are two lines. `main` is Preview: new features, changes and fixes, with the version numbers above. A fix for Stable is made on its own branch from the Stable tag, so it contains **only the fix** and none of what is newer on `main`, and has a patch number. If `main` has already used the number, take the next free one.

1. **Start the fix:** `pnpm release:hotfix 0.25.1`. It makes the branch `hotfix/0.25.1` from the newest Stable tag. (If the fix is already a commit on `main`, add its id: `pnpm release:hotfix 0.25.1 <commit>` brings it along.)
2. **Fix the bug** on that branch. Add `## [0.25.1] - <date>` to `CHANGELOG.md` with one bullet, run `pnpm release:bump 0.25.1`, commit.
3. **Tag and push:** `pnpm release:tag`. Because the tag is not on `main`, Preview is **not** built (Preview is further ahead, and the Store does not take an older version).
4. **Make it Stable:** `pnpm release:stable v0.25.1`. It builds "Nexmio Work 0.25.1", keeps the Store package as a download of the run and makes it the latest release.
5. **Bring the fix to Preview:** make the same fix on `main` (cherry-pick the fix commit: `git cherry-pick -x <commit>`), so the next Preview has it too. Do not merge the hotfix branch into `main`: its version and changelog would clash.

A bug found in **Preview** while you work on a feature is fixed on `main` like any change, and goes out with the next Preview. Only a bug that Stable users have needs the steps above.

## Test builds on the local Forgejo

Before anything goes to GitHub, the work can be checked and built on the local Forgejo: every push runs the checks (`.forgejo/workflows/test-build.yml`), and **Actions → Run workflow** makes a Linux Preview package (deb, rpm and AppImage) to download from the run and try. The build also makes a pre-release on the Forgejo with the version (shown in the app as `v1.1.1+<commit>`), what is new since the last release, and the packages; its tag is `test-<version>-<commit>-r<run>`, never `v…`, so it can never start a release on GitHub. Windows and the Store package cannot be built there; GitHub makes them when the branch or the tag is pushed to `origin`.

**The version of a test build.** The version in the app (`v1.2.0+<commit>`) is changed with `pnpm release:bump` when there is something new to test, not for every feature: several changes made over time go into the same version, and the part after `+` tells the builds apart. The work on a version is listed under its own heading in `CHANGELOG.md`, and `.forgejo/what-to-try.md` says what to try; both are put in the text of the Forgejo release.

**Only three are kept.** Each build makes a pre-release `test-<version>-<commit>-r<run>` with the packages; the script deletes older ones (and their tags) so only the newest three are on disk. The tags start with `test-`, never `v`, so GitHub never builds from them.

### Forgejo sends to GitHub

The job `publish` in `.forgejo/workflows/test-build.yml` sends `main`, and a version tag `vX.Y.Z`, from the local Forgejo to GitHub after the checks are green. Nothing else goes: not other branches, not the `test-` tags.

- **A push to `main` on Forgejo** sends `main` to GitHub, as a plain fast-forward (it never forces, and stops if GitHub has commits Forgejo lacks). GitHub's CI runs on it, also on Windows. No release is built from a branch.
- **A tag `vX.Y.Z` pushed to Forgejo** is sent only if it is the version in `package.json`, `CHANGELOG.md` has a finished section with a date for it, its commit is on `main` and already on GitHub, and GitHub has no such tag. GitHub then builds Preview from the tag. A pushed tag is never moved, so tag only after CI on GitHub is green.
- **Switches.** The secret `GH_PUSH_TOKEN` (a fine-grained token for this repo with Contents: Read and write only) and the variable `PUBLISH_LIVE` (`true`) must both be set in Forgejo (repository → Settings → Actions). Without them, or when the run is started by hand (Run workflow), the job only says what it would send. Run workflow has the choice `build: no` to skip the packages.
- **A failure on GitHub.** Fix it on a branch, test it on Forgejo, merge it to `main` on Forgejo: the push goes to GitHub again and CI runs again. A release build that failed because of the workflow is run again from GitHub (Actions → Release → Run workflow, with the tag); a wrong version needs a new patch version and a new tag.

## What the workflows do

- `release.yml` (a tag): `prepare` checks the tag and whether it is on `main` (a tag on a hotfix branch builds nothing: it waits for Release Stable), makes the texts (`scripts/release/notes.mjs`: the GitHub text, the Store's "What's new" and the Store listing from `docs/STORE-LISTING.md`) and a draft release; `preview` builds (`.github/workflows/build.yml`, edition `preview`) and adds the files; `publish-preview` publishes the pre-release.
- `release-stable.yml` (by hand): the same for edition `stable`, on a tag that already has a Preview release, then `publish-stable`. It makes the GitHub release itself when a fix for Stable has none.
- `build.yml`: builds the installers for Windows and Linux (Preview is its own app, "Nexmio Work Preview", so both can be installed), the Store package, and keeps it as a download of the run. The **Preview** and **Stable** runs send the package to Partner Center with the texts and pictures (`scripts/store/Submit-Store.ps1`) and send it for certification when the Store secrets exist (`docs/MSIX.md`, step 4). A failure in the Store steps never stops the installers; it shows as a failed step.

## What follows by itself

- **The website** (`site/downloads.js`) asks GitHub for the releases when it is opened: the main download is the newest release that is not a pre-release, the Preview card the newest release with Preview files. Nothing on the site changes for a release. The Store button for Nexmio Work appears when `site/config.js` has its address. Preview is not public in the Store, so the site has no button for it.
- **The app** shows its edition (`NEXMIO_EDITION`, set by the workflow) next to the version. Help → Report a bug… sends the version and the edition.
- **Descriptions, search terms and "What's new" for the Store** are made from `docs/STORE-LISTING.md` and `CHANGELOG.md` at every release and sent to Partner Center by the build (`scripts/store/Submit-Store.ps1`). What the build does not send (the age rating, price, markets, category and visibility) stays in Partner Center until you change it; [STORE-CHANGES.md](STORE-CHANGES.md) says what is waiting.

## One-time set-up

1. **GitHub → Settings → Environments:** `preview` and `stable` (no reviewer needed).
2. **Microsoft Store:** see `docs/MSIX.md`, "Connect the Store". The Store steps skip themselves, with a notice, until the secrets are there, so the first releases work without them.
3. **GitHub → Settings → Pages:** source **GitHub Actions**. The custom domain is `work.nexmio.com`: a CNAME record `work` pointing to `nexmio.github.io` at the DNS host, and the domain typed under Settings → Pages (then tick Enforce HTTPS). `site/CNAME` documents it; the site is also reachable at `https://nexmio.github.io/work.nexmio.com/` until the domain works. When the domain moves to another DNS host, make the same record there.

## When something goes wrong

- A wrong tag: fix it and make a **new** version. A pushed tag is never moved or deleted.
- A Store certification failure: the Store says why in Partner Center. Fix it and release a new version.
- A Preview that turned out bad: simply make the next Preview. Nothing public has changed.
