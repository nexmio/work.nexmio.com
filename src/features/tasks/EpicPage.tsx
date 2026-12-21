import { FileText, Link2, Play, Plus, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NoteBox } from "./NoteBox";
import { epicTrail } from "./epicTrail";
import { openFrom } from "./openFrom";
import { PlanOfEpic } from "./PlanOfEpic";
import { EpicTags } from "./TaskTags";
import { InlineEdit, RowActions } from "@/components/RowActions";
import { Trail } from "@/components/Trail";
import { ViewHeader } from "@/components/ViewHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { epicGroups, isOpen, noteName, openThenDone } from "@/lib/taskLogic";
import { useAiBlocked } from "@/lib/useAiBlocked";
import { useTaskStore } from "@/stores/taskStore";
import { useUiStore } from "@/stores/uiStore";
import { useVaultStore } from "@/stores/vaultStore";
import { EpicProgress } from "./EpicProgress";
import { TaskRow } from "./TaskRow";
import { useTimerStore } from "@/stores/timerStore";

/** One epic: the note its tasks are in, how far it has come, and its tasks. */
export function EpicPage() {
  const tasks = useTaskStore((s) => s.tasks);
  const epics = useTaskStore((s) => s.epics);
  const epicOrder = useTaskStore((s) => s.epicOrder);
  const keepOpen = useTaskStore((s) => s.keepOpen);
  const epicPath = useTaskStore((s) => s.epicPath);
  const resolver = useVaultStore((s) => s.resolver);
  const projects = useVaultStore((s) => s.projects);
  const aiOff = useAiBlocked();
  const [draft, setDraft] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const epic = epics.find((e) => e.path === epicPath);
  const group = useMemo(
    () => epicGroups(tasks, epics, epicOrder, keepOpen).find((g) => g.path === epicPath) ?? null,
    [tasks, epics, epicOrder, keepOpen, epicPath],
  );
  const back = {
    label: "Tasks",
    run: () => {
      useUiStore.getState().setCenterView("tasks");
    },
  };

  if (!group) {
    return (
      <section aria-label="Epic" className="flex h-full min-h-0 flex-col bg-background">
        <ViewHeader title="Epic" back={back} />
        <p className="p-6 text-sm text-muted-foreground">
          This epic is no longer there. Its page may have been moved or deleted.
        </p>
      </section>
    );
  }

  const from = group.source === null ? null : resolver.resolve(group.source);
  const firstOpen = group.tasks.find(isOpen);
  const parts = openThenDone(group.tasks);

  return (
    <section
      aria-label="Epic"
      data-note-path={group.path}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <ViewHeader title="Epic" back={back} afterTitle={<EpicTags path={group.path} inline />}>
        <Button
          size="sm"
          variant="outline"
          disabled={firstOpen === undefined}
          onClick={() => {
            if (firstOpen !== undefined) void useTimerStore.getState().start(firstOpen);
          }}
        >
          <Play /> Start timer
        </Button>
        {group.native && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setDeleting(true);
            }}
          >
            Delete
          </Button>
        )}
      </ViewHeader>
      <Trail
        steps={epicTrail({
          epicPath: group.path,
          epicTitle: group.title,
          from,
          projects,
          goProject: (folder) => {
            useVaultStore.getState().select(folder);
            useUiStore.getState().setLeftTab("files");
          },
          goPage: openFrom,
        })}
      />
      <div className="min-h-0 flex-1 overflow-auto px-7 py-5">
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          <PlanOfEpic from={from} />
          <div className="flex flex-col gap-1">
            {renaming ? (
              <InlineEdit
                value={group.title}
                label="Name of the epic"
                className="text-2xl font-semibold"
                onSave={(t) => {
                  setRenaming(false);
                  void useTaskStore.getState().renameEpic(group.path, t);
                }}
                onCancel={() => {
                  setRenaming(false);
                }}
              />
            ) : (
              <div className="group flex items-center gap-2">
                <h2 className="text-2xl font-semibold">{group.title}</h2>
                {group.native && (
                  <RowActions
                    what="the epic"
                    onEdit={() => {
                      setRenaming(true);
                    }}
                    onDelete={() => {
                      setDeleting(true);
                    }}
                  />
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {group.native
                ? "The tasks of this epic are kept in the page "
                : "These tasks are written in the page "}
              <b className="text-foreground">{group.path.replace(/\.md$/i, "")}</b>
            </p>
          </div>

          {group.native && (
            <NoteBox
              key={group.path}
              label="Note"
              value={epic?.description ?? ""}
              placeholder="What is this epic about?"
              hint="Kept as text under the heading of the epic's page."
              onSave={(text) => {
                void useTaskStore.getState().setDescription(group.path, text);
              }}
            />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void useVaultStore.getState().openNote(group.path);
              }}
            >
              <FileText /> {group.native ? "Go to the epic's page" : "Go to the page"}
            </Button>
            {from !== null && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void useVaultStore.getState().openNote(from);
                }}
              >
                <Link2 /> Came from: {noteName(from)}
              </Button>
            )}
            <span className="grow" />
            <EpicProgress group={group} />
            {group.allDone && <span className="text-xs font-semibold text-success">Done</span>}
            {group.keepOpen && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                Ongoing
              </span>
            )}
          </div>

          <section aria-label="Settings" className="rounded-lg border bg-muted/30 p-3">
            <h3 className="section-label pb-1">Settings</h3>
            <label className="flex items-start gap-2.5 text-sm">
              <Checkbox
                className="mt-1"
                checked={group.keepOpen}
                onChange={(e) => {
                  void useTaskStore.getState().setKeepOpen(group.path, e.target.checked);
                }}
              />
              <span>
                <span className="font-medium">Keep open for ongoing tasks</span>
                <span className="block text-xs text-muted-foreground">
                  The epic stays among the open ones when all its tasks are done, so you can add the
                  next one.
                </span>
              </span>
            </label>
          </section>

          <section aria-label="Tasks" className="rounded-lg border bg-card p-2">
            <h3 className="section-label px-2 pb-1 pt-1">Tasks</h3>
            <ul>
              {parts.open.map((t, i, all) => (
                <TaskRow
                  key={`${t.path}:${String(t.line)}`}
                  task={t}
                  showNote={false}
                  canMove={{ up: i > 0, down: i < all.length - 1 }}
                />
              ))}
            </ul>
            {parts.done.length > 0 && (
              <>
                <h3 className="section-label px-2 pb-1 pt-3">Done · {parts.done.length}</h3>
                <ul>
                  {parts.done.map((t) => (
                    <TaskRow key={`${t.path}:${String(t.line)}`} task={t} showNote={false} />
                  ))}
                </ul>
              </>
            )}
            {group.tasks.length === 0 && (
              <p className="px-2 py-2 text-xs text-muted-foreground">
                No tasks yet. Add one below, or let the AI suggest some from the page.
              </p>
            )}
            <form
              className="flex gap-2 p-2"
              onSubmit={(e) => {
                e.preventDefault();
                const text = draft.trim();
                if (text === "") return;
                setDraft("");
                void useTaskStore.getState().add(text, undefined, undefined, group.path);
              }}
            >
              <div className="relative flex-1">
                <Plus
                  className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  aria-label="Add a task to this epic"
                  className="h-9 pl-8"
                  placeholder="Add a task to this epic…"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                  }}
                />
              </div>
            </form>
          </section>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={aiOff !== null}
              title={aiOff ?? "The AI reads the page and suggests the next steps"}
              onClick={() => {
                useUiStore
                  .getState()
                  .setFindTasksOpen(true, undefined, { path: group.path, mode: "steps" });
              }}
            >
              <Sparkles /> Suggest steps from the page
            </Button>
            <span className="text-xs text-muted-foreground">
              The AI reads the page, not only the title. You choose which steps are added.
            </span>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={deleting}
        title="Delete this epic?"
        description="Its page and the tasks in it are removed, but they stay in the version history, so they can be brought back."
        confirmLabel="Delete"
        destructive
        onCancel={() => {
          setDeleting(false);
        }}
        onConfirm={() => {
          setDeleting(false);
          void useVaultStore
            .getState()
            .deletePath(group.path)
            .then(async () => {
              await useTaskStore.getState().load();
              useUiStore.getState().setCenterView("tasks");
            });
        }}
      />
    </section>
  );
}
