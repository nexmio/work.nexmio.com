import { StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";

/** "Add note" on a step that has none: shown while the mouse or the keyboard is on the step. */
export function AddStepNote({ step, onClick }: { step: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      aria-label={`Add a note to the step ${step}`}
      className="hidden h-6 shrink-0 px-1.5 text-xs text-muted-foreground group-focus-within:inline-flex group-hover:inline-flex"
      onClick={onClick}
    >
      <StickyNote className="size-3.5" aria-hidden /> Add note
    </Button>
  );
}
