import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "@/test/taskFixtures";
import { useTaskStore } from "@/stores/taskStore";
import { StepNote } from "./StepNote";

const step = { line: 1, text: "Get quotes", done: false, key: "k", note: "Waiting for B" };
const task = makeTask({ steps: [step] });

describe("StepNote", () => {
  const save = vi.fn(() => Promise.resolve());
  const close = vi.fn();
  const edit = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    useTaskStore.setState({ setStepNote: save });
  });

  const show = (editing: boolean, note = step.note) =>
    render(
      <StepNote
        task={task}
        step={{ ...step, note }}
        editing={editing}
        onEdit={edit}
        onClose={close}
      />,
    );

  it("shows the note, and a click changes it", async () => {
    show(false);
    await userEvent.setup().click(screen.getByRole("button", { name: /Change the note/ }));
    expect(edit).toHaveBeenCalled();
  });

  it("shows nothing for a step without a note", () => {
    expect(show(false, "").container).toBeEmptyDOMElement();
  });

  it("saves once on Enter", async () => {
    show(true);
    const user = userEvent.setup();
    const box = screen.getByRole("textbox", { name: "Note on the step Get quotes" });
    await user.clear(box);
    await user.type(box, "B answered{Enter}");
    await user.tab();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(task, expect.anything(), "B answered");
    expect(close).toHaveBeenCalled();
  });

  it("changes nothing on Esc", async () => {
    show(true);
    await userEvent
      .setup()
      .type(screen.getByRole("textbox", { name: "Note on the step Get quotes" }), " x{Escape}");
    expect(save).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
  });
});
