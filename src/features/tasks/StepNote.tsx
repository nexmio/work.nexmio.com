import { useRef, useState } from "react";
import type { Task } from "@/bindings/Task";
import type { TaskStep } from "@/bindings/TaskStep";
import { Input } from "@/components/ui/input";
import { PlainButton } from "@/components/ui/plain-button";
import { useTaskStore } from "@/stores/taskStore";

interface Props {
  task: Task;
  step: TaskStep;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
}

/** The box a step's note is written in: Enter or leaving it saves, Esc cancels. */
function Box({ task, step, onClose }: Omit<Props, "editing" | "onEdit">) {
  const [text, setText] = useState(step.note);
  // Set once the box is finished with, so leaving it afterwards does nothing.
  const closed = useRef(false);
  const close = (save: boolean): void => {
    if (closed.current) return;
    closed.current = true;
    if (save && text.trim() !== step.note) {
      void useTaskStore.getState().setStepNote(task, step, text.trim());
    }
    onClose();
  };
  return (
    <div className="flex flex-col gap-1" data-own-escape>
      <Input
        autoFocus
        aria-label={`Note on the step ${step.text}`}
        placeholder="A short note on this step"
        className="h-7 text-xs"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
        }}
        onBlur={() => {
          close(true);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            close(true);
          } else if (e.key === "Escape") {
            e.preventDefault();
            close(false);
          }
        }}
      />
      <span className="text-[11px] text-muted-foreground">
        Enter saves · Esc cancels · empty removes the note
      </span>
    </div>
  );
}

/** The small note under a step: shown faded; a click changes it. Nothing when there is none. */
export function StepNote({ task, step, editing, onEdit, onClose }: Props) {
  if (editing) return <Box task={task} step={step} onClose={onClose} />;
  if (step.note === "") return null;
  return (
    <PlainButton
      type="button"
      aria-label={`Change the note on the step ${step.text}: ${step.note}`}
      title="Change the note"
      className="w-full rounded-md bg-muted px-2.5 py-1 text-left text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere] focus-visible:ring-2 focus-visible:ring-ring"
      onClick={onEdit}
    >
      {step.note}
    </PlainButton>
  );
}
