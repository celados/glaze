// The composer's field as a view of the draft's value. UI SDK's TokenInput
// defines every edit on the value (`token-input-editing.ts`); here the
// `EditableText` is only what shows it: its text is the value's offset
// projection (one U+FFFC per token) and every change it reports comes back
// as an operation on the value, through the behavior layer
// (`InputMessageController.editValue`, `undo`, `redo`).
//
//   typing, an input method (composing ranges), a platform deletion, any edit
//   the platform applies  -> the formatter diffs it against the projection
//                            (`plainEdit`) and commits `replaceRange`
//   DeleteCharacter / DeleteToNextWordBoundary / DeleteToLineBreak intents
//                         -> `planDeletion` on the value (a token is one
//                            word; a line is a newline-bounded line), with
//                            the `tokenDeletion` policy: whole, select
//                            first, or revert to its text
//   CopySelectionText (copy and cut) -> `copyText` of the selected value
//   PasteText             -> the clipboard text through the codec's `parse`
//   UndoText / RedoText   -> the controller's value history
import 'dart:async' show unawaited;
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../behavior/change.dart' show ChangeOutcome;
import '../behavior/input_message.dart';
import '../behavior/mentions.dart' show TokenPatch;
import '../behavior/token_editing.dart';
import '../behavior/token_value.dart';
import 'input_message_mentions.dart';

/// Connects the field's [TokenTextController] to the draft: the draft's
/// changes show in the field, and the field's edits become value operations.
final class TokenFieldEditor {
  TokenFieldEditor({required this.c, required this.field, required this.isMounted});

  final InputMessageController c;
  final TokenTextController field;
  final bool Function() isMounted;

  /// Keeps the field the draft's projection: put it in the field's
  /// `inputFormatters`.
  late final TextInputFormatter formatter = _TokenFormatter(this);

  /// The intents the editor takes over: put them in an `Actions` above the
  /// `EditableText` (each is overridable there, and a deletion that touches no
  /// token falls back to the platform's, which knows grapheme clusters).
  late final Map<Type, Action<Intent>> actions = <Type, Action<Intent>>{
    DeleteCharacterIntent: _DeleteAction<DeleteCharacterIntent>(this, DeleteUnit.character),
    DeleteToNextWordBoundaryIntent: _DeleteAction<DeleteToNextWordBoundaryIntent>(this, DeleteUnit.word),
    DeleteToLineBreakIntent: _DeleteAction<DeleteToLineBreakIntent>(this, DeleteUnit.line),
    CopySelectionTextIntent: CallbackAction<CopySelectionTextIntent>(onInvoke: _copy),
    UndoTextIntent: CallbackAction<UndoTextIntent>(onInvoke: (_) => _step(redo: false)),
    RedoTextIntent: CallbackAction<RedoTextIntent>(onInvoke: (_) => _step(redo: true)),
  };

  /// Where the caret goes the next time the draft is written into the field
  /// (a token inserted mid-text); otherwise it goes to the end.
  OffsetRange? pendingSelection;

  bool _formatting = false;
  bool _userEdit = false;

  // The token the last Backspace selected, for `tokenDeletion: select`: the
  // next deletion of it removes it, and any other selection forgets it
  // (UI SDK's `armed`).
  String? _armed;
  TextEditingValue? _editedTo;

  /// Whether the field's last change was the user's own text edit, once:
  /// only that may open the mentions menu.
  bool takeEdit() {
    final edited = _editedTo != null && _editedTo == field.value;
    _editedTo = null;
    return edited;
  }

  /// The field's selection changed (the widget calls it from the controller's
  /// listener): a selection other than the armed token ends the arming.
  void selectionChanged() {
    final armed = _armed;
    if (armed == null) return;
    final selection = field.selection;
    if (!selection.isValid ||
        selection.end - selection.start != 1 ||
        c.draft.peek().tokenAt(selection.start)?.id != armed) {
      _armed = null;
    }
  }

  /// The draft changed (the widget calls it from a watch): show it.
  void draftChanged(TokenValue draft) {
    c.noticeDraft(draft);
    if (_formatting) return;
    final selection = pendingSelection;
    pendingSelection = null;
    _show(draft, selection);
  }

  void _show(TokenValue draft, OffsetRange? selection) {
    final text = draft.offsetText;
    if (selection == null && field.text == text) {
      // The same text with other tokens (a token settled, a label changed):
      // the chips draw again.
      field.refresh();
      return;
    }
    final next = TextEditingValue(
      text: text,
      selection: selection == null
          ? TextSelection.collapsed(offset: text.length)
          : TextSelection(
              baseOffset: selection.start.clamp(0, text.length),
              extentOffset: selection.end.clamp(0, text.length),
            ),
    );
    if (_userEdit) _editedTo = next;
    field.value = next;
  }

