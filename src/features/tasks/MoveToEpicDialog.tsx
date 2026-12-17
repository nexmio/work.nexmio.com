import { useState } from "react";
import type { Task } from "@/bindings/Task";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useTaskStore } from "@/stores/taskStore";

interface Props {
  task: Task;
  open: boolean;
  onClose: () => void;
}

/**
 * Moves a task, with its steps, notes and log, into another epic. Opened from the task's menu
 * (Move to another epic…), so it is not on the screen all the time. The epic the task is in is not
 * a choice.
 */
export function MoveToEpicDialog({ task, open, onClose }: Props) {
  const epics = useTaskStore((s) => s.epics);
  const [to, setTo] = useState("");
  const current = epics.find((e) => e.path === task.path);
  const others = epics.filter((e) => e.path !== task.path);
  const chosen = others.some((e) => e.path === to) ? to : (others[0]?.path ?? "");
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">Move to another epic</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {current === undefined ? "" : `“${task.title}” is in ${current.title}. `}
            Its steps, notes and log go with it.
          </DialogDescription>
        </DialogHeader>
        {others.length === 0 ? (
          <p className="text-sm text-muted-foreground">There is no other epic to move it to.</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="move-to-epic">Move it to</Label>
            <Select
              id="move-to-epic"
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
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {others.length > 0 && (
            <Button
              autoFocus
              onClick={() => {
                onClose();
                void useTaskStore.getState().moveToEpic(task, chosen);
              }}
            >
              Move
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
