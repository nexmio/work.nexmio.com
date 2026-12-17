import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronRight,
  CirclePause,
  Pencil,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { Task } from "@/bindings/Task";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MoveButtons, moveKey } from "@/components/MoveButtons";
import { InlineEdit, RowActions } from "@/components/RowActions";
import { TaskNoteChip } from "@/features/tasks/TaskNote";
import { cn } from "@/lib/utils";
import { afterTarget, isOpen, noteName, shortDate, waitersOf, waitingText } from "@/lib/taskLogic";
import { formatDuration, taskMinutes } from "@/lib/timeLog";
import { useTaskStore } from "@/stores/taskStore";
import { useUiStore } from "@/stores/uiStore";
import { PlainButton } from "@/components/ui/plain-button";
import { AddStepNote } from "./AddStepNote";
import { StepNote } from "./StepNote";
import { MoveToEpicDialog } from "./MoveToEpicDialog";
import { StatusDot } from "./StatusDot";
import { InlineInput } from "@/components/ui/inline-input";

/** A checkbox for a task or a step. */
function Tick({ done, label, onToggle }: { done: boolean; label: string; onToggle: () => void }) {
  return (
    <PlainButton
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${done ? "Mark as not done" : "Mark as done"}: ${label}`}
      className={cn(
        "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-2 border-muted-foreground bg-card focus-visible:ring-2 focus-visible:ring-ring",
        done && "border-primary bg-primary text-primary-foreground",
      )}
      onClick={onToggle}
    >
      {done && <Check className="size-3" aria-hidden />}
    </PlainButton>
  );
}

/**
 * The status of a task as a small label at the right end of its row: Working on, Waiting or
 * Dropped. A task to do shows nothing.
 */
export function StatusChip({ status }: { status: string | null }) {
  if (status === null || status === "") return null;
  const tone =
    status === "doing"
      ? "bg-accent text-accent-foreground"
      : status === "waiting"
        ? "bg-warning/25 text-foreground"
        : "bg-muted text-muted-foreground";
  return (
    <span
      title={`Status: ${status}`}
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold first-letter:uppercase",
        tone,
        "inline-block",
      )}
    >
      {status === "doing" ? "Working on" : status}
    </span>
  );
}

/** `19 Oct` (the day a task was made). */
function madeLabel(iso: string): string {
  return shortDate(iso).replace(/^\S+ /, "");
}

/**
 * One task in the list: tick it, open it, or focus on it. A task with steps can be unfolded to
 * tick its steps or add one right in the list. It shows its status (when not To do), how many
 * steps are done and the day it was made.
 */
export function TaskRow({
  task,
  showNote = true,
  canMove,
  calm = false,
  narrow = false,
  dot = false,
  onOpen,
}: {
  task: Task;
  /** Show the name of the note under the title. */
  showNote?: boolean;
  /** Whether the task can move up or down in its note; leave out where it cannot be moved. */
  canMove?: { up: boolean; down: boolean };
  /**
   * The quiet row of the one-area screen: bigger text, no status chip, tags or date, "n steps
   * left" instead of the counts, and a click on the title shows the task in the right panel.
   */
  calm?: boolean;
  /**
   * A narrow place (a meeting's Actions): the title wraps instead of being cut, and the facts
   * (steps, made) stand under it instead of beside it.
   */
  narrow?: boolean;
  /** A status dot (To do, Working on, Waiting, Done) in place of the tick box. */
  dot?: boolean;
  /** What pressing the title does, in place of the default (the quick look in Tasks). */
  onOpen?: (task: Task) => void;
}) {
  const { setDone, open, addStep } = useTaskStore.getState();
  const id = `${task.path}:${String(task.line)}`;
  const stepsOpen = useTaskStore((s) => s.openTasks[id] === true);
  const [step, setStep] = useState("");
  const [noting, setNoting] = useState<number | null>(null);
  // What is open for change: the title of the task, or the step at that line.
  const [editing, setEditing] = useState<"title" | number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [moving, setMoving] = useState(false);
  const stepsDone = task.steps.filter((s) => s.done).length;
  // What a waiting task waits for: the person's own words, or the task it waits for.
  const target = useTaskStore((s) => afterTarget(s.tasks, task));
  const waitText = task.waitingFor ?? target?.title ?? null;
  // How many open tasks wait for this one to be done.
  const waiting = useTaskStore((s) => waitersOf(s.tasks, task).length);
  const ready = task.status === "waiting" && target !== null && !isOpen(target);
  const dim = task.done || task.status === "dropped";
  const moveUp = () => useTaskStore.getState().move(task.path, task.line, task.key, true);
  const moveDown = () => useTaskStore.getState().move(task.path, task.line, task.key, false);
  const stepsLeft = task.steps.length - stepsDone;
  const minutes = taskMinutes(task);
  const facts = [
    showNote ? noteName(task.path) : null,
    task.steps.length > 0 ? `${String(stepsDone)} of ${String(task.steps.length)}` : null,
    task.made !== null ? madeLabel(task.made) : null,
  ].filter((x) => x !== null);
  const rowActions = (
    <RowActions
      what={`the task ${task.title}`}
      onEdit={() => {
        setEditing("title");
      }}
      onDelete={() => {
        setDeleting(true);
      }}
    />
  );
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <li className="flex flex-col" data-note-path={task.path}>
          <div
            className={cn(
              "group flex gap-2 rounded-lg px-1 py-1.5 hover:bg-muted",
              narrow ? "items-start" : "items-center",
              calm && "min-h-9",
            )}
            onKeyDown={(e) => {
              if (canMove) moveKey(e, task.title, canMove, moveUp, moveDown);
            }}
          >
            {task.steps.length > 0 ? (
              <PlainButton
                type="button"
                aria-expanded={stepsOpen}
                aria-label={`${stepsOpen ? "Hide" : "Show"} the steps of ${task.title}`}
                className="rounded p-0.5 text-muted-foreground hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  useTaskStore.getState().toggleTaskOpen(id);
                }}
              >
                {stepsOpen ? (
                  <ChevronDown className="size-4" />
                ) : (
                  <ChevronRight className="size-4" />
                )}
              </PlainButton>
            ) : narrow ? null : (
              <span className="w-5 shrink-0" aria-hidden />
            )}
            {dot ? (
              <StatusDot task={task} />
            ) : (
              <Tick
                done={task.done}
                label={task.title}
                onToggle={() => {
                  void setDone(task.path, task.line, task.key, !task.done);
                }}
              />
            )}
            {editing === "title" ? (
              <InlineEdit
                value={task.title}
                label={`Title of ${task.title}`}
                className="text-sm font-semibold"
                onSave={(t) => {
                  setEditing(null);
                  void useTaskStore.getState().rename(task.path, task.line, task.key, t);
                }}
                onCancel={() => {
                  setEditing(null);
                }}
              />
            ) : (
              <>
                <span className={cn("flex min-w-0 flex-col", narrow && "flex-1")}>
                  <PlainButton
                    type="button"
                    className={cn(
                      "min-w-0 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring",
                      narrow ? "whitespace-normal break-words" : "truncate",
                      calm && "py-1 text-base font-normal leading-relaxed",
                      dim && "font-normal text-muted-foreground",
                    )}
                    onClick={() => {
                      if (onOpen) onOpen(task);
                      else if (calm) {
                        useTaskStore
                          .getState()
                          .select({ path: task.path, line: task.line, title: task.title });
                        useUiStore.getState().setRightTab("task");
                      } else open(task);
                    }}
                  >
                    {task.title}
                  </PlainButton>
                  {narrow && (
                    <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      {!calm && facts.length > 0 && <span>{facts.join(" · ")}</span>}
                      {rowActions}
                    </span>
                  )}
                </span>
                {!narrow && rowActions}
                {!narrow && <span className="flex-1" />}
              </>
            )}
            {calm && !task.done && task.status === "waiting" && (
              <>
                <CirclePause className="size-4 shrink-0 text-warning" aria-hidden />
                <span className="min-w-0 max-w-[16rem] truncate text-sm text-muted-foreground">
                  {waitingText(task, waitText)}
                </span>
              </>
            )}
            {calm && !task.done && stepsLeft > 0 && (
              <span className="shrink-0 text-sm text-muted-foreground">
                {stepsLeft} {stepsLeft === 1 ? "step" : "steps"} left
              </span>
            )}
            {minutes > 0 && (
              <span
                className="shrink-0 text-xs text-muted-foreground tabular-nums"
                title="Time registered on this task"
              >
                ⏱ {formatDuration(minutes)}
              </span>
            )}
            {!calm && <TaskNoteChip task={task} />}
            {!calm &&
              !narrow &&
              task.tags.slice(0, 2).map((t) => (
                <span
                  key={t}
                  className="hidden rounded-full bg-accent px-2 text-xs text-accent-foreground sm:inline"
                >
                  #{t}
                </span>
              ))}
            {!calm && !narrow && facts.length > 0 && (
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {facts.join(" · ")}
              </span>
            )}
            {!calm && !task.done && task.status === "waiting" && waitText !== null && (
              <span
                className="hidden min-w-0 max-w-[14rem] truncate text-xs text-muted-foreground md:inline"
                title={`Waiting for ${waitText}`}
              >
                {waitText}
              </span>
            )}
            {!calm && !task.done && waiting > 0 && (
              <span
                className="shrink-0 text-xs font-semibold text-muted-foreground"
                title="Tasks that wait for this one to be done"
              >
                {waiting} waiting for this
              </span>
            )}
            {!calm && !task.done && ready && (
              <span className="shrink-0 text-xs font-semibold text-success">Ready</span>
            )}
            {!calm && !task.done && <StatusChip status={task.status} />}
            {canMove && (
              <MoveButtons
                label={task.title}
                canUp={canMove.up}
                canDown={canMove.down}
                onUp={moveUp}
                onDown={moveDown}
              />
            )}
          </div>
          {stepsOpen && (
            <ul aria-label={`Steps of ${task.title}`} className="mb-1 ml-12 flex flex-col gap-0.5">
              {task.steps.map((s, i) => (
                <li key={`${String(i)}:${s.text}`} className="flex flex-col gap-0.5 py-0.5">
                  <div className="group flex items-center gap-2 text-sm">
                    <Tick
                      done={s.done}
                      label={s.text}
                      onToggle={() => {
                        void setDone(task.path, s.line, s.key, !s.done);
                      }}
                    />
                    {editing === s.line ? (
                      <InlineEdit
                        value={s.text}
                        label={`Text of the step ${s.text}`}
                        onSave={(t) => {
                          setEditing(null);
                          void useTaskStore.getState().rename(task.path, s.line, s.key, t);
                        }}
                        onCancel={() => {
                          setEditing(null);
                        }}
                      />
                    ) : (
                      <>
                        <span className={cn(s.done && "text-muted-foreground")}>{s.text}</span>
                        <RowActions
                          what={`the step ${s.text}`}
                          onEdit={() => {
                            setEditing(s.line);
                          }}
                          onDelete={() => {
                            void useTaskStore.getState().removeStep(task, s);
                          }}
                        />
                        {s.note === "" && noting !== i && (
                          <AddStepNote
                            step={s.text}
                            onClick={() => {
                              setNoting(i);
                            }}
                          />
                        )}
                      </>
                    )}
                  </div>
                  <div className="ml-6 empty:hidden">
                    <StepNote
                      task={task}
                      step={s}
                      editing={noting === i}
                      onEdit={() => {
                        setNoting(i);
                      }}
                      onClose={() => {
                        setNoting(null);
                      }}
                    />
                  </div>
                </li>
              ))}
              <li>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = step.trim();
                    if (text === "") return;
                    setStep("");
                    void addStep(task, text);
                  }}
                >
                  <InlineInput
                    aria-label={`Add a step to ${task.title}`}
                    placeholder="+ Add a step"
                    value={step}
                    onChange={(e) => {
                      setStep(e.target.value);
                    }}
                    className="w-full max-w-sm rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm placeholder:text-muted-foreground hover:border-input focus-visible:border-input focus-visible:outline-none"
                  />
                </form>
              </li>
            </ul>
          )}
          <ConfirmDialog
            open={deleting}
            title={`Delete the task “${task.title}”?`}
            description={
              task.steps.length > 0
                ? `Its ${String(task.steps.length)} steps go too. They stay in the version history of the page, so they can be brought back.`
                : "It stays in the version history of the page, so it can be brought back."
            }
            confirmLabel="Delete"
            destructive
            onCancel={() => {
              setDeleting(false);
            }}
            onConfirm={() => {
              setDeleting(false);
              void useTaskStore.getState().remove(task);
            }}
          />
          <MoveToEpicDialog
            task={task}
            open={moving}
            onClose={() => {
              setMoving(false);
            }}
          />
        </li>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem
          onSelect={() => {
            void useTaskStore.getState().setPinned(task, !task.pinned);
          }}
        >
          {task.pinned ? (
            <PinOff className="size-4" aria-hidden />
          ) : (
            <Pin className="size-4" aria-hidden />
          )}{" "}
          {task.pinned ? "Unpin" : "Pin"}
        </ContextMenuItem>
        <ContextMenuItem
          onSelect={() => {
            setEditing("title");
          }}
        >
          <Pencil className="size-4" aria-hidden /> Rename
        </ContextMenuItem>
        <ContextMenuItem
          onSelect={() => {
            setMoving(true);
          }}
        >
          <ArrowRightLeft className="size-4" aria-hidden /> Move to another epic…
        </ContextMenuItem>
        <ContextMenuItem
          className="text-destructive"
          onSelect={() => {
            setDeleting(true);
          }}
        >
          <Trash2 className="size-4" aria-hidden /> Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
