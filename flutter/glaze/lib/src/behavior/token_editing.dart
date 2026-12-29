// Ported from vercel-labs/ui (UI SDK) packages/core/src/components/
// token-input/token-input-editing.ts (`remove`, `removeToken` for `tokenDeletion`, `onDrop`'s move as [planMove], `deletionTarget`,
// `charLength`, `insertText`'s and `edit`'s undo grouping, `writeClipboard`,
// `readClipboard`) and token-input-api.ts (the history of `{value,
// selection}` entries), commit b4dbe88209ecf4dc555225f630268095f510ad49
// (0.1.0-beta.13), Apache-2.0; see NOTICE.
// Changed: the browser's `beforeinput` types are the deletion's [DeleteUnit]
// and direction (Flutter's DeleteCharacterIntent, DeleteToNextWordBoundaryIntent
// and DeleteToLineBreakIntent); typing at a caret is not "read back from the
// DOM" but diffed against the value's projection ([plainEdit]); the
// clipboard is text only unless the app hands a rich one (UI SDK's
// `text/html` carrier of the codec text is [richClipboardHtml] and
// [codecTextOfHtml]). `editRegion` is Glaze's: the diff of two strings.
import 'token_codec.dart';
import 'undo_stack.dart';
import 'token_value.dart';

/// What a deletion removes.
enum DeleteUnit { character, word, line }

/// The region an edit replaced: [start]..[oldEnd] of the old text became
/// [start]..[newEnd] of the new one.
typedef EditRegion = ({int start, int oldEnd, int newEnd});

/// What changed between [old] and [next]. With a [caret] (the new text's
/// caret, where an edit ends), the text after it is taken as unchanged, so
/// Backspace on one of two equal characters removes the one the caret
/// passed; without it, the common prefix and suffix decide.
EditRegion editRegion(String old, String next, {int? caret}) {
  var prefix = 0;
  final shortest = old.length < next.length ? old.length : next.length;
  while (prefix < shortest && old.codeUnitAt(prefix) == next.codeUnitAt(prefix)) {
    prefix++;
  }
  var tail = 0;
  if (caret != null && caret >= 0 && caret <= next.length && old.endsWith(next.substring(caret))) {
    tail = next.length - caret;
  } else {
    while (tail < shortest - prefix &&
        old.codeUnitAt(old.length - 1 - tail) == next.codeUnitAt(next.length - 1 - tail)) {
      tail++;
    }
  }
  if (prefix > old.length - tail) prefix = old.length - tail;
  if (prefix > next.length - tail) prefix = next.length - tail;
  return (start: prefix, oldEnd: old.length - tail, newEnd: next.length - tail);
}

// How many offsets a character before or after [offset] spans: two for a
// surrogate pair.
int _charLength(String text, int offset, int direction) {
  final i = direction < 0 ? offset - 1 : offset;
  if (i < 0 || i >= text.length) return 1;
  final code = text.codeUnitAt(i);
  final surrogate = direction < 0 ? (code >= 0xdc00 && code <= 0xdfff) : (code >= 0xd800 && code <= 0xdbff);
  return surrogate ? 2 : 1;
}

/// What Backspace does at a token (UI SDK `tokenDeletion`).
enum TokenDeletion {
  /// Removes the token in one press (UI SDK's default).
  whole,

  /// Selects the token first, and removes it on the next press.
  select,

  /// Turns the token back into its trigger and label as text, so the menu
  /// opens on it again.
  revert,
}

/// A deletion planned on the value: remove [range] and put [replacement] in
/// its place (the caret goes after it), in the undo [group] it belongs to
/// (`delete` for a run of single deletions, null for an entry of its own).
/// With [armed] set nothing is removed: [range] is a token to select, and
/// the next deletion of the same token removes it (`tokenDeletion: select`).
typedef Deletion = ({OffsetRange range, String? group, int at, String replacement, String? armed});

