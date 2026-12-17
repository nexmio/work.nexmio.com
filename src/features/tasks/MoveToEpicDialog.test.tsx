import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "@/test/taskFixtures";
import { useTaskStore } from "@/stores/taskStore";
import { MoveToEpicDialog } from "./MoveToEpicDialog";

const epic = (path: string, title: string) => ({
  path,
  title,
  source: null,
  description: "",
  tags: [],
});
const epics = [epic("Tasks/Acme.md", "Acme"), epic("Tasks/Home.md", "Home")];

describe("MoveToEpicDialog", () => {
  beforeEach(() => {
    useTaskStore.setState({ epics });
  });

  it("moves a task into another epic and closes", async () => {
    const moveToEpic = vi.fn().mockResolvedValue(undefined);
    useTaskStore.setState({ moveToEpic });
    const onClose = vi.fn();
    const task = makeTask({ path: "Tasks/Acme.md", title: "Send the quote" });
    render(<MoveToEpicDialog task={task} open onClose={onClose} />);
    expect(screen.getByText(/is in Acme/)).toBeInTheDocument();
    // Its own epic is not a choice.
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Home"]);
    await userEvent.setup().click(screen.getByRole("button", { name: "Move" }));
    expect(moveToEpic).toHaveBeenCalledWith(task, "Tasks/Home.md");
    expect(onClose).toHaveBeenCalled();
  });

  it("offers every epic to a loose task", () => {
    const task = makeTask({ path: "Loose tasks.md" });
    render(<MoveToEpicDialog task={task} open onClose={vi.fn()} />);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Acme", "Home"]);
  });

  it("says so when there is no other epic", () => {
    useTaskStore.setState({ epics: epics.slice(0, 1) });
    const task = makeTask({ path: "Tasks/Acme.md" });
    render(<MoveToEpicDialog task={task} open onClose={vi.fn()} />);
    expect(screen.getByText(/no other epic/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Move" })).toBeNull();
  });

  it("does nothing when it is cancelled", async () => {
    const moveToEpic = vi.fn();
    useTaskStore.setState({ moveToEpic });
    const onClose = vi.fn();
    render(<MoveToEpicDialog task={makeTask({ path: "Tasks/Acme.md" })} open onClose={onClose} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
    expect(moveToEpic).not.toHaveBeenCalled();
  });
});
