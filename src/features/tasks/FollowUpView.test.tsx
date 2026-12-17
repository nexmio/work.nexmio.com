import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "@/test/taskFixtures";
import { useTaskStore } from "@/stores/taskStore";
import { DEFAULT_FILTERS, type FollowFilters } from "./followUp";
import { FollowUpView, ViewSwitch } from "./FollowUpView";

vi.mock("@/lib/api", () => ({
  api: {},
  toApiError: (e: unknown) => ({ code: "Unknown", message: String(e) }),
}));

const TODAY = "2026-12-17";
const tasks = [
  makeTask({
    path: "Tasks/Net.md",
    line: 1,
    title: "Test the VPN client",
    made: "2026-10-30",
    status: "doing",
    steps: [
      { line: 2, text: "Install it", done: false, key: "s1", note: "Needs admin rights" },
      { line: 3, text: "Check the licence", done: true, key: "s2", note: "" },
    ],
  }),
  makeTask({ path: "Tasks/Home.md", line: 1, title: "Order switches", made: "2026-12-16" }),
];
const epicOf = (t: { path: string }): string => (t.path === "Tasks/Net.md" ? "Network" : "Home");

function show(filters: FollowFilters = DEFAULT_FILTERS, onFilters = vi.fn()) {
  render(
    <FollowUpView
      tasks={tasks}
      epicOf={epicOf}
      today={TODAY}
      filters={filters}
      onFilters={onFilters}
    />,
  );
  return onFilters;
}

describe("FollowUpView", () => {
  beforeEach(() => {
    useTaskStore.setState({ looking: null });
  });

  it("lists the tasks left alone longest first, with their epic and the words for when", () => {
    show();
    const rows = within(screen.getByRole("list", { name: "Open tasks" })).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText("Test the VPN client")).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText("Network")).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText("Not touched for 48 days")).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText("Touched yesterday")).toBeTruthy();
  });

  it("unfolds a task to show its steps and their notes", async () => {
    show();
    expect(screen.queryByText("Needs admin rights")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Show steps and notes of Test the VPN client" }),
    );
    expect(screen.getByText("Needs admin rights")).toBeTruthy();
    expect(screen.getByText("Install it")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Open task" }));
    expect(useTaskStore.getState().looking?.title).toBe("Test the VPN client");
  });

  it("changes the choices", async () => {
    const onFilters = show();
    await userEvent.click(screen.getByRole("button", { name: /Working on · 1/ }));
    expect(onFilters).toHaveBeenCalledWith({ ...DEFAULT_FILTERS, status: "doing" });
    await userEvent.selectOptions(screen.getByLabelText("Not touched for"), "14");
    expect(onFilters).toHaveBeenLastCalledWith({ ...DEFAULT_FILTERS, minDays: 14 });
    await userEvent.selectOptions(screen.getByLabelText("Sort by"), "epic");
    expect(onFilters).toHaveBeenLastCalledWith({ ...DEFAULT_FILTERS, sort: "epic" });
  });

  it("says so when nothing matches", () => {
    show({ ...DEFAULT_FILTERS, status: "waiting" });
    expect(screen.getByText("No open task matches these choices.")).toBeTruthy();
  });
});

describe("ViewSwitch", () => {
  it("shows which view is open and changes it", async () => {
    const onChange = vi.fn();
    render(<ViewSwitch follow={false} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "All epics" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    await userEvent.click(screen.getByRole("button", { name: "Follow up" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
