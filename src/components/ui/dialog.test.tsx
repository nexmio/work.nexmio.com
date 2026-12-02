import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "./dialog";

describe("DialogContent", () => {
  it("keeps its mouse presses from a parent that holds on to the editor's focus", () => {
    const parent = vi.fn((e: React.SyntheticEvent) => {
      e.preventDefault();
    });
    render(
      <div onMouseDown={parent}>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Tags</DialogTitle>
            <input aria-label="Add a tag" />
          </DialogContent>
        </Dialog>
      </div>,
    );
    // fireEvent returns false when the press was cancelled, which would keep the box unfocused.
    expect(fireEvent.mouseDown(screen.getByLabelText("Add a tag"))).toBe(true);
    expect(parent).not.toHaveBeenCalled();
  });

  it("stays open when the AI bar of a text box is pressed, but not for other things outside", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <button data-field-ai style={{ pointerEvents: "auto" }}>
          Fix
        </button>
        <button style={{ pointerEvents: "auto" }}>Elsewhere</button>
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent>
            <DialogTitle>New task</DialogTitle>
          </DialogContent>
        </Dialog>
      </>,
    );
    // The dialog starts listening for presses outside it a moment after it opens.
    await new Promise((r) => setTimeout(r, 20));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(screen.getByText("Fix"));
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.setup({ pointerEventsCheck: 0 }).click(screen.getByText("Elsewhere"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
