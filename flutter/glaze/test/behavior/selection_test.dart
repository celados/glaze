// Ported from vercel-labs/ui (UI SDK) packages/core/test/listbox-range.test.ts
// and test/selection-anchor.test.ts, commit
// b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE. The
// model tests at the end are Glaze's (anchor derivation, one commit).
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

const _order = ['a', 'b', 'c', 'd', 'e', 'f'];
bool _everything(String _) => true;

void main() {
  group('listbox ranges', () {
    test('keys between two keys include both, in either direction', () {
      expect(keysBetween(_order, 'b', 'd'), ['b', 'c', 'd']);
      expect(keysBetween(_order, 'd', 'b'), ['b', 'c', 'd']);
      expect(keysBetween(_order, 'c', 'c'), ['c']);
    });

    test("keys that aren't in the list make no range", () {
      expect(keysBetween(_order, 'x', 'b'), isEmpty);
      expect(keysBetween(_order, 'b', 'x'), isEmpty);
    });

    test('a range that replaces the selection is only the range', () {
      const anchor = RangeAnchor('b', ['a', 'f']);
      expect(rangeSelection(_order, anchor, 'd', additive: false, selectable: _everything), ['b', 'c', 'd']);
    });

    test('a range that adds keeps the base first, in its order', () {
      const anchor = RangeAnchor('c', ['f', 'a']);
      expect(rangeSelection(_order, anchor, 'e', additive: true, selectable: _everything), ['f', 'a', 'c', 'd', 'e']);
    });

    test('extending again replaces the range, not the base, so a range can shrink', () {
      const anchor = RangeAnchor('b', ['f']);
      final wide = rangeSelection(_order, anchor, 'e', additive: true, selectable: _everything);
      final narrow = rangeSelection(_order, anchor, 'c', additive: true, selectable: _everything);
      expect(wide, ['f', 'b', 'c', 'd', 'e']);
      expect(narrow, ['f', 'b', 'c']);
    });

    test("a range skips keys that can't be chosen", () {
      const anchor = RangeAnchor('a', <String>[]);
      expect(rangeSelection(_order, anchor, 'd', additive: false, selectable: (k) => k != 'c'), ['a', 'b', 'd']);
    });

    test("a range from an anchor that can't be chosen starts after it", () {
      const anchor = RangeAnchor('a', <String>[]);
      expect(rangeSelection(_order, anchor, 'c', additive: false, selectable: (k) => k != 'a'), ['b', 'c']);
    });

    test('toggling adds a key at the end, or removes it', () {
      expect(toggledKeys(['a', 'c'], 'b'), ['a', 'c', 'b']);
      expect(toggledKeys(['a', 'c'], 'a'), ['c']);
    });

    test('toggling all selects every selectable key, then none of them', () {
      const selectable = ['a', 'b', 'd'];
      final all = allToggled(['d'], selectable);
      expect(all, ['d', 'a', 'b']);
      expect(allToggled(all, selectable), isEmpty);
    });

    test("toggling all leaves keys that can't be chosen as they were", () {
      expect(allToggled(['c', 'a', 'b', 'd'], ['a', 'b', 'd']), ['c']);
      expect(allToggled(['c'], ['a']), ['c', 'a']);
    });

    test('toggling all with nothing selectable changes nothing', () {
      expect(allToggled(['c'], <String>[]), ['c']);
    });

    test('key lists are the same only in the same order', () {
      expect(isSameKeys(['a', 'b'], ['a', 'b']), isTrue);
      expect(isSameKeys(['a', 'b'], ['b', 'a']), isFalse);
      expect(isSameKeys(['a'], ['a', 'b']), isFalse);
    });
  });

  // A model over a plain signal, as UI SDK's test builds one over a store.
  ({Signal<List<String>> store, SelectionModel<String, String> model, List<String> asked}) build({
    bool multiple = true,
    bool Function(List<String> next)? accept,
  }) {
    final store = signal<List<String>>([]);
    final asked = <String>[];
    final model = SelectionModel<String, String>(
      selection: store,
      set: (next, why) {
        asked.add(why);
        if (!(accept?.call(next) ?? true)) return false;
        store.value = next;
        return true;
      },
      order: () => const ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'],
      multiple: () => multiple,
    );
    return (store: store, model: model, asked: asked);
  }

  test('setAnchor starts the next range where focus is, keeping the selection', () {
    final (:store, :model, asked: _) = build();
    model.toggle('r1', 'item-press');
    model.setAnchor('r4');
    expect(model.anchor, 'r4');
    expect(store.value, ['r1']);
    model.extend('r5', 'item-press');
    expect(store.value, ['r1', 'r4', 'r5']);
    model.clearAnchor();
    expect(model.hasAnchor, isFalse);
  });

  group('model (Glaze)', () {
    test('a refused change moves no anchor', () {
      final (:store, :model, asked: _) = build(accept: (next) => !next.contains('r3'));
      model.choose('r1', 'press');
      model.choose('r3', 'press');
      expect(store.value, ['r1']);
      expect(model.anchor, 'r1');
    });

    test('a selection written from outside with other members starts ranges over', () {
      final (:store, :model, asked: _) = build();
      model.choose('r2', 'press');
      expect(model.anchor, 'r2');
      store.value = ['r5'];
      expect(model.hasAnchor, isFalse);
      model.extend('r6', 'press', from: 'r4', hasFrom: true);
      expect(store.value, ['r5', 'r4', 'r6']);
    });

    test('the same members in another order keep the anchor', () {
      final (:store, :model, asked: _) = build();
      model.toggle('r1', 'press');
      model.toggle('r2', 'press');
      store.value = ['r2', 'r1'];
      expect(model.anchor, 'r2');
    });

    test('the selection and its anchor commit together: no reader sees one without the other', () {
      final (:store, :model, asked: _) = build();
      final seen = <String>[];
      final stop = effect(() => '${store.value} ${model.anchorState.value?.key}', (v, _, _) {
        seen.add(v);
      });
      model.choose('r2', 'press');
      batch(() => model.choose('r4', 'press'));
      model.toggle('r6', 'press');
      expect(seen, ['[] null', '[r2] r2', '[r4] r4', '[r4, r6] r6']);
      stop();
    });

    test('single mode: toggle clears the chosen item, extend chooses', () {
      final (:store, :model, asked: _) = build(multiple: false);
      model.toggle('r2', 'press');
      expect(store.value, ['r2']);
      model.toggle('r2', 'press');
      expect(store.value, isEmpty);
      model.extend('r4', 'press');
      expect(store.value, ['r4']);
      model.toggleAll('keys');
      expect(store.value, ['r4']);
    });
  });
}
