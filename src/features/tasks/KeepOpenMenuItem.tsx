import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useTaskStore } from "@/stores/taskStore";

/**
 * The menu item that keeps an epic open for ongoing tasks: it stays among the open epics when all
 * its tasks are done. It says **On** when it is on.
 */
export function KeepOpenMenuItem({ path }: { path: string }) {
  const on = useTaskStore((s) => s.keepOpen.includes(path));
  return (
    <DropdownMenuItem
      title="The epic stays among the open ones when all its tasks are done, so you can add the next one"
      onSelect={() => {
        void useTaskStore.getState().setKeepOpen(path, !on);
      }}
    >
      Keep open for ongoing tasks
      {on && <span className="ml-auto text-xs text-muted-foreground">On</span>}
    </DropdownMenuItem>
  );
}
