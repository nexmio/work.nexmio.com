import { ListChecks } from "lucide-react";
import { useEffect, useState } from "react";
import type { Task } from "@/bindings/Task";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { isOpen, noteName } from "@/lib/taskLogic";
import { useTaskStore } from "@/stores/taskStore";
import { useUiStore } from "@/stores/uiStore";
import { Dot } from "./StatusDot";

function statusWords(t: Task): string {
  if (!isOpen(t)) return "Done";
  return t.status === "doing" ? "Working on" : t.status === "waiting" ? "Waiting" : "To do";
}

/**
 * "3 tasks" in the header of a page, only when tasks belong to it: they link to the page, or are
 * in the epic made for it (a project's plan part with a page and a task). It lists them with their
 * epic and status; the open ones first, the done ones dimmed at the end. A task opens in the quick
 * look over the task list.
 */
export function PageTasksButton({ path }: { path: string | null }) {
  const [found, setFound] = useState<{ path: string; tasks: Task[] } | null>(null);
  // Read again when the tasks change (one is added, moved or ticked), so the number is right.
  const tasksChanged = useTaskStore((s) => s.tasks);
  const epics = useTaskStore((s) => s.epics);
  useEffect(() => {
    if (path === null) return;
    let alive = true;
    void api
      .tasksForPage(path)
      .then((tasks) => {
        if (alive) setFound({ path, tasks });
      })
      .catch(() => {
        if (alive) setFound(null);
      });
    return () => {
      alive = false;
    };
  }, [path, tasksChanged]);
  if (path === null || found?.path !== path || found.tasks.length === 0) return null;
  const tasks = [...found.tasks].sort((a, b) => Number(!isOpen(a)) - Number(!isOpen(b)));
  const n = tasks.length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" aria-label={`Tasks for this page: ${String(n)}`}>
          <ListChecks /> {n === 1 ? "1 task" : `${String(n)} tasks`}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96">
        <DropdownMenuLabel>Tasks linked to this page</DropdownMenuLabel>
        {tasks.map((t) => (
          <DropdownMenuItem
            key={`${t.path}:${String(t.line)}`}
            className={isOpen(t) ? undefined : "text-muted-foreground"}
            onSelect={() => {
              useUiStore.getState().setCenterView("tasks");
              useTaskStore.getState().look({ path: t.path, line: t.line, title: t.title });
            }}
          >
            <Dot
              kind={
                !isOpen(t)
                  ? "done"
                  : t.status === "doing"
                    ? "doing"
                    : t.status === "waiting"
                      ? "waiting"
                      : "todo"
              }
            />
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{t.title}</span>
              <span className="text-xs text-muted-foreground">
                {epics.find((e) => e.path === t.path)?.title ?? noteName(t.path)} · {statusWords(t)}
              </span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
