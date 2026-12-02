import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { usePlanStore } from "@/stores/planStore";
import { PartNote } from "./PartNote";

describe("PartNote", () => {
  beforeEach(() => {
    usePlanStore.setState({ path: "Projects/Launch/Plan.md" });
  });

  it("says which page the note box belongs to, so the AI keeps to that project's rules", async () => {
    render(<PartNote note="" onSave={() => undefined} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /Write a note/ }));
    expect(screen.getByRole("textbox").closest("[data-note-path]")).toHaveAttribute(
      "data-note-path",
      "Projects/Launch/Plan.md",
    );
  });
});
