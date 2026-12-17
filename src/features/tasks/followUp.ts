import type { Task } from "@/bindings/Task";
import { isOpen } from "@/lib/taskLogic";

/** A task that has not been touched for this many days is marked in the follow-up list. */
export const STALE_DAYS = 14;

/** Which open tasks the follow-up list shows. */
export type FollowStatus = "open" | "doing" | "waiting" | "todo";

/** How the follow-up list is sorted. */
export type FollowSort = "oldest" | "newest" | "made" | "epic";

/** What the person chose in the follow-up list. `minDays` 0 is any time. */
export interface FollowFilters {
  status: FollowStatus;
  minDays: number;
  sort: FollowSort;
}

export const DEFAULT_FILTERS: FollowFilters = { status: "open", minDays: 0, sort: "oldest" };

/** One row of the follow-up list. */
export interface FollowItem {
  task: Task;
  /** The name of the epic the task is in, or "Loose tasks". */
  epic: string;
  /** The day the task was last touched (`YYYY-MM-DD`), or null when nothing in it has a date. */
  touched: string | null;
  /** Whole days from `touched` to today, or null when there is no date. */
  days: number | null;
}

const DAY = 24 * 60 * 60 * 1000;

function utc(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** Whole days from one `YYYY-MM-DD` to another (never negative). */
export function daysBetween(from: string, to: string): number {
  return Math.max(0, Math.round((utc(to) - utc(from)) / DAY));
}

/**
 * The day a task was last touched: the newest of the day it was made, its log lines (a step's
 * note and a tick are logged too) and the history of its status. Nothing is stored for it, so it
 * is always read from what is in the page and `.vault/meta.json`.
 */
export function lastTouched(task: Task): string | null {
  const days = [
    ...(task.made === null ? [] : [task.made]),
    ...task.log.map((l) => l.date),
    ...task.history.map((h) => h.date),
  ].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  if (days.length === 0) return null;
  return days.reduce((a, b) => (b > a ? b : a));
}

function matches(task: Task, status: FollowStatus): boolean {
  if (status === "open") return true;
  if (status === "doing") return task.status === "doing";
  if (status === "waiting") return task.status === "waiting";
  return task.status !== "doing" && task.status !== "waiting";
}

/**
 * The open tasks for the follow-up list, filtered and sorted. A task with no date at all is
 * counted as the oldest, so it is not hidden by "not touched for 14 days".
 */
export function followUp(
  tasks: readonly Task[],
  epicOf: (task: Task) => string,
  filters: FollowFilters,
  today: string,
): FollowItem[] {
  const items = tasks
    .filter((t) => isOpen(t) && matches(t, filters.status))
    .map((task) => {
      const touched = lastTouched(task);
      return {
        task,
        epic: epicOf(task),
        touched,
        days: touched === null ? null : daysBetween(touched, today),
      };
    })
    .filter((i) => filters.minDays === 0 || i.days === null || i.days >= filters.minDays);
  const key = (i: FollowItem): string => i.touched ?? "";
  const made = (i: FollowItem): string => i.task.made ?? "";
  const byTitle = (a: FollowItem, b: FollowItem): number =>
    a.task.title.localeCompare(b.task.title);
  return items.sort((a, b) => {
    if (filters.sort === "newest") return key(b).localeCompare(key(a)) || byTitle(a, b);
    if (filters.sort === "made") return made(a).localeCompare(made(b)) || byTitle(a, b);
    if (filters.sort === "epic") {
      return a.epic.localeCompare(b.epic) || key(a).localeCompare(key(b)) || byTitle(a, b);
    }
    return key(a).localeCompare(key(b)) || byTitle(a, b);
  });
}

/** Whether a task is marked as left alone too long. */
export function isStale(item: FollowItem): boolean {
  return item.days === null || item.days >= STALE_DAYS;
}

/** The words for when a task was last touched, in the person's terms. */
export function touchedWords(item: FollowItem): string {
  const { days } = item;
  if (days === null) return "No date yet";
  if (days >= STALE_DAYS) return `Not touched for ${String(days)} days`;
  if (days === 0) return "Touched today";
  if (days === 1) return "Touched yesterday";
  return `Touched ${String(days)} days ago`;
}
