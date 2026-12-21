// Sends main, and a version tag, from the local Forgejo to GitHub. Run by the job "publish" in
// .forgejo/workflows/test-build.yml after the checks are green (docs/RELEASING.md).
//
// It never forces. It pushes for real only on a push event, when the variable PUBLISH_LIVE is
// "true" and the token GH_PUSH_TOKEN exists; in every other case it only says what it would send.
// The token is passed to git through the environment and is never printed.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** What a ref is to be sent as: `main`, a version tag, or nothing (any other branch or tag). */
export function kindOf(ref) {
  if (ref === "refs/heads/main") return "main";
  if (/^refs\/tags\/v\d+\.\d+\.\d+$/.test(ref)) return "tag";
  return "skip";
}

/** Whether to push for real, and why not when not. */
export function modeOf({ event, live, hasToken }) {
  if (event !== "push")
    return {
      live: false,
      why: "this run was started by hand, so it only shows what it would send",
    };
  if (live !== "true") return { live: false, why: "PUBLISH_LIVE is not true" };
  if (!hasToken) return { live: false, why: "there is no GH_PUSH_TOKEN" };
  return { live: true, why: "" };
}

/** Whether the changelog has a finished section (with a date) for the version. */
export function changelogHas(text, version) {
  const v = version.replace(/\./g, "\\.");
  return new RegExp(`^## \\[${v}\\] - \\d{4}-\\d{2}-\\d{2}`, "m").test(text);
}

/** What stops a tag from being sent; an empty list means it can go. */
export function tagProblems({
  tag,
  packageVersion,
  changelog,
  onForgejoMain,
  onGithubMain,
  onGithub,
}) {
  const problems = [];
  const version = tag.slice(1);
  if (version !== packageVersion)
    problems.push(`the tag is ${tag} but package.json says ${packageVersion}`);
  if (!changelogHas(changelog, version))
    problems.push(`CHANGELOG.md has no finished section "## [${version}] - <date>"`);
  if (!onForgejoMain) problems.push("the tagged commit is not on main");
  if (!onGithubMain)
    problems.push("GitHub does not have the tagged commit yet: main must be sent first");
  if (onGithub) problems.push(`${tag} exists on GitHub already (a pushed tag is never moved)`);
  return problems;
}

function git(args, env) {
  return execFileSync("git", args, { encoding: "utf8", env: { ...process.env, ...env } }).trim();
}

function isAncestor(older, newer) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", older, newer], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function run() {
  const { REF, SHA, EVENT, PUBLISH_LIVE, GH_PUSH_TOKEN, GH_REPO } = process.env;
  if (!REF || !SHA || !EVENT || !GH_REPO) throw new Error("REF, SHA, EVENT and GH_REPO are needed");
  // A hand-started run (to try the job) behaves as if main was pushed, but never pushes.
  const kind = EVENT === "workflow_dispatch" ? "main" : kindOf(REF);
  if (kind === "skip") {
    console.log(`${REF} is not sent to GitHub (only main and version tags are).`);
    return;
  }
  const mode = modeOf({ event: EVENT, live: PUBLISH_LIVE, hasToken: Boolean(GH_PUSH_TOKEN) });
  console.log(mode.live ? "Mode: LIVE" : `Mode: dry run (${mode.why})`);

  const url = `https://github.com/${GH_REPO}.git`;
  const auth = GH_PUSH_TOKEN
    ? {
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "http.extraHeader",
        GIT_CONFIG_VALUE_0: `Authorization: Basic ${Buffer.from(`x-access-token:${GH_PUSH_TOKEN}`).toString("base64")}`,
      }
    : {};
  const remote = (...a) => git(a, auth);

  const line = remote("ls-remote", url, "refs/heads/main");
  const githubMain = line.split(/\s+/)[0] ?? "";
  if (githubMain === "") throw new Error("GitHub has no main branch to compare with");
  remote("fetch", "--quiet", url, "main");
  const fastForward = githubMain === SHA || isAncestor(githubMain, SHA);

  if (kind === "main") {
    if (githubMain === SHA) {
      console.log(`GitHub main is already ${SHA.slice(0, 7)}. Nothing to send.`);
      return;
    }
    if (!fastForward) {
      throw new Error(
        `GitHub main (${githubMain.slice(0, 7)}) has commits that this one lacks. Nothing is sent, and nothing is forced.`,
      );
    }
    const count = git(["rev-list", "--count", `${githubMain}..${SHA}`]);
    console.log(
      `main: ${githubMain.slice(0, 7)}..${SHA.slice(0, 7)} (${count} commits, a plain fast-forward)`,
    );
    if (mode.live) {
      remote("push", url, `${SHA}:refs/heads/main`);
      console.log("Sent main to GitHub.");
    } else console.log("Dry run: nothing was sent.");
    return;
  }

  const tag = REF.replace("refs/tags/", "");
  const commit = git(["rev-parse", `${REF}^{commit}`]);
  const packageVersion = JSON.parse(git(["show", `${commit}:package.json`])).version;
  const changelog = git(["show", `${commit}:CHANGELOG.md`]);
  const onGithub = remote("ls-remote", url, `refs/tags/${tag}`) !== "";
  const problems = tagProblems({
    tag,
    packageVersion,
    changelog,
    onForgejoMain: isAncestor(commit, "origin/main"),
    onGithubMain: githubMain === commit || isAncestor(commit, githubMain),
    onGithub,
  });
  if (problems.length > 0) throw new Error(`${tag} is not sent: ${problems.join("; ")}.`);
  console.log(
    `${tag} is on commit ${commit.slice(0, 7)}, which GitHub has. GitHub builds Preview from the tag.`,
  );
  if (mode.live) {
    remote("push", url, `refs/tags/${tag}:refs/tags/${tag}`);
    console.log(`Sent ${tag} to GitHub.`);
  } else console.log("Dry run: nothing was sent.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    run();
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  }
}
