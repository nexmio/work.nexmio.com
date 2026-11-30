import { deleteCharBackward, insertNewline } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorState } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";
import { toggleWrap } from "./commands";
import { livePreview } from "./livePreview";

let view: EditorView;

/** An editor with `|` as the cursor, or two of them around a selection. */
function open(text: string): EditorView {
  const anchor = text.indexOf("|");
  const last = text.lastIndexOf("|");
  const head = last === anchor ? anchor : last - 1;
  view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc: text.replaceAll("|", ""),
      selection: { anchor, head },
      extensions: [markdown({ base: markdownLanguage }), livePreview()],
    }),
  });
  return view;
}

const doc = (): string => view.state.doc.toString();

function type(text: string): void {
  for (const ch of text) {
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: ch },
      selection: { anchor: from + 1 },
      userEvent: "input.type",
    });
  }
}

const press = (key: "Backspace" | "Delete"): void => {
  if (!runScopeHandlers(view, new KeyboardEvent("keydown", { key }), "editor")) {
    deleteCharBackward(view);
  }
};

afterEach(() => {
  view.destroy();
});

describe("writing around the hidden marks", () => {
  it("never shows the marks, also on the line with the cursor", () => {
    open("A **bo|ld** word");
    expect(view.contentDOM.textContent).toBe("A bold word");
  });

  it("deletes the letter beyond a mark, not the mark", () => {
    open("**bold**| end");
    press("Backspace");
    expect(doc()).toBe("**bol** end");
    open("a |**bold**");
    press("Delete");
    expect(doc()).toBe("a **old**");
  });

  it("takes the marks with the last letter", () => {
    open("x **a**| y");
    press("Backspace");
    expect(doc()).toBe("x  y");
  });

  it("keeps a mark whose partner stays when a selection covers it", () => {
    open("one |two **thr|ee** four");
    press("Backspace");
    expect(doc()).toBe("one **ee** four");
  });

  it("keeps bold going over a space, and ends it with a new line", () => {
    open("**two|**");
    type(" ");
    expect(doc()).toBe("**two** ");
    type("words");
    expect(doc()).toBe("**two words**");
    insertNewline(view);
    view.dispatch({ selection: { anchor: doc().indexOf("**", 2) } });
    type("\n");
    expect(view.contentDOM.textContent).not.toContain("**");
  });

  it("starts and stops bold with the command", () => {
    open("a |");
    toggleWrap(view, "**");
    type("big");
    expect(doc()).toBe("a **big**");
    toggleWrap(view, "**");
    type("!");
    expect(doc()).toBe("a **big**!");
  });

  it("takes the format off a selected or entered word", () => {
    open("a **|bold|** word");
    toggleWrap(view, "**");
    expect(doc()).toBe("a bold word");
    open("an |_old_| one");
    toggleWrap(view, "_");
    expect(doc()).toBe("an old one");
    open("a **bo|ld** word");
    toggleWrap(view, "**");
    expect(doc()).toBe("a bold word");
  });
});
