// Ported from vercel-labs/ui (UI SDK) packages/core/src/foundation/selection/
// listbox-range.ts and selection-model.ts, commit
// b4dbe88209ecf4dc555225f630268095f510ad49 (0.1.0-beta.13), Apache-2.0; see
// NOTICE. Changes: generic keys instead of strings; the
// model reads a Readable and writes through a callback instead of a
// primitive's store; instead of a store subscription that resets the anchor
// after an outside write, the anchor is derived: it holds only while the
// selection still has the members it had when the anchor was set. Every
// operation is one rill batch, so the selection and its anchor commit
// together.

import 'package:rill/rill.dart';

/// Where Shift ranges start, and what they add to.
final class RangeAnchor<K> {
  const RangeAnchor(this.key, this.base);
  final K key;
  final List<K> base;
}

/// The keys from [from] to [to] in list order, both included, in either
/// direction.
List<K> keysBetween<K>(List<K> order, K from, K to) {
  final start = order.indexOf(from);
  final end = order.indexOf(to);
  if (start == -1 || end == -1) return <K>[];
  return order.sublist(start < end ? start : end, (start < end ? end : start) + 1);
}

/// The selection a Shift range makes: the anchor's base, unless the range
/// replaces the selection, plus every key between the anchor and [to] that
/// can be chosen. Extending a range again replaces the range, not the base,
/// like a file manager.
List<K> rangeSelection<K>(
  List<K> order,
  RangeAnchor<K> anchor,
  K to, {
  required bool additive,
  required bool Function(K key) selectable,
}) {
  final range = keysBetween(order, anchor.key, to).where(selectable);
  final base = additive ? anchor.base : <K>[];
  final kept = base.toSet();
  return [...base, ...range.where((k) => !kept.contains(k))];
}

/// The selection with [key] added at the end, or removed when it is there.
List<K> toggledKeys<K>(List<K> selected, K key) => selected.contains(key)
    ? [
        for (final k in selected)
          if (k != key) k,
      ]
    : [...selected, key];

/// Every key that can be chosen, or none once they all are (Ctrl+A pressed
/// twice). Keys that cannot be chosen keep whatever state they had.
List<K> allToggled<K>(List<K> selected, List<K> selectable) {
  final current = selected.toSet();
  if (selectable.isNotEmpty && selectable.every(current.contains)) {
    final removed = selectable.toSet();
    return [
      for (final k in selected)
        if (!removed.contains(k)) k,
    ];
  }
  return [...selected, ...selectable.where((k) => !current.contains(k))];
}

