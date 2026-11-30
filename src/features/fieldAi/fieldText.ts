import { EditorView } from "@codemirror/view";

/** A plain text box: an `<input type="text">` or a `<textarea>`. */
export type TextField = HTMLInputElement | HTMLTextAreaElement;

/** Input types that hold ordinary text. Passwords, numbers, dates and the like are left alone. */
const TEXT_TYPES = new Set(["", "text"]);

/**
 * The plain text box an event happened in, when the AI may help with it. Not offered: any editor
 * (the page editor has its own commands, Markdown boxes are found by `aiBox`), read-only and
 * disabled boxes, passwords and keys, search boxes, and anything marked `data-no-ai` (names of
 * files, paths and the like).
 */
export function aiField(target: EventTarget | null): TextField | null {
  if (!(target instanceof HTMLTextAreaElement) && !(target instanceof HTMLInputElement)) {
    return null;
  }
  if (target instanceof HTMLInputElement && !TEXT_TYPES.has(target.type)) return null;
  if (target.readOnly || target.disabled) return null;
  if (target.closest(".cm-editor") !== null || target.closest("[data-no-ai]") !== null) return null;
  if (target.getAttribute("role") === "searchbox" || target.getAttribute("role") === "combobox") {
    return null;
  }
  return target;
}

/**
 * The part of a box the AI works on: the selection when something is selected, else all of it.
 * Null when there is no text.
 */
export function fieldRange(
  el: Pick<TextField, "value" | "selectionStart" | "selectionEnd">,
): { from: number; to: number; whole: boolean } | null {
  const a = el.selectionStart ?? 0;
  const b = el.selectionEnd ?? 0;
  if (b - a > 0 && el.value.slice(a, b).trim() !== "") return { from: a, to: b, whole: false };
  return el.value.trim() === "" ? null : { from: 0, to: el.value.length, whole: true };
}

/**
 * Puts `text` into a box in place of `from`..`to`, the way typing would: the box's `input` event
 * fires, so the form that owns the box (React or not) sees the new value.
 */
export function replaceInField(el: TextField, from: number, to: number, text: string): void {
  const next = el.value.slice(0, from) + text + el.value.slice(to);
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  // The native setter is used so a React form sees the change as if it had been typed.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const set = Object.getOwnPropertyDescriptor(proto.prototype, "value")?.set;
  if (set) set.call(el, next);
  else el.value = next;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
  el.setSelectionRange(from, from + text.length);
}

/** A box the AI can work on: a plain text box, or a small Markdown box (`MarkdownField`). */
export interface AiBox {
  /** The element the bar is placed at. */
  el: HTMLElement;
  /** The text of the box and what is selected in it. */
  read: () => Pick<TextField, "value" | "selectionStart" | "selectionEnd">;
  replace: (from: number, to: number, text: string) => void;
  focus: () => void;
}

/** The Markdown box an event happened in. The page editor is not one: it has its own commands. */
function markdownBox(target: EventTarget | null): AiBox | null {
  if (!(target instanceof Element) || target.closest("[data-no-ai]") !== null) return null;
  const host = target.closest<HTMLElement>("[data-ai-field]");
  const view = host === null ? null : EditorView.findFromDOM(host.querySelector("div") ?? host);
  if (host === null || view === null) return null;
  const oneLine = view.contentDOM.getAttribute("aria-multiline") === "false";
  return {
    el: host,
    read: () => ({
      value: view.state.doc.toString(),
      selectionStart: view.state.selection.main.from,
      selectionEnd: view.state.selection.main.to,
    }),
    replace: (from, to, text) => {
      const insert = oneLine ? text.replace(/\s*\n\s*/g, " ") : text;
      view.dispatch({
        changes: { from, to, insert },
        selection: { anchor: from, head: from + insert.length },
      });
      view.focus();
    },
    focus: () => {
      view.focus();
    },
  };
}

/** The box an event happened in, of either kind, when the AI may help with it. */
export function aiBox(target: EventTarget | null): AiBox | null {
  const el = aiField(target);
  if (el === null) return markdownBox(target);
  return {
    el,
    read: () => el,
    replace: (from, to, text) => {
      replaceInField(el, from, to, text);
    },
    focus: () => {
      el.focus();
    },
  };
}

/**
 * Where the accepted answer goes: the range that was sent, or, when the text has moved since (the
 * box was saved and tidied), the place that text is now. Null when it is no longer there.
 */
export function stillAt(value: string, from: number, text: string): number | null {
  if (value.slice(from, from + text.length) === text) return from;
  const found = value.indexOf(text);
  return found === -1 ? null : found;
}

/** The page the text in a box belongs to, as its screen says with `data-note-path`. */
export function boxPage(el: Element): string | null {
  return el.closest("[data-note-path]")?.getAttribute("data-note-path") ?? null;
}
