// Makes a pre-release on the local Forgejo for a test build and attaches the packages, so the
// version that was built can be seen and downloaded in one place. Run by
// .forgejo/workflows/test-build.yml after the build.
//
// The tag is `test-<version>-<commit>-r<run>`, never `v…`: GitHub builds a release only for a tag
// that starts with `v`, so a tag made here can never start one there.
//
//   node scripts/forgejo/make-release.mjs <file>...
//
// Environment: FORGEJO_API (for example http://localhost:3000/api/v1), TOKEN, REPO (owner/name),
// SHA, BRANCH, RUN, and optionally KEEP (how many test releases to keep, default 3: the older ones
// are deleted with their tag, so the machine is not filled with builds nobody will use).
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

const { FORGEJO_API, TOKEN, REPO, SHA, BRANCH, RUN } = process.env;
for (const [name, value] of Object.entries({ FORGEJO_API, TOKEN, REPO, SHA, BRANCH, RUN })) {
  if (!value) throw new Error(`${name} is not set`);
}
const files = process.argv.slice(2);
if (files.length === 0) throw new Error("No files to attach");

const version = JSON.parse(readFileSync("package.json", "utf8")).version;
const short = SHA.slice(0, 7);
const tag = `test-${version}-${short}-r${RUN}`;

/** The changelog text of a section ("## [<heading>]"), or "" when there is none. */
function section(heading) {
  const text = readFileSync("CHANGELOG.md", "utf8");
  const marker = `## [${heading}]`;
  const start = text.indexOf(marker);
  if (start < 0) return "";
  const rest = text.slice(start + marker.length).replace(/^[^\n]*\n/, "");
  const next = rest.search(/^## \[/m);
  return (next < 0 ? rest : rest.slice(0, next)).trim();
}

/** What changed in this version, plus anything still under Unreleased. */
function whatChanged() {
  return [section(version), section("Unreleased")].filter((t) => t !== "").join("\n\n");
}

/** The short list of what to try, kept in `.forgejo/what-to-try.md` while a version is being tested. */
function whatToTry() {
  const file = ".forgejo/what-to-try.md";
  return existsSync(file) ? readFileSync(file, "utf8").trim() : "";
}

const body = [
  `A test build of Nexmio Work Preview from the branch \`${BRANCH}\`, commit \`${short}\` (run ${RUN}).`,
  "",
  `The app shows this as **v${version}+${short}**. It is made on the local Forgejo only, and nothing has been sent to GitHub.`,
  "",
  whatChanged() === "" ? "" : `## What is new in ${version}\n\n${whatChanged()}`,
  "",
  whatToTry() === "" ? "" : `## What to try\n\n${whatToTry()}`,
].join("\n");

const headers = { Authorization: `token ${TOKEN}` };

const made = await fetch(`${FORGEJO_API}/repos/${REPO}/releases`, {
  method: "POST",
  headers: { ...headers, "Content-Type": "application/json" },
  body: JSON.stringify({
    tag_name: tag,
    target_commitish: SHA,
    name: `Nexmio Work Preview ${version}+${short} (${BRANCH})`,
    body,
    prerelease: true,
  }),
});
if (!made.ok) throw new Error(`The release was refused: ${made.status} ${await made.text()}`);
const release = await made.json();

for (const file of files) {
  const form = new FormData();
  form.append("attachment", new Blob([readFileSync(file)]), basename(file));
  const sent = await fetch(
    `${FORGEJO_API}/repos/${REPO}/releases/${String(release.id)}/assets?name=${encodeURIComponent(basename(file))}`,
    { method: "POST", headers, body: form },
  );
  if (!sent.ok)
    throw new Error(`${basename(file)} was refused: ${sent.status} ${await sent.text()}`);
  console.log(`Attached ${basename(file)}`);
}
console.log(`Release ${tag}: ${release.html_url}`);

// Keep only the newest test releases. Only tags that start with `test-` are touched, so a real
// release (`v…`) is never deleted.
const keep = Number(process.env.KEEP ?? "3");
const listed = await fetch(`${FORGEJO_API}/repos/${REPO}/releases?per_page=100`, { headers });
if (!listed.ok) throw new Error(`The releases could not be listed: ${listed.status}`);
const tests = (await listed.json())
  .filter((r) => r.tag_name.startsWith("test-"))
  .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
for (const old of tests.slice(keep)) {
  for (const path of [`releases/${String(old.id)}`, `tags/${encodeURIComponent(old.tag_name)}`]) {
    const gone = await fetch(`${FORGEJO_API}/repos/${REPO}/${path}`, { method: "DELETE", headers });
    if (!gone.ok) throw new Error(`${path} was not deleted: ${gone.status}`);
  }
  console.log(`Deleted the old test release ${old.tag_name}`);
}