/// Plans Backspace and Delete and their word and line forms on the value
/// (UI SDK `remove` and `removeToken`): a selection is removed as it is (the
/// range rule takes whole tokens); at a caret, a token next to it is removed
/// by a character or a word deletion, as [policy] says ([armed] is the token
/// the last deletion selected); otherwise the range runs to the character,
/// word or line boundary. Null when there is nothing to remove, and for a
/// character deletion that touches no token (the platform's own, which knows
/// grapheme clusters, stays in charge of those: [plainEdit] maps it).
Deletion? planDeletion(
  TokenValue value,
  OffsetRange selection,
  DeleteUnit unit, {
  required bool forward,
  bool handleCharacters = false,
  TokenDeletion policy = TokenDeletion.whole,
  String? armed,
}) {
  final length = value.length;
  final start = selection.start.clamp(0, length);
  final end = selection.end.clamp(0, length);
  if (start != end) return (range: (start: start, end: end), group: null, at: start, replacement: '', armed: null);
  final direction = forward ? 1 : -1;
  final neighbour = forward ? start : start - 1;
  final token = unit == DeleteUnit.line ? null : value.tokenAt(neighbour);
  if (token != null) {
    final range = (start: neighbour, end: neighbour + 1);
    if (policy == TokenDeletion.select && armed != token.id) {
      return (range: range, group: null, at: start, replacement: '', armed: token.id);
    }
    // Reverted, a token is its trigger and label again.
    final text = policy == TokenDeletion.revert ? token.plain : '';
    return (range: range, group: null, at: start, replacement: text, armed: null);
  }
  if (unit == DeleteUnit.character && !handleCharacters) return null;
  final target = switch (unit) {
    DeleteUnit.word => value.wordBoundary(start, direction),
    DeleteUnit.line => value.lineBoundary(start, direction),
    DeleteUnit.character => start + direction * _charLength(value.offsetText, start, direction),
  }.clamp(0, length);
  if (target == start) return null;
  final from = target < start ? target : start;
  final to = target < start ? start : target;
  return (range: (start: from, end: to), group: 'delete', at: start, replacement: '', armed: null);
}

/// Moves the token at [from] (an offset) to [at], an offset of the value as
/// it is now (UI SDK's drop inside the editor: remove, then insert at the
/// shifted offset). Null when [at] is the token's own place or the next
/// one's, which change nothing. [caret] is where the caret goes: after the
/// token.
({TokenValue value, int caret})? planMove(TokenValue value, int from, int at) {
  final token = value.tokenAt(from);
  if (token == null) return null;
  final target = at.clamp(0, value.length);
  if (target == from || target == from + 1) return null;
  final removed = value.replaceRange((start: from, end: from + 1), TokenValue.empty);
  final shifted = target > from ? target - 1 : target;
  return (value: removed.replaceRange(caretAt(shifted), TokenValue.of([token])), caret: shifted + 1);
}

/// How a text edit of the field's projection maps onto the value.
typedef PlainEdit = ({TokenValue value, EditRegion region, String inserted, int stripped});

/// Maps an edit the platform applied to the projection ([oldText] became
/// [newText], the caret at [caret]) onto [value]: a typed character, an input
/// method's commit, a platform deletion. The region the text changed is
/// replaced by what was inserted, as `replaceRange` (the range rule takes
/// whole tokens, and a token is one offset, so none splits). A U+FFFC the
/// edit inserted has no token behind it and is stripped (`stripped`).
PlainEdit plainEdit(TokenValue value, String oldText, String newText, {int? caret}) {
  final region = editRegion(oldText, newText, caret: caret);
  final raw = newText.substring(region.start, region.newEnd);
  final inserted = raw.replaceAll(tokenChar, '');
  final next = value.replaceRange((start: region.start, end: region.oldEnd), TokenValue.text(inserted));
  return (value: next, region: region, inserted: inserted, stripped: raw.length - inserted.length);
}

/// The text a copy or a cut of [range] puts on the clipboard: the codec text,
/// or with [asLabels] the labels as they show (UI SDK `copy: "label"`).
String copyTextOf(TokenValue value, OffsetRange range, {TokenCodec codec = defaultTokenCodec, bool asLabels = false}) {
  final part = value.slice(range.start, range.end);
  return asLabels ? part.toLabel() : toText(part, codec);
}

/// What an undo step restores: the value and the selection after the edit
/// (null for a value that came from outside).
typedef TokenSnapshot = ({TokenValue value, OffsetRange? selection});

/// The undo history of a token input: an [UndoStack] of value and selection
/// with UI SDK's grouping. Typing and single deletions run into one step
/// while they continue where the last one ended, within the pause, and a new
/// word starts a step; everything else (a token removed, a paste, a cut, a
/// selection deleted, a menu's choice) is a step of its own.
final class TokenHistory {
  TokenHistory(TokenValue initial, {UndoStackOptions Function()? options})
    : _stack = UndoStack<TokenSnapshot>((value: initial, selection: null), options: options),
      _last = initial;

