import { describe, expect, it } from "vitest";
import { makeTask } from "@/test/taskFixtures";
import {
  DEFAULT_FILTERS,
  daysBetween,
  followUp,
  isStale,
  lastTouched,
  touchedWords,
  type FollowItem,
} from "./followUp";

const TODAY = "2026-12-17";
const epicOf = (t: { path: string }): string => t.path;

describe("lastTouched", () => {
  it("is the newest of made, log and history", () => {
    const t = makeTask({
      made: "2026-10-01",
      log: [{ line: 7, date: "2026-11-20", text: "Step “A”: done", key: "k" }],
      history: [{ date: "2026-12-01", text: "Working on" }],
    });
    expect(lastTouched(t)).toBe("2026-12-01");
  });

  it("is the made day when nothing else is dated, and null when nothing is", () => {
    expect(lastTouched(makeTask({ made: "2026-10-01" }))).toBe("2026-10-01");
    expect(lastTouched(makeTask())).toBeNull();
  });
});

describe("daysBetween", () => {
  it("counts whole days over a month end and never goes below zero", () => {
    expect(daysBetween("2026-11-30", "2026-12-02")).toBe(2);
    expect(daysBetween("2026-12-20", "2026-12-17")).toBe(0);
  });
});

describe("followUp", () => {
  const old = makeTask({
    path: "A.md",
    line: 1,
    title: "Old",
    made: "2026-10-01",
    status: "doing",
  });
  const mid = makeTask({
    path: "B.md",
    line: 2,
    title: "Mid",
    made: "2026-12-01",
    status: "waiting",
  });
  const fresh = makeTask({ path: "C.md", line: 3, title: "Fresh", made: "2026-12-16" });
  const done = makeTask({ path: "D.md", line: 4, title: "Done", made: "2026-01-01", done: true });
  const dropped = makeTask({ path: "E.md", line: 5, title: "Dropped", status: "dropped" });
  const all = [fresh, done, mid, old, dropped];

  it("lists the open tasks with the ones left alone longest first", () => {
    const titles = followUp(all, epicOf, DEFAULT_FILTERS, TODAY).map((i) => i.task.title);
    expect(titles).toEqual(["Old", "Mid", "Fresh"]);
  });

  it("puts a task with no date first, so it is not hidden", () => {
    const undated = makeTask({ path: "F.md", line: 6, title: "Undated" });
    const items = followUp([...all, undated], epicOf, DEFAULT_FILTERS, TODAY);
    expect(items[0]?.task.title).toBe("Undated");
    const stale = followUp([...all, undated], epicOf, { ...DEFAULT_FILTERS, minDays: 30 }, TODAY);
    expect(stale.map((i) => i.task.title)).toEqual(["Undated", "Old"]);
  });

  it("filters on status", () => {
    const f = (status: "doing" | "waiting" | "todo") =>
      followUp(all, epicOf, { ...DEFAULT_FILTERS, status }, TODAY).map((i) => i.task.title);
    expect(f("doing")).toEqual(["Old"]);
    expect(f("waiting")).toEqual(["Mid"]);
    expect(f("todo")).toEqual(["Fresh"]);
  });

  it("filters on days not touched", () => {
    const titles = followUp(all, epicOf, { ...DEFAULT_FILTERS, minDays: 14 }, TODAY).map(
      (i) => i.task.title,
    );
    expect(titles).toEqual(["Old", "Mid"]);
  });

  it("sorts newest first, by made day and by epic", () => {
    const s = (sort: "newest" | "made" | "epic") =>
      followUp(all, epicOf, { ...DEFAULT_FILTERS, sort }, TODAY).map((i) => i.task.title);
    expect(s("newest")).toEqual(["Fresh", "Mid", "Old"]);
    expect(s("made")).toEqual(["Old", "Mid", "Fresh"]);
    expect(s("epic")).toEqual(["Old", "Mid", "Fresh"]);
  });
});

describe("the words", () => {
  const item = (days: number | null): FollowItem => ({
    task: makeTask(),
    epic: "E",
    touched: null,
    days,
  });
  it("says today, yesterday, days ago, and marks 14 days or more", () => {
    expect(touchedWords(item(0))).toBe("Touched today");
    expect(touchedWords(item(1))).toBe("Touched yesterday");
    expect(touchedWords(item(6))).toBe("Touched 6 days ago");
    expect(touchedWords(item(14))).toBe("Not touched for 14 days");
    expect(touchedWords(item(null))).toBe("No date yet");
    expect(isStale(item(13))).toBe(false);
    expect(isStale(item(14))).toBe(true);
    expect(isStale(item(null))).toBe(true);
  });
});
