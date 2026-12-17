import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {},
  toApiError: (e: unknown) => ({ code: "Unknown", message: String(e) }),
}));
vi.mock("@/lib/flush", () => ({ flushPendingWrites: () => Promise.resolve() }));

import { useTaskStore } from "@/stores/taskStore";
import { makeTask } from "@/test/taskFixtures";
import { TaskRow } from "./TaskRow";

describe("moving a task from its menu", () => {
  const task = makeTask({ path: "Tasks/Acme.md", title: "Send the quote" });
  const epic = (path: string, title: string) => ({
    path,
    title,
    source: null,
    description: "",
    tags: [],
  });
  beforeEach(() => {
    useTaskStore.setState({
      tasks: [task],
      epics: [epic("Tasks/Acme.md", "Acme"), epic("Tasks/Home.md", "Home")],
    });
  });

  it("is only in the right-click menu, and moves the task to the chosen epic", async () => {
    const moveToEpic = vi.fn().mockResolvedValue(undefined);
    useTaskStore.setState({ moveToEpic });
    render(
      <ul>
        <TaskRow task={task} />
      </ul>,
    );
    // Nothing on the row itself.
    expect(screen.queryByText(/Move to another epic/)).toBeNull();
    const user = userEvent.setup();
    await user.pointer({ keys: "[MouseRight]", target: screen.getByText("Send the quote") });
    await user.click(await screen.findByRole("menuitem", { name: /Move to another epic/ }));
    await user.click(await screen.findByRole("button", { name: "Move" }));
    expect(moveToEpic).toHaveBeenCalledWith(task, "Tasks/Home.md");
  });
});
