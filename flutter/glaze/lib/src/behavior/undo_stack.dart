// Ported from vercel-labs/ui (UI SDK) packages/core/src/foundation/kernel/
// undo-stack.ts (`createUndoStack`), commit
// b4dbe88209ecf4dc555225f630268095f510ad49 (0.1.0-beta.13), Apache-2.0; see
// NOTICE.
// Changed: a class; options are a getter (`options`) read on every edit,
// which is upstream's "options as a getter" form; `time` is milliseconds
// since the epoch and defaults to the clock.

/// How an undo stack keeps entries.
final class UndoStackOptions {
  const UndoStackOptions({this.limit = 100, this.groupDelay = 500});

  /// How many entries are kept.
  final int limit;

  /// Milliseconds of pause after which typing starts a new entry.
  final int groupDelay;
}

/// An undo stack whose entries group: typing runs into one entry until a
/// pause, a new word, or an edit of another kind. Record the state after
/// each edit; [undo] and [redo] return the state to show. Edits of one
/// `group` within `groupDelay` join one entry; without a group an edit is
/// its own entry.
final class UndoStack<State> {
  UndoStack(State initial, {this._options}) : _entries = [initial];

  final UndoStackOptions Function()? _options;
  List<State> _entries;
  int _index = 0;
  // The kind and time of the last edit that can take more into its entry.
  ({String group, int time})? _open;

  UndoStackOptions get _settings => _options?.call() ?? const UndoStackOptions();

  /// Records the state after an edit.
  void record(State state, {String? group, int? time}) {
    final now = time ?? DateTime.now().millisecondsSinceEpoch;
    final settings = _settings;
    _entries = _entries.sublist(0, _index + 1);
    final open = _open;
    final joins = group != null && open != null && open.group == group && now - open.time < settings.groupDelay;
    if (joins) {
      _entries[_index] = state;
    } else {
      _entries.add(state);
      if (_entries.length > settings.limit + 1) _entries.removeAt(0);
      _index = _entries.length - 1;
    }
    _open = group != null ? (group: group, time: now) : null;
  }

  /// Ends the open group, so the next edit starts an entry, like after a
  /// caret jump.
  void seal() => _open = null;

  /// Steps back, and returns the state to show, or null at the first entry.
  State? undo() {
    _open = null;
    if (_index == 0) return null;
    return _entries[--_index];
  }

  /// Steps forward again, and returns the state to show, or null at the last
  /// entry.
  State? redo() {
    _open = null;
    if (_index == _entries.length - 1) return null;
    return _entries[++_index];
  }

  bool get canUndo => _index > 0;
  bool get canRedo => _index < _entries.length - 1;

  /// Rewrites every entry without adding one.
  void map(State Function(State state) update) => _entries = [for (final e in _entries) update(e)];

  /// Starts over from [state], like after a value from outside.
  void reset(State state) {
    _entries = [state];
    _index = 0;
    _open = null;
  }
}