  final UndoStack<TokenSnapshot> _stack;
  // The value the history stands at, so an edit that changes nothing adds no
  // step (UI SDK's `commit` returns before it records).
  TokenValue _last;
  // Where the last typing or deletion left the caret. An edit anywhere else
  // starts a new undo step.
  int _lastEnd = -1;
  bool _afterSpace = false;

  /// Records the state after an edit. [group] (`insert`, `delete`) joins
  /// steps; [at] is where the edit began, [typed] the text it inserted.
  void record(TokenValue value, {OffsetRange? selection, String? group, int? at, String typed = '', int? time}) {
    if (value == _last) return;
    _last = value;
    if (group != null && at != null && at != _lastEnd) _stack.seal();
    if (group == 'insert') {
      // A new word starts a new undo step.
      if (_afterSpace && RegExp(r'\S').hasMatch(typed)) _stack.seal();
      _afterSpace = RegExp(r'\s$').hasMatch(typed);
    }
    _stack.record((value: value, selection: selection), group: group, time: time);
    _lastEnd = group != null && selection != null ? selection.end : -1;
  }

  /// Ends the open group.
  void seal() => _stack.seal();

  /// Rewrites every step's value without adding one (UI SDK `updateToken`:
  /// a token removed while it loads comes back settled on undo), [current]
  /// being the value the history stands at after the rewrite.
  void mapValues(TokenValue Function(TokenValue value) update, {required TokenValue current}) {
    _stack.map((entry) => (value: update(entry.value), selection: entry.selection));
    _last = current;
  }

  /// Starts over from [value].
  void reset(TokenValue value) {
    _stack.reset((value: value, selection: null));
    _last = value;
    _lastEnd = -1;
    _afterSpace = false;
  }

  TokenSnapshot? undo() {
    final entry = _stack.undo();
    if (entry != null) _last = entry.value;
    return entry;
  }

  TokenSnapshot? redo() {
    final entry = _stack.redo();
    if (entry != null) _last = entry.value;
    return entry;
  }

  bool get canUndo => _stack.canUndo;
  bool get canRedo => _stack.canRedo;
}

// --- the rich clipboard -----------------------------------------------------

/// The `text/html` UI SDK writes beside the plain text on a copy or a cut: the
/// codec text rides in an attribute, so a paste into a token input gets the
/// tokens back (`writeClipboard`), whatever the plain text says (labels with
/// `copy: label`).
String richClipboardHtml(String codecText, String labels) =>
    '<span data-ui-tokens="${_escapeHtml(codecText)}">${_escapeHtml(labels)}</span>';

/// The codec text a [richClipboardHtml] carries, or null for any other HTML
/// (`readClipboard`).
String? codecTextOfHtml(String? html) {
  if (html == null) return null;
  final found = RegExp(r'data-ui-tokens="([^"]*)"').firstMatch(html);
  return found == null ? null : _unescapeHtml(found.group(1)!);
}

String _escapeHtml(String text) => text.replaceAllMapped(RegExp('[&<>"]'), (m) => '&#${m.group(0)!.codeUnitAt(0)};');

String _unescapeHtml(String text) => text.replaceAllMapped(RegExp(r'&(#\d+|quot|amp|lt|gt);'), (m) {
  final code = m.group(1)!;
  if (code.startsWith('#')) return String.fromCharCode(int.parse(code.substring(1)));
  return switch (code) {
    'quot' => '"',
    'amp' => '&',
    'lt' => '<',
    _ => '>',
  };
});

/// The app's rich clipboard: Flutter's own is text only, and UI SDK writes a
/// `text/html` beside the plain text ([richClipboardHtml]) and reads it back
/// on a paste. An app with a platform clipboard plugin implements this and
/// passes it; without it the composer is text only (the codec text, which
/// carries the tokens just as well within Glaze).
abstract interface class GlazeRichClipboard {
  /// Writes [plain] (the text a plain target gets) and [html] (carries the
  /// codec text, see [codecTextOfHtml]).
  Future<void> write({required String plain, required String html});

  /// What the clipboard holds: its plain text and its HTML, each null when
  /// absent.
  Future<({String? plain, String? html})> read();
}
