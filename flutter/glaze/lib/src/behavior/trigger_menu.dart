// The mentions menu's behavior: UI SDK's TriggerMenu (docs
// `trigger-menu.md`), the part Glaze implements. A trigger counts at the line
// start or after whitespace; the query is the text from the trigger to the
// caret; a static list is filtered (contains, case and accents ignored), a
// loader is asked (the newest query wins); the first candidate is
// highlighted and arrows loop; a space, Escape or the caret leaving the match
// closes it, and a dismissed match stays closed until its trigger is deleted.
// It opens only for the user's own edit, never for a caret move or an app write.
// Pure Dart over rill; the matching is the ported `trigger_match.dart`.
//
// An empty list keeps the menu open when asked (`showEmpty`), as UI SDK's
// empty part does; a loader's failure counts as no answer.
//
// Left out against UI SDK: commands with arguments, `after`, a shortcut that
// reopens the menu, the loader's 150ms debounce (a loader is asked on every
// query; the newest answer wins) and its AbortSignal (Dart futures cannot be
// canceled; an older answer is dropped).
import 'dart:async' show unawaited;

import 'package:rill/rill.dart';

import 'mentions.dart';
import 'token_editing.dart' show editRegion;
import 'trigger_match.dart';
import 'typeahead.dart' show normalize;

/// What choosing a candidate asks of the composer: replace [start]..[end] of
/// the text with a token for [item].
final class TriggerChoice {
  const TriggerChoice({required this.trigger, required this.item, required this.start, required this.end});
  final GlazeTrigger trigger;
  final TriggerCandidate item;
  final int start;
  final int end;
}

/// The trigger menu's state (reactive): feed it the text and the caret with
/// [update]; read [open], [items], [loading] and [highlighted]; move with
/// [move] and choose with [choose].
final class TriggerMenuController {
  TriggerMenuController({required this._triggers, this._showEmpty}) {
    open;
  }

  final Readable<List<GlazeTrigger>> _triggers;

  // Whether the menu stays open with no matches, to say so (UI SDK: it does
  // while an empty part is rendered, and closes otherwise).
  final Readable<bool>? _showEmpty;

  final Signal<TriggerMatch?> _match = signal(null, name: 'triggerMenu.match');
  final Signal<int> _rule = signal(-1, name: 'triggerMenu.rule');
  final Signal<bool> _dismissedNow = signal(false, name: 'triggerMenu.dismissed');
  final Signal<List<TriggerCandidate>> _items = signal(const [], name: 'triggerMenu.items');
  final Signal<bool> _loading = signal(false, name: 'triggerMenu.loading');
  final Signal<int?> _highlighted = signal(null, name: 'triggerMenu.highlighted');
  final Signal<int> _reveal = signal(0, name: 'triggerMenu.reveal');

  List<DismissedMatch> _dismissed = const [];
  String _lastText = '';
  int _requests = 0;
  bool _disposed = false;

  /// The trigger and the text after it, up to the caret, or null (reactive).
  /// Set while the menu is dismissed too.
  Readable<TriggerMatch?> get match => _match;

  /// The text after the trigger (reactive); empty without a match.
  late final Computed<String> query = computed(() => _match.value?.query ?? '', name: 'triggerMenu.query');

  /// The trigger of the match (reactive), or null.
  late final Computed<GlazeTrigger?> trigger = computed(() {
    final i = _rule.value;
    final list = _triggers.value;
    return i >= 0 && i < list.length && _match.value != null ? list[i] : null;
  }, name: 'triggerMenu.trigger');

  /// The candidates to show (reactive): a static list filtered by the query,
  /// or the loader's last answer.
  Readable<List<TriggerCandidate>> get items => _items;

  /// A loader is answering (reactive).
  Readable<bool> get loading => _loading;

  /// The highlighted candidate's index (reactive), or null with no candidates.
  Readable<int?> get highlighted => _highlighted;

  /// A counter (reactive) that rises when the highlighted row should be
  /// scrolled into view: a keyboard move and a new list's first highlight,
  /// never a pointer over a row.
  Readable<int> get reveal => _reveal;

  /// The menu is open (reactive): there is a match, it was not dismissed, and
  /// there are candidates, a loader is answering, or the menu says there are
  /// none (`showEmpty`).
  late final Computed<bool> open = computed(
    () =>
        _match.value != null &&
        !_dismissedNow.value &&
        (_items.value.isNotEmpty || _loading.value || (_showEmpty?.value ?? false)),
    name: 'triggerMenu.open',
  );

  /// The menu is open and has nothing to list: no candidate, no load running
  /// (reactive).
  late final Computed<bool> empty = computed(
    () => open.value && _items.value.isEmpty && !_loading.value,
    name: 'triggerMenu.empty',
  );

  /// The highlighted candidate (reactive), or null.
  late final Computed<TriggerCandidate?> highlightedItem = computed(() {
    final i = _highlighted.value;
    final list = _items.value;
    return i != null && i >= 0 && i < list.length ? list[i] : null;
  }, name: 'triggerMenu.highlightedItem');

