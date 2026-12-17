import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "@/test/taskFixtures";
import { useTaskStore } from "@/stores/taskStore";
import { useUiStore } from "@/stores/uiStore";

const apiMock = vi.hoisted(() => ({ tasksForPage: vi.fn() }));
vi.mock("@/lib/api", () => ({
  api: apiMock,
  toApiError: (e: unknown) => ({ code: "Unknown", message: String(e) }),
}));

import { PageTasksButton } from "./PageTasksButton";

const open = makeTask({
  path: "Tasks/Net.md",
  line: 3,
  title: "Test the VPN client",
  status: "doing",
});
const done = makeTask({ path: "Tasks/Net.md", line: 4, title: "Book the pilot", done: true });
const waiting = makeTask({
  path: "Tasks/Home.md",
  line: 2,
  title: "Reply about the quote",
  status: "waiting",
});

describe("PageTasksButton", () => {
  beforeEach(() => {
    apiMock.tasksForPage.mockReset();
    useTaskStore.setState({
      tasks: [],
      epics: [
        { path: "Tasks/Net.md", title: "Network upgrade", source: null, description: "", tags: [] },
      ],
      looking: null,
    });
    useUiStore.setState({ centerView: "notes" });
  });

  it("shows nothing when no task belongs to the page", async () => {
    apiMock.tasksForPage.mockResolvedValue([]);
    render(<PageTasksButton path="IT/VPN guide.md" />);
    await vi.waitFor(() => {
      expect(apiMock.tasksForPage).toHaveBeenCalledWith("IT/VPN guide.md");
    });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the number of tasks, lists them with epic and status, done ones last", async () => {
    apiMock.tasksForPage.mockResolvedValue([done, open, waiting]);
    render(<PageTasksButton path="IT/VPN guide.md" />);
    await userEvent.click(await screen.findByRole("button", { name: "Tasks for this page: 3" }));
    expect(screen.getByText("3 tasks")).toBeTruthy();
    const items = screen.getAllByRole("menuitem");
    expect(items.map((i) => i.textContent)).toEqual([
      "Test the VPN clientNetwork upgrade · Working on",
      "Reply about the quoteHome · Waiting",
      "Book the pilotNetwork upgrade · Done",
    ]);
  });

  it("opens a task in the quick look over the task list", async () => {
    apiMock.tasksForPage.mockResolvedValue([open]);
    render(<PageTasksButton path="IT/VPN guide.md" />);
    await userEvent.click(await screen.findByRole("button", { name: "Tasks for this page: 1" }));
    expect(screen.getByText("1 task")).toBeTruthy();
    await userEvent.click(screen.getByRole("menuitem"));
    expect(useUiStore.getState().centerView).toBe("tasks");
    expect(useTaskStore.getState().looking?.title).toBe("Test the VPN client");
  });
});