/// Whether two key lists hold the same keys in the same order.
bool isSameKeys<K>(List<K> a, List<K> b) {
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

bool _sameMembers<K>(List<K> a, List<K> b) {
  final members = b.toSet();
  return a.length == b.length && a.every(members.contains);
}

/// Asks for a new selection; returns whether exactly it was written (only
/// then does the anchor move: a cancelled, overridden or superseded change
/// moves none).
typedef SelectionSetter<K, W> = bool Function(List<K> next, W why);

final class _Anchor<K> {
  const _Anchor(this.range, this.at);
  final RangeAnchor<K> range;

  /// The selection when the anchor was set.
  final List<K> at;
}

/// The selection rules of a listbox (UI SDK `createSelection`): [choose]
/// selects one item, [toggle] adds or removes one (Ctrl+click, Space),
/// [extend] selects a Shift range from the anchor, [toggleAll] is Ctrl+A.
/// Every choice without Shift moves the anchor. A selection set from outside
/// starts ranges over. In single mode, [toggle] unselects the selected item,
/// and [extend] and [toggleAll] choose.
///
/// [W] is what a change carries to the setter (a reason and a source).
final class SelectionModel<K, W> {
  SelectionModel({
    required this._selection,
    required this._set,
    required this._order,
    bool Function()? multiple,
    bool Function(K key)? selectable,
  }) : _multiple = multiple ?? _no,
       _selectable = selectable ?? _yes;

  static bool _no() => false;
  static bool _yes(Object? _) => true;

  final Readable<List<K>> _selection;
  final SelectionSetter<K, W> _set;
  final List<K> Function() _order;
  final bool Function() _multiple;
  final bool Function(K key) _selectable;
  final Signal<_Anchor<K>?> _anchor = signal<_Anchor<K>?>(null, name: 'selection.anchor');

  /// Where Shift ranges start and what they add to, or null. Derived: a
  /// selection written from outside with other members starts ranges over.
  late final Computed<RangeAnchor<K>?> anchorState = computed(() {
    final a = _anchor.value;
    if (a == null) return null;
    return _sameMembers(_selection.value, a.at) ? a.range : null;
  }, name: 'selection.anchorState');

  List<K> _keys() => _selection.peek();

  // [at] is the selection the anchor describes: what a change asked for, so a
  // read-only (controlled) selection the app has not followed yet carries no
  // anchor (it no longer matches), and one the app follows with exactly it
  // does.
  void _setAnchor(K key, List<K> base, {List<K>? at}) =>
      _anchor.value = _Anchor(RangeAnchor(key, base), [...at ?? _keys()]);

  /// Whether an item is selected.
  bool isSelected(K key) => _keys().contains(key);

  void _replace(K key, W why) {
    if (!_selectable(key)) return;
    batch(() {
      if (!isSameKeys(_keys(), [key]) && !_set([key], why)) return;
      _setAnchor(key, [key], at: [key]);
    });
  }

  void _toggleOne(K key, W why) {
    if (!_selectable(key)) return;
    batch(() {
      final next = toggledKeys(_keys(), key);
      if (!_set(next, why)) return;
      if (next.isEmpty) {
        _anchor.value = null;
      } else {
        _setAnchor(key, next, at: next);
      }
    });
  }

  /// Selects only this item, and starts the next range there.
  void choose(K key, W why) => _replace(key, why);

  /// Adds or removes one item, and starts the next range there. In single
  /// mode, selects it or clears it.
  void toggle(K key, W why) {
    if (_multiple()) return _toggleOne(key, why);
    if (!_selectable(key)) return;
    if (isSameKeys(_keys(), [key])) {
      _toggleOne(key, why);
    } else {
      _replace(key, why);
    }
  }

  /// Selects the range from the anchor to [key], keeping what was selected
  /// when the anchor was set. Without an anchor, the range starts at [from]
  /// (the item focus was on). `additive: false` drops what was selected
  /// before. In single mode, chooses [key].
  void extend(K key, W why, {K? from, bool hasFrom = false, bool additive = true}) {
    if (!_multiple()) return _replace(key, why);
    batch(() {
      final list = _order();
      var anchor = anchorState.peek();
      if (anchor == null || !list.contains(anchor.key)) {
        _setAnchor(hasFrom ? from as K : key, [..._keys()]);
        anchor = anchorState.peek()!;
      }
      final next = rangeSelection(list, anchor, key, additive: additive, selectable: _selectable);
      if (isSameKeys(next, _keys())) return;
      // The range is ours: the anchor stays, against the new selection.
      if (_set(next, why)) _anchor.value = _Anchor(anchor, [...next]);
    });
  }

  /// Selects every selectable item, or none once they all are (Ctrl+A). Only
  /// in multiple mode.
  void toggleAll(W why) {
    if (!_multiple()) return;
    batch(() {
      final next = allToggled(_keys(), _order().where(_selectable).toList());
      if (isSameKeys(next, _keys())) return;
      final anchor = anchorState.peek();
      if (_set(next, why) && anchor != null) _anchor.value = _Anchor(anchor, [...next]);
    });
  }

  /// The key ranges start from, if any (null also when there is none: see
  /// [hasAnchor]).
  K? get anchor => anchorState.peek()?.key;

  /// Whether there is an anchor.
  bool get hasAnchor => anchorState.peek() != null;

  /// Starts the next range at [key] without changing the selection (arrow
  /// keys that move focus but do not select). The range keeps what is
  /// selected now.
  void setAnchor(K key) => _setAnchor(key, [..._keys()]);

  /// Clears the anchor.
  void clearAnchor() => _anchor.value = null;
}