  // An edit of the user's: commits [next] with the caret after it. The draft
  // is written into the field by `draftChanged` (inside the commit), with
  // [selection]; a commit that changes nothing still places the caret.
  void _edit(TokenValue next, OffsetRange selection, {String? group, int? at, String typed = ''}) {
    if (c.disabled.peek()) return;
    pendingSelection = selection;
    _userEdit = true;
    final outcome = c.editValue(next, selection: selection, group: group, at: at, typed: typed);
    final left = pendingSelection;
    pendingSelection = null;
    if (left != null && outcome != ChangeOutcome.canceled) _show(c.draft.peek(), left);
    _userEdit = false;
  }

  /// Removes the token [id] (a chip's ×), the caret where it was.
  void removeToken(String id) {
    final draft = c.draft.peek();
    final at = draft.offsetOfToken(id);
    if (at < 0) return;
    _edit(draft.replaceRange((start: at, end: at + 1), TokenValue.empty), caretAt(at));
  }

  bool get _composing => field.value.composing.isValid && !field.value.composing.isCollapsed;

  // --- drag and drop ----------------------------------------------------------

  /// Moves the token [id] to [offset] (a chip dropped in the field).
  void moveToken(String id, int offset) => _shown(() => c.moveToken(id, offset));

  /// Inserts the codec text [text] dropped on the field, at [offset].
  ChangeOutcome dropText(String text, int? offset) => _shown(() => c.dropText(text, offset: offset));

  /// Inserts content from the app ([InputMessageController.insert]).
  ChangeOutcome insert(Object content, {OffsetRange? range, Future<TokenPatch?>? resolve}) =>
      _shown(() => c.insert(content, range: range, resolve: resolve));

  // Runs an edit the behavior layer made of its own accord, then shows the
  // draft with the caret it asks for.
  ChangeOutcome _shown(({ChangeOutcome outcome, OffsetRange? selection}) Function() edit) {
    _userEdit = true;
    final result = edit();
    if (result.outcome != ChangeOutcome.canceled && result.selection != null) {
      _show(c.draft.peek(), result.selection);
    }
    _userEdit = false;
    return result.outcome;
  }

  // --- deletions ------------------------------------------------------------

  bool _delete(DeleteUnit unit, {required bool forward}) {
    final selection = field.selection;
    if (!selection.isValid || _composing) return false;
    if (c.disabled.peek()) return true;
    final draft = c.draft.peek();
    final plan = planDeletion(
      draft,
      (start: selection.start, end: selection.end),
      unit,
      forward: forward,
      policy: c.tokenDeletion,
      armed: _armed,
    );
    // A character deletion that touches no token is the platform's.
    if (plan == null) {
      _armed = null;
      return unit != DeleteUnit.character;
    }
    final armed = plan.armed;
    if (armed != null) {
      // The first press of `select`: the token is selected, not removed.
      _armed = armed;
      final token = draft.tokenAt(plan.range.start)!;
      field.selection = TextSelection(baseOffset: plan.range.start, extentOffset: plan.range.end);
      final a = c.announcements;
      c.say(a.selected(token, a.describe(token)));
      return true;
    }
    _armed = null;
    final text = plan.replacement;
    _edit(
      draft.replaceRange(plan.range, TokenValue.text(text)),
      caretAt(plan.range.start + text.length),
      group: plan.group,
      at: plan.at,
    );
    return true;
  }

  // --- clipboard --------------------------------------------------------------

  Object? _copy(CopySelectionTextIntent intent) {
    final selection = field.selection;
    if (!selection.isValid || selection.isCollapsed) return null;
    final range = (start: selection.start, end: selection.end);
    final rich = c.clipboard;
    if (rich == null) {
      unawaited(Clipboard.setData(ClipboardData(text: c.copyText(range))));
    } else {
      // UI SDK's `writeClipboard`: the plain text, and the codec text in an
      // attribute of a `text/html`, so a paste into a composer gets tokens.
      final part = c.draft.peek().slice(range.start, range.end);
      unawaited(rich.write(plain: c.copyText(range), html: richClipboardHtml(c.codecText(range), part.toLabel())));
    }
    if (intent.collapseSelection && !c.disabled.peek()) {
      _edit(c.draft.peek().replaceRange(range, TokenValue.empty), caretAt(range.start));
    }
    return null;
  }

