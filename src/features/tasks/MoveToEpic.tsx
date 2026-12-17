import { useState } from "react";
import type { Task } from "@/bindings/Task";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useTaskStore } from "@/stores/taskStore";

/**
 * Choose an epic and move the task, with its steps and log, into it. A loose task (one that is
 * not in an epic) can go into any epic; a task in an epic can go into any other one. Nothing is
 * shown when there is no epic to move to.
 */
export function MoveToEpic({ task }: { task: Task }) {
  const epics = useTaskStore((s) => s.epics);
  const [to, setTo] = useState("");
  const current = epics.find((e) => e.path === task.path);
  const others = epics.filter((e) => e.path !== task.path);
  if (others.length === 0) return null;
  const chosen = others.some((e) => e.path === to) ? to : (others[0]?.path ?? "");
  const id = `move-epic-${String(task.line)}`;
  return (
    <section aria-label="Move to another epic" className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {current === undefined
          ? "This task is loose. Move it into an epic"
          : "Move to another epic"}
      </Label>
      {current !== undefined && (
        <p className="text-sm text-muted-foreground">
          Now in <span className="font-semibold text-foreground">{current.title}</span>
        </p>
      )}
      <div className="flex gap-2">
        <Select
          id={id}
          className="min-w-0 flex-1"
          value={chosen}
          onChange={(e) => {
            setTo(e.target.value);
          }}
        >
          {others.map((e) => (
            <option key={e.path} value={e.path}>
              {e.title}
            </option>
          ))}
        </Select>
        <Button
          variant="outline"
          onClick={() => {
            void useTaskStore.getState().moveToEpic(task, chosen);
          }}
        >
          Move
        </Button>
      </div>
      {current !== undefined && (
        <p className="text-xs text-muted-foreground">Steps, notes and log go with the task.</p>
      )}
    </section>
  );
}
