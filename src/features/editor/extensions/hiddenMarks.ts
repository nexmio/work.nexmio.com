import { syntaxTree } from "@codemirror/language";
import {
  EditorState,
  findClusterBreak,
  Prec,
  StateEffect,
  StateField,
  Transaction,
  type Extension,
  type TransactionSpec,
} from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";

// The marks of bold, italic and struck-through text (`**`, `_`, `~~`) are never shown, so writing
// has to treat them as part of the formatting and not as text: the cursor steps over them, a
// deletion never leaves one without its partner, and a space or a new line typed at the end of
// formatted text goes after it.

export type FormatName = "StrongEmphasis" | "Emphasis" | "Strikethrough";

interface Span {
  from: number;
  to: number;
}

/** Formatted text: the whole of it, and the mark at each end. */
export interface MarkPair extends Span {
  name: FormatName;
  open: Span;
  close: Span;
}

const FORMATS: ReadonlySet<string> = new Set(["StrongEmphasis", "Emphasis", "Strikethrough"]);

/** Every piece of formatted text in the document. */
export function markPairs(state: EditorState): MarkPair[] {
  const out: MarkPair[] = [];
  syntaxTree(state).iterate({
    enter: (node) => {
      if (!FORMATS.has(node.name)) return;
      const first = node.node.firstChild;
      const last = node.node.lastChild;
      if (!first || !last || first.from === last.from) return;
      if (!first.name.endsWith("Mark") || !last.name.endsWith("Mark")) return;
      out.push({
        name: node.name as FormatName,
        from: node.from,
        to: node.to,
        open: { from: first.from, to: first.to },
        close: { from: last.from, to: last.to },
      });
    },
  });
  return out;
}

/** A space typed at the end of formatted text went after it; the next letter belongs inside. */
interface Held {
  /** Where the next letter is typed (after the spaces). */
  at: number;
  /** Where the closing mark starts. */
  mark: number;
  length: number;
}

const setHeld = StateEffect.define<Held | null>();

const heldField = StateField.define<Held | null>({
  create: () => null,
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setHeld)) return e.value;
    return tr.docChanged || tr.selection ? null : value;
  },
});

/** The one change of a transaction, or null when it makes none or several. */
function onlyChange(tr: Transaction): { from: number; to: number; insert: string } | null {
  const found: { from: number; to: number; insert: string }[] = [];
  tr.changes.iterChanges((from, to, _a, _b, inserted) => {
    found.push({ from, to, insert: inserted.toString() });
  });
  return found.length === 1 ? (found[0] ?? null) : null;
}

function rewrite(tr: Transaction): TransactionSpec | readonly TransactionSpec[] {
  if (!tr.docChanged || !(tr.isUserEvent("input") || tr.isUserEvent("delete"))) return tr;
  const change = onlyChange(tr);
  if (change === null) return tr;
  const { from, to, insert } = change;
  const state = tr.startState;
  const userEvent = tr.annotation(Transaction.userEvent);

  if (from === to) {
    const held = state.field(heldField);
    if (held !== null && held.at === from) {
      if (/^[ \t]+$/.test(insert)) {
        return [
          tr,
          { effects: setHeld.of({ ...held, at: from + insert.length }), sequential: true },
        ];
      }
      if (!/\s/.test(insert)) {
        const mark = state.sliceDoc(held.mark, held.mark + held.length);
        return {
          changes: [
            { from: held.mark, to: held.mark + held.length },
            { from, insert: insert + mark },
          ],
          selection: { anchor: from - held.length + insert.length },
          userEvent,
          scrollIntoView: true,
        };
      }
      return tr;
    }
    if (!/^\s+$/.test(insert)) return tr;
    // Nested formats end together: the space goes after the outermost one that ends here.
    const pairs = markPairs(state);
    let end = from;
    let outer: MarkPair | undefined;
    for (;;) {
      const next = pairs.find((p) => p.close.from === end);
      if (next === undefined) break;
      outer = next;
      end = next.close.to;
    }
    if (outer === undefined) return tr;
    const keep = !insert.includes("\n") && end - from === outer.close.to - outer.close.from;
    return {
      changes: { from: end, insert },
      selection: { anchor: end + insert.length },
      effects: setHeld.of(
        keep ? { at: end + insert.length, mark: from, length: end - from } : null,
      ),
      userEvent,
      scrollIntoView: true,
    };
  }

  let start = from;
  let stop = to;
  const keeps: Span[] = [];
  for (const p of markPairs(state)) {
    if (insert === "" && start <= p.open.to && stop >= p.close.from) {
      // All of the formatted text goes, so its marks go too.
      start = Math.min(start, p.open.from);
      stop = Math.max(stop, p.close.to);
      continue;
    }
    const open = start <= p.open.from && stop >= p.open.to;
    const close = start <= p.close.from && stop >= p.close.to;
    if (open !== close) keeps.push(open ? p.open : p.close);
  }
  if (keeps.length === 0 && start === from && stop === to) return tr;
  const changes: { from: number; to: number; insert?: string }[] = [];
  let at = start;
  for (const k of keeps.sort((a, b) => a.from - b.from)) {
    if (k.from > at) changes.push({ from: at, to: k.from });
    at = Math.max(at, k.to);
  }
  if (stop > at) changes.push({ from: at, to: stop });
  const first = changes[0] ?? { from: start, to: start };
  if (changes.length === 0) changes.push(first);
  first.insert = insert;
  return {
    changes,
    selection: { anchor: first.from + insert.length },
    userEvent,
    scrollIntoView: true,
  };
}

/** Backspace or Delete next to a hidden mark removes the nearest letter beyond it. */
function deleteBeyondMarks(view: EditorView, forward: boolean): boolean {
  const { state } = view;
  const range = state.selection.main;
  if (!range.empty || state.selection.ranges.length > 1) return false;
  const marks = markPairs(state).flatMap((p) => [p.open, p.close]);
  let pos = range.head;
  for (;;) {
    const mark = marks.find((m) => (forward ? m.from : m.to) === pos);
    if (mark === undefined) break;
    pos = forward ? mark.to : mark.from;
  }
  if (pos === range.head) return false;
  const line = state.doc.lineAt(pos);
  let other: number;
  if (forward) {
    if (pos === state.doc.length) return true;
    other =
      pos === line.to ? pos + 1 : line.from + findClusterBreak(line.text, pos - line.from, true);
  } else {
    if (pos === 0) return true;
    other =
      pos === line.from ? pos - 1 : line.from + findClusterBreak(line.text, pos - line.from, false);
  }
  view.dispatch({
    changes: { from: Math.min(pos, other), to: Math.max(pos, other) },
    selection: { anchor: Math.min(pos, other) },
    userEvent: forward ? "delete.forward" : "delete.backward",
    scrollIntoView: true,
  });
  return true;
}

/** How writing behaves around the hidden marks. Part of `livePreview`. */
export const hiddenMarkEditing: Extension = [
  heldField,
  EditorState.transactionFilter.of(rewrite),
  Prec.highest(
    keymap.of([
      { key: "Backspace", run: (v) => deleteBeyondMarks(v, false) },
      { key: "Delete", run: (v) => deleteBeyondMarks(v, true) },
    ]),
  ),
];
