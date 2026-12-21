import { describe, expect, it } from "vitest";
import { changelogHas, kindOf, modeOf, tagProblems } from "./publish-github.mjs";

describe("kindOf", () => {
  it("sends main and version tags, and nothing else", () => {
    expect(kindOf("refs/heads/main")).toBe("main");
    expect(kindOf("refs/tags/v1.2.0")).toBe("tag");
    expect(kindOf("refs/tags/test-1.2.0-abc1234-r28")).toBe("skip");
    expect(kindOf("refs/tags/v1.2")).toBe("skip");
    expect(kindOf("refs/heads/feat/keep-epic-open")).toBe("skip");
  });
});

describe("modeOf", () => {
  it("pushes for real only on a push, with PUBLISH_LIVE true and a token", () => {
    expect(modeOf({ event: "push", live: "true", hasToken: true }).live).toBe(true);
    expect(modeOf({ event: "push", live: "true", hasToken: false }).live).toBe(false);
    expect(modeOf({ event: "push", live: undefined, hasToken: true }).live).toBe(false);
    expect(modeOf({ event: "push", live: "false", hasToken: true }).live).toBe(false);
    expect(modeOf({ event: "workflow_dispatch", live: "true", hasToken: true }).live).toBe(false);
  });
});

describe("changelogHas", () => {
  const text = "## [Unreleased]\n\n## [1.2.0] - 2026-12-21\n\n## [1.1.1] - 2026-12-02\n";
  it("wants a section with a date", () => {
    expect(changelogHas(text, "1.2.0")).toBe(true);
    expect(changelogHas(text, "1.2")).toBe(false);
    expect(changelogHas(text, "1.3.0")).toBe(false);
    expect(changelogHas("## [1.2.0]\n", "1.2.0")).toBe(false);
  });
});

describe("tagProblems", () => {
  const ok = {
    tag: "v1.2.0",
    packageVersion: "1.2.0",
    changelog: "## [1.2.0] - 2026-12-21\n",
    onForgejoMain: true,
    onGithubMain: true,
    onGithub: false,
  };
  it("lets a good tag go", () => {
    expect(tagProblems(ok)).toEqual([]);
  });
  it("says what is wrong, one thing each", () => {
    expect(tagProblems({ ...ok, packageVersion: "1.1.1" })).toHaveLength(1);
    expect(tagProblems({ ...ok, changelog: "## [Unreleased]\n" })).toHaveLength(1);
    expect(tagProblems({ ...ok, onForgejoMain: false })).toHaveLength(1);
    expect(tagProblems({ ...ok, onGithubMain: false })).toHaveLength(1);
    expect(tagProblems({ ...ok, onGithub: true })).toHaveLength(1);
  });
});