  /// Pastes the clipboard's text: through the codec, so tokens copied from
  /// the composer come back as tokens (with new ids). The read is async; the
  /// edit happens from its callback, after a mounted check, at the selection
  /// then.
  void pasteText() {
    final rich = c.clipboard;
    final Future<String?> read = rich == null
        ? Clipboard.getData(Clipboard.kTextPlain).then((data) => data?.text)
        // UI SDK's `readClipboard`: the codec text in the HTML wins.
        : rich.read().then((data) => codecTextOfHtml(data.html) ?? data.plain);
    unawaited(
      read.then((text) {
        if (!isMounted() || text == null || text.isEmpty || c.disabled.peek()) return;
        final content = c.parse(text);
        if (content.isEmpty) return;
        final selection = field.selection;
        final length = c.draft.peek().length;
        final range = selection.isValid
            ? (start: math.min(selection.start, length), end: math.min(selection.end, length))
            : caretAt(length);
        _edit(c.draft.peek().replaceRange(range, content), caretAt(range.start + content.length));
      }),
    );
  }

  // --- history ------------------------------------------------------------------

  Object? _step({required bool redo}) {
    if (c.disabled.peek()) return null;
    _userEdit = true;
    final result = redo ? c.redo() : c.undo();
    if (result != null && result.outcome != ChangeOutcome.canceled && result.selection != null) {
      _show(c.draft.peek(), result.selection);
    }
    _userEdit = false;
    return null;
  }
}

class _DeleteAction<T extends DirectionalTextEditingIntent> extends Action<T> {
  _DeleteAction(this.editor, this.unit);
  final TokenFieldEditor editor;
  final DeleteUnit unit;

  @override
  Object? invoke(T intent) {
    if (editor._delete(unit, forward: intent.forward)) return null;
    return callingAction?.invoke(intent);
  }
}

// What the platform applied to the field (a typed character, an input
// method's text, a deletion) as an edit of the value. The value comes out of
// the commit, and the field gets its projection: a U+FFFC the edit inserted
// is stripped, a canceled edit is taken back, an override's value shows.
class _TokenFormatter extends TextInputFormatter {
  _TokenFormatter(this.editor);
  final TokenFieldEditor editor;

  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final c = editor.c;
    final draft = c.draft.peek();
    final base = draft.offsetText;
    final shown = TextEditingValue(text: base, selection: oldValue.selection, composing: oldValue.composing);
    if (c.disabled.peek()) return shown;
    bool composing(TextEditingValue v) => v.composing.isValid && !v.composing.isCollapsed;
    final was = composing(oldValue);
    final now = composing(newValue);
    // Only the composing range changed: a composition that ended with the
    // text as it was is still a step of its own.
    if (newValue.text == base) {
      if (was && !now) c.recordDraft(selection: _range(newValue.selection));
      return newValue;
    }
    final selection = newValue.selection;
    final edit = plainEdit(
      draft,
      base,
      newValue.text,
      caret: selection.isValid && selection.isCollapsed ? selection.baseOffset : null,
    );
    final region = edit.region;
    int map(int offset) {
      if (offset <= region.start) return offset;
      if (offset >= region.newEnd) return offset - edit.stripped;
      return region.start + math.min(offset - region.start, edit.inserted.length);
    }

    final mappedSelection = selection.isValid
        ? selection.copyWith(baseOffset: map(selection.baseOffset), extentOffset: map(selection.extentOffset))
        : selection;
    final removed = removedTokens(draft, edit.value).isNotEmpty;
    final oldSelection = oldValue.selection;
    String? group;
    int? at;
    if (edit.inserted.isNotEmpty) {
      group = removed ? null : 'insert';
      at = region.start;
    } else if (!removed) {
      final caret = oldSelection.isValid && oldSelection.isCollapsed;
      group = caret ? 'delete' : null;
      at = caret ? oldSelection.baseOffset : region.oldEnd;
    }
    editor._formatting = true;
    ChangeOutcome outcome;
    try {
      // The input method owns a composition until it ends: its steps change
      // the draft but are one history step, recorded at the end.
      if (was && !now) c.sealHistory();
      outcome = c.editValue(
        edit.value,
        selection: mappedSelection.isValid ? (start: mappedSelection.start, end: mappedSelection.end) : null,
        group: group,
        at: at,
        typed: edit.inserted,
        record: !now,
      );
      if (was && !now) c.sealHistory();
    } finally {
      editor._formatting = false;
    }
    if (outcome == ChangeOutcome.canceled || outcome == ChangeOutcome.superseded) return shown;
    final decided = c.draft.peek();
    final text = decided.offsetText;
    final result = decided == edit.value
        ? TextEditingValue(
            text: text,
            selection: mappedSelection,
            composing: newValue.composing.isValid && !newValue.composing.isCollapsed
                ? TextRange(start: map(newValue.composing.start), end: map(newValue.composing.end))
                : TextRange.empty,
          )
        : TextEditingValue(
            text: text,
            selection: TextSelection.collapsed(offset: text.length),
          );
    editor._editedTo = result;
    return result;
  }

  OffsetRange? _range(TextSelection s) => s.isValid ? (start: s.start, end: s.end) : null;
}
