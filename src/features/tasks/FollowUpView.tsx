import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Task } from "@/bindings/Task";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PlainButton } from "@/components/ui/plain-button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { isOpen } from "@/lib/taskLogic";
import { useTaskStore } from "@/stores/taskStore";
import {
  followUp,
  isStale,
  touchedWords,
  type FollowFilters,
  type FollowItem,
  type FollowSort,
  type FollowStatus,
} from "./followUp";
import { Dot, StatusDot } from "./StatusDot";

const STATUSES: readonly { id: FollowStatus; label: string }[] = [
  { id: "open", label: "All open" },
  { id: "doing", label: "Working on" },
  { id: "waiting", label: "Waiting" },
  { id: "todo", label: "To do" },
];

const MIN_DAYS: readonly { days: number; label: string }[] = [
  { days: 0, label: "Any time" },
  { days: 7, label: "7 days or more" },
  { days: 14, label: "14 days or more" },
  { days: 30, label: "30 days or more" },
];

const SORTS: readonly { id: FollowSort; label: string }[] = [
  { id: "oldest", label: "Last touched, oldest first" },
  { id: "newest", label: "Last touched, newest first" },
  { id: "made", label: "Made, oldest first" },
  { id: "epic", label: "Epic" },
];

/** The two views of the task list: every epic in rows, and the follow-up list. */
export function ViewSwitch({
  follow,
  onChange,
}: {
  follow: boolean;
  onChange: (follow: boolean) => void;
}) {
  return (
    <div role="group" aria-label="View" className="flex gap-1">
      <Button
        size="sm"
        variant={follow ? "outline" : "default"}
        aria-pressed={!follow}
        onClick={() => {
          onChange(false);
        }}
      >
        All epics
      </Button>
      <Button
        size="sm"
        variant={follow ? "default" : "outline"}
        aria-pressed={follow}
        onClick={() => {
          onChange(true);
        }}
      >
        Follow up
      </Button>
    </div>
  );
}

function Detail({ task }: { task: Task }) {
  return (
    <div className="flex flex-col gap-1.5 pb-3 pl-14 pr-4 text-sm">
      {task.status === "waiting" && (
        <p className="text-muted-foreground">
          Waiting{task.waitingFor === null || task.waitingFor === "" ? "" : `: ${task.waitingFor}`}
        </p>
      )}
      {task.note !== "" && <p className="whitespace-pre-line text-muted-foreground">{task.note}</p>}
      {task.steps.length === 0 && task.note === "" && task.status !== "waiting" && (
        <p className="text-muted-foreground">This task has no steps or notes yet.</p>
      )}
      {task.steps.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Steps">
          {task.steps.map((s) => (
            <li key={s.key} className="flex flex-col">
              <span className="flex items-center gap-2">
                <Dot kind={s.done ? "done" : "todo"} />
                <span className={cn(s.done && "text-muted-foreground")}>
                  <span className="sr-only">{s.done ? "Done: " : "Not done: "}</span>
                  {s.text}
                </span>
              </span>
              {s.note !== "" && <span className="pl-6 italic text-muted-foreground">{s.note}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="pt-1">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            useTaskStore.getState().look({ path: task.path, line: task.line, title: task.title });
          }}
        >
          Open task
        </Button>
      </div>
    </div>
  );
}

function Row({ item }: { item: FollowItem }) {
  const [open, setOpen] = useState(false);
  const { task } = item;
  const stale = isStale(item);
  return (
    <li className={cn("border-b last:border-b-0", open && "bg-muted/40")}>
      <div className="flex items-center gap-3 px-3 py-2">
        <PlainButton
          type="button"
          aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} steps and notes of ${task.title}`}
          className="flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
          onClick={() => {
            setOpen(!open);
          }}
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </PlainButton>
        <StatusDot task={task} />
        <PlainButton
          type="button"
          className="min-w-0 flex-1 truncate text-left text-base font-medium"
          onClick={() => {
            useTaskStore.getState().look({ path: task.path, line: task.line, title: task.title });
          }}
        >
          {task.title}
        </PlainButton>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-sm text-muted-foreground">
          {item.epic}
        </span>
        <span className="w-44 shrink-0 text-right text-sm">
          <span className={cn(stale ? "font-semibold text-destructive" : "text-muted-foreground")}>
            {touchedWords(item)}
          </span>
          {task.made !== null && (
            <span className="block text-xs text-muted-foreground">Made {task.made}</span>
          )}
        </span>
      </div>
      {open && <Detail task={task} />}
    </li>
  );
}

/**
 * The follow-up list: the open tasks with the ones left alone longest first, so what has lain
 * still can be seen and followed up. Every row says which epic the task is in and can be unfolded
 * to show its steps and notes. The choices are kept by the task view (`filters`).
 */
export function FollowUpView({
  tasks,
  epicOf,
  today,
  filters,
  onFilters,
}: {
  tasks: readonly Task[];
  epicOf: (task: Task) => string;
  today: string;
  filters: FollowFilters;
  onFilters: (next: FollowFilters) => void;
}) {
  const items = followUp(tasks, epicOf, filters, today);
  const count = (status: FollowStatus): number =>
    followUp(tasks.filter(isOpen), epicOf, { ...filters, status, minDays: 0 }, today).length;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Open tasks, the ones left alone longest first. A task counts as touched when its status, a
        step, a note or its log changes.
      </p>
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <span className="section-label">Show</span>
          <div role="group" aria-label="Status" className="flex gap-1">
            {STATUSES.map((s) => (
              <Button
                key={s.id}
                size="sm"
                variant={filters.status === s.id ? "default" : "outline"}
                aria-pressed={filters.status === s.id}
                onClick={() => {
                  onFilters({ ...filters, status: s.id });
                }}
              >
                {`${s.label} · ${String(count(s.id))}`}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="follow-stale" className="section-label">
            Not touched for
          </Label>
          <Select
            id="follow-stale"
            className="w-44"
            value={filters.minDays}
            onChange={(e) => {
              onFilters({ ...filters, minDays: Number(e.target.value) });
            }}
          >
            {MIN_DAYS.map((m) => (
              <option key={m.days} value={m.days}>
                {m.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="follow-sort" className="section-label">
            Sort by
          </Label>
          <Select
            id="follow-sort"
            className="w-64"
            value={filters.sort}
            onChange={(e) => {
              onFilters({ ...filters, sort: e.target.value as FollowSort });
            }}
          >
            {SORTS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="rounded-xl border bg-card p-4 text-base">
          {filters.minDays > 0 || filters.status !== "open"
            ? "No open task matches these choices."
            : "There are no open tasks."}
        </p>
      ) : (
        <ul aria-label="Open tasks" className="overflow-hidden rounded-xl border bg-card">
          {items.map((i) => (
            <Row key={`${i.task.path}:${String(i.task.line)}`} item={i} />
          ))}
        </ul>
      )}
    </div>
  );
}