  /// The text and the caret changed (or focus left: [caret] null or
  /// negative). Opens, narrows or closes the match.
  ///
  /// UI SDK's rule: the menu opens only for the user's own text [edited]
  /// (typing the trigger, typing or deleting inside a live match). A caret
  /// move, a selection change or a write the app made never opens it; a live
  /// match stays while the caret is in it and closes when it leaves. A
  /// dismissed match (Escape) stays closed through typing and caret moves
  /// until its trigger is deleted or a new trigger is typed.
  void update(String text, int? caret, {bool edited = false}) {
    final previous = _lastText;
    _lastText = text;
    final rules = [for (final t in _triggers.peek()) t.rule];
    final changed = previous != text;
    final region = changed ? editRegion(previous, text, caret: caret) : null;
    if (region != null && _dismissed.isNotEmpty) {
      _dismissed = [
        for (final d in _dismissed)
          ?mapDismissed(d, start: region.start, end: region.oldEnd, inserted: region.newEnd - region.start),
      ];
    }
    if (caret == null || caret < 0 || caret > text.length || rules.isEmpty) {
      _end();
      return;
    }
    final before = _match.peek();
    final from = caret - lookBehind(rules);
    final offset = from < 0 ? 0 : from;
    final found = findTriggerMatch(text.substring(offset, caret), offset, rules);
    if (found == null) {
      _end();
      return;
    }
    final match = found.match;
    final sameLevel = before != null && before.start == match.start && before.trigger == match.trigger;
    final touched = region != null && region.start <= match.end && region.newEnd >= match.start;
    if (!sameLevel && !(edited && touched)) {
      _end();
      return;
    }
    // A caret move inside the live match keeps it as it is.
    if (sameLevel && !changed) return;
    final isDismissed = _dismissed.any((d) => d.trigger == match.trigger && d.start == match.start);
    batch(() {
      _rule.value = found.rule;
      _match.value = match;
      _dismissedNow.value = isDismissed;
      if (!sameLevel) {
        _items.value = const [];
        _highlighted.value = null;
      }
    });
    if (before?.query == match.query && sameLevel) return;
    _load(_triggers.peek()[found.rule], match.query);
  }

  void _end() {
    _requests++;
    if (_match.peek() == null && !_loading.peek()) return;
    batch(() {
      _match.value = null;
      _rule.value = -1;
      _dismissedNow.value = false;
      _items.value = const [];
      _loading.value = false;
      _highlighted.value = null;
    });
  }

  void _load(GlazeTrigger trigger, String query) {
    final id = ++_requests;
    final loader = trigger.load;
    if (loader == null) {
      final needle = normalize(query);
      final all = trigger.items ?? const <TriggerCandidate>[];
      final shown = needle.isEmpty
          ? all
          : [
              for (final i in all)
                if (normalize(i.label).contains(needle)) i,
            ];
      _show(shown, fresh: true);
      return;
    }
    _loading.value = true;
    Future<List<TriggerCandidate>> asked;
    try {
      asked = loader(query);
    } on Object {
      _loading.value = false;
      return;
    }
    // Not an async body: the answer is a discrete event, and a newer query
    // (or the menu ending) has bumped `_requests` by then.
    unawaited(
      asked.then(
        (answer) {
          if (_disposed || id != _requests) return;
          batch(() {
            _loading.value = false;
            _show(answer, fresh: false);
          });
        },
        onError: (Object _) {
          if (_disposed || id != _requests) return;
          _loading.value = false;
        },
      ),
    );
  }

  // A new list: the first candidate is highlighted, unless the same one is
  // still there (a loader's answer for a longer query keeps the highlight).
  void _show(List<TriggerCandidate> list, {required bool fresh}) {
    batch(() {
      final kept = highlightedItem.peek();
      _items.value = List.unmodifiable(list);
      if (list.isEmpty) {
        _highlighted.value = null;
        return;
      }
      final i = kept == null ? -1 : list.indexWhere((c) => c.value == kept.value);
      _highlighted.value = fresh || i < 0 ? 0 : i;
      _reveal.value++;
    });
  }

  /// Moves the highlight by [delta], looping. Returns whether it moved.
  bool move(int delta) {
    final n = _items.peek().length;
    if (!open.peek() || n == 0) return false;
    final at = _highlighted.peek() ?? (delta > 0 ? -1 : 0);
    batch(() {
      _highlighted.value = ((at + delta) % n + n) % n;
      _reveal.value++;
    });
    return true;
  }

  /// Highlights [index] (a pointer over a row), or clears with null. The
  /// scroll position stays: only [move] and a new list reveal the row.
  void highlight(int? index) {
    if (!open.peek()) return;
    final n = _items.peek().length;
    _highlighted.value = index != null && index >= 0 && index < n ? index : null;
  }

  /// Escape: closes the menu and dismisses the match, so typing on does not
  /// reopen it. Returns whether it was open.
  bool dismiss() {
    final match = _match.peek();
    if (match == null || !open.peek()) return false;
    _dismissed = [..._dismissed, DismissedMatch(trigger: match.trigger, start: match.start, end: match.end)];
    _dismissedNow.value = true;
    return true;
  }

  /// The choice of [index] (default: the highlighted one), or null when
  /// nothing can be chosen. The composer replaces the range with a token; the
  /// next [update] closes the menu.
  TriggerChoice? choose([int? index]) {
    final match = _match.peek();
    final t = trigger.peek();
    final i = index ?? _highlighted.peek();
    final list = _items.peek();
    if (match == null || t == null || !open.peek() || i == null || i < 0 || i >= list.length) return null;
    return TriggerChoice(trigger: t, item: list[i], start: match.start, end: match.end);
  }

  /// Ends any load in flight.
  void dispose() {
    _disposed = true;
    _requests++;
  }
}
