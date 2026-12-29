// The list controllers without a widget: Tabs, Segmented control, Nav menu
// and Table (value, route, sort and selection through their funnels, Tab
// stop, activation, agent actions).
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

void main() {
  group('TabsController', () {
    late Signal<String?> value;
    late List<(String?, TabsChangeReason, ChangeSource)> log;
    late Signal<bool> betaOff;

    TabsController<String> make({
      TabsActivation activation = TabsActivation.automatic,
      GlazeChangeCallback<String?, TabsChangeReason>? onChange,
      Signal<String?>? signalOverride,
    }) {
      value = signalOverride ?? signal<String?>('a');
      log = [];
      betaOff = signal(true);
      return TabsController<String>(
        inputs: Readable.constant(
          TabsInputs<String>(
            items: [
              const TabsItem('a', 'Alpha'),
              TabsItem('b', 'Beta', disabled: betaOff),
              const TabsItem('c', 'Gamma'),
            ],
            value: value,
            activation: activation,
            // The app's own write: a controlled value is never written by the controller.
            onValueChange: (next, d) {
              (onChange ?? (n, d) => log.add((n, d.reason, d.source)))(next, d);
              if (!d.canceled) value.value = next;
            },
          ),
        ),
      );
    }

    test('press asks through the funnel with the item-press reason; an outside write is not reported', () {
      final c = make();
      expect(c.selected.peek(), 0);
      c.press(2, source: ChangeSource.touch);
      expect(value.peek(), 'c');
      expect(log, [('c', TabsChangeReason.itemPress, ChangeSource.touch)]);
      value.value = 'a';
      expect(log, hasLength(1));
      expect(c.selected.peek(), 0);
    });

    test('a disabled tab cannot be pressed; the Tab stop skips it', () {
      final c = make();
      expect(c.press(1), ChangeOutcome.canceled);
      expect(value.peek(), 'a');
      value.value = null;
      expect(c.tabStop.peek(), 0, reason: 'no selection: the first enabled tab');
      expect(c.order.step(0, 1), 2, reason: 'arrows skip the disabled tab');
    });

    test('automatic activation selects on move with list-navigation; manual does not', () {
      var c = make();
      c.moved(2);
      expect(log, [('c', TabsChangeReason.listNavigation, ChangeSource.keyboard)]);
      c = make(activation: TabsActivation.manual);
      c.moved(2);
      expect(log, isEmpty);
      expect(value.peek(), 'a');
    });

    test('cancel keeps the value, override writes another', () {
      final c = make(onChange: (next, d) => d.cancel());
      c.press(2);
      expect(value.peek(), 'a');
      // Uncontrolled: the funnel writes the override itself.
      final own = TabsController<String>(
        inputs: Readable.constant(
          TabsInputs<String>(
            items: const [TabsItem('a', 'Alpha'), TabsItem('c', 'Gamma')],
            onValueChange: (next, d) => d.override('a'),
          ),
        ),
        initial: 'a',
      );
      expect(own.press(1), ChangeOutcome.overridden);
      expect(own.selectedItem.peek()?.value, 'a');
    });

    test('its own value is seeded and used while no signal is given', () {
      final own = TabsController<String>(
        inputs: Readable.constant(const TabsInputs<String>(items: [TabsItem('a', 'Alpha'), TabsItem('b', 'Beta')])),
        initial: 'b',
      );
      expect(own.selected.peek(), 1);
      own.press(0);
      expect(own.selectedItem.peek()?.value, 'a');
    });

    test('agent select by label: through the funnel with source agent; unknown and disabled throw', () {
      final c = make();
      final select = TabsController.agentActions<String>().single;
      select.invoke(c, const AgentCall({'label': 'Gamma'}));
      expect(log, [('c', TabsChangeReason.imperative, ChangeSource.agent)]);
      expect(() => select.invoke(c, const AgentCall({'label': 'Beta'})), throwsA(isA<AgentCallError>()));
      expect(() => select.invoke(c, const AgentCall({'label': 'Nope'})), throwsA(isA<AgentCallError>()));
    });
  });

  group('SegmentedControlController', () {
    late Signal<String?> value;
    late Signal<bool> off;
    late List<(String?, SegmentedControlChangeReason, ChangeSource)> log;

    SegmentedControlController<String> make() {
      value = signal<String?>(null);
      off = signal(false);
      log = [];
      return SegmentedControlController<String>(
        inputs: Readable.constant(
          SegmentedControlInputs<String>(
            items: const [
              SegmentedItem('day', 'Day'),
              SegmentedItem('week', 'Week'),
              SegmentedItem('month', 'Month', disabled: true),
              SegmentedItem('year', 'Year'),
            ],
            value: value,
            disabled: off,
            onValueChange: (next, d) {
              log.add((next, d.reason, d.source));
              if (!d.canceled) value.value = next;
            },
          ),
        ),
      );
    }

    test('Tab stop: the checked item, else the first enabled one; none while disabled', () {
      final c = make();
      expect(c.tabStop.peek(), 0);
      value.value = 'year';
      expect(c.tabStop.peek(), 3);
      off.value = true;
      expect(c.tabStop.peek(), isNull);
    });

    test('moved checks with list-navigation, press with item-press; disabled ones do nothing', () {
      final c = make();
      c.moved(1);
      c.press(3, source: ChangeSource.touch);
      expect(log, [
        ('week', SegmentedControlChangeReason.listNavigation, ChangeSource.keyboard),
        ('year', SegmentedControlChangeReason.itemPress, ChangeSource.touch),
      ]);
      expect(c.press(2), ChangeOutcome.canceled);
      off.value = true;
      expect(c.press(0), ChangeOutcome.canceled);
      expect(value.peek(), 'year');
    });

    test('agent select by label', () {
      final c = make();
      final select = SegmentedControlController.agentActions<String>().single;
      select.invoke(c, const AgentCall({'label': 'Week'}));
      expect(log.single, ('week', SegmentedControlChangeReason.imperative, ChangeSource.agent));
      expect(() => select.invoke(c, const AgentCall({'label': 'Month'})), throwsA(isA<AgentCallError>()));
      off.value = true;
      expect(() => select.invoke(c, const AgentCall({'label': 'Day'})), throwsA(isA<AgentCallError>()));
    });
  });

  group('NavMenuController', () {
    late Signal<String?> route;
    late List<(String?, NavMenuChangeReason)> changes;
    late List<(String, ChangeSource)> activations;

    NavMenuController<String> make({String? initial = 'a'}) {
      route = signal<String?>(initial);
      changes = [];
      activations = [];
      return NavMenuController<String>(
        inputs: Readable.constant(
          NavMenuInputs<String>(
            links: const [NavMenuLink('a', 'Alpha'), NavMenuLink('b', 'Beta'), NavMenuLink('c', 'Gamma')],
            value: route,
            onValueChange: (next, d) {
              changes.add((next, d.reason));
              route.value = next;
            },
            onActivate: (v, s) => activations.add((v, s)),
          ),
        ),
      );
    }

    test('a press asks with link-press; the current link is no change but is still an activation', () {
      final c = make();
      c.press(1);
      expect(route.peek(), 'b');
      expect(changes, [('b', NavMenuChangeReason.linkPress)]);
      c.press(1);
      expect(changes, hasLength(1));
      expect(activations, [('b', ChangeSource.mouse), ('b', ChangeSource.mouse)]);
    });

    test('cancel keeps the route but the activation is still reported', () {
      route = signal<String?>('a');
      final seen = <String>[];
      final c = NavMenuController<String>(
        inputs: Readable.constant(
          NavMenuInputs<String>(
            links: const [NavMenuLink('a', 'Alpha'), NavMenuLink('b', 'Beta')],
            value: route,
            onValueChange: (next, d) => d.cancel(),
            onActivate: (v, s) => seen.add(v),
          ),
        ),
      );
      c.press(1);
      expect(route.peek(), 'a');
      expect(seen, ['b']);
    });

    test('Tab stop: the route, else the first link', () {
      var c = make();
      expect(c.tabStop.peek(), 0);
      route.value = 'c';
      expect(c.tabStop.peek(), 2);
      c = make(initial: null);
      expect(c.route.peek(), isNull);
      expect(c.tabStop.peek(), 0);
    });

    test('agent navigate by label reports the agent source and the imperative reason', () {
      final c = make();
      final navigate = NavMenuController.agentActions<String>().single;
      navigate.invoke(c, const AgentCall({'label': 'Gamma'}));
      expect(changes.single, ('c', NavMenuChangeReason.imperative));
      expect(activations.single, ('c', ChangeSource.agent));
      expect(() => navigate.invoke(c, const AgentCall({'label': 'Nope'})), throwsA(isA<AgentCallError>()));
    });
  });

  group('TableController', () {
    const rows = [('a', 'Tokyo', 42), ('b', 'Osaka', 18), ('c', 'Seoul', 42), ('d', 'Sydney', 130)];
    late Signal<TableSort?> sort;
    late Signal<Set<String>> selection;
    late List<(TableSort?, TableChangeReason, ChangeSource)> sorts;
    late List<(Set<String>, TableChangeReason)> selections;
    late TableColumnSpec<(String, String, int)> nameColumn;

    TableController<(String, String, int), String> make({TableSelectionMode mode = TableSelectionMode.multiple}) {
      sort = signal<TableSort?>(null);
      selection = signal<Set<String>>(<String>{});
      sorts = [];
      selections = [];
      nameColumn = TableColumnSpec(id: 'name', label: 'Name', sortBy: (r) => r.$2);
      return TableController<(String, String, int), String>(
        inputs: Readable.constant(
          TableInputs<(String, String, int), String>(
            columns: [
              nameColumn,
              TableColumnSpec(id: 'latency', label: 'Latency', sortBy: (r) => r.$3),
              const TableColumnSpec(id: 'note', label: 'Note'),
            ],
            rows: Readable.constant(rows),
            rowKey: (r) => r.$1,
            sort: sort,
            onSortChange: (next, d) {
              sorts.add((next, d.reason, d.source));
              sort.value = next;
            },
            selectionMode: mode,
            selection: selection,
            onSelectionChange: (next, d) {
              selections.add((next, d.reason));
              selection.value = next;
            },
          ),
        ),
      );
    }

    test('header presses cycle ascending, descending, ascending and report header-press', () {
      final c = make();
      c.pressHeader('name');
      c.pressHeader('name');
      c.pressHeader('name');
      c.pressHeader('latency', source: ChangeSource.touch);
      expect(sort.peek(), const TableSort('latency'));
      expect(
        [for (final s in sorts) s.$1],
        [
          const TableSort('name'),
          const TableSort('name', descending: true),
          const TableSort('name'),
          const TableSort('latency'),
        ],
      );
      expect(sorts.every((s) => s.$2 == TableChangeReason.headerPress), isTrue);
      expect(sorts.last.$3, ChangeSource.touch);
      expect(c.pressHeader('note'), ChangeOutcome.canceled, reason: 'not sortable');
    });

    test('sorted is stable and follows the sort; an outside write is not reported', () {
      final c = make();
      sort.value = const TableSort('latency');
      expect([for (final r in c.sorted.peek()) r.$1], ['b', 'a', 'c', 'd']);
      sort.value = const TableSort('latency', descending: true);
      expect([for (final r in c.sorted.peek()) r.$1], ['d', 'a', 'c', 'b']);
      expect(sorts, isEmpty);
      expect(c.order.peek(), {'d': 0, 'a': 1, 'c': 2, 'b': 3});
    });

    test('single mode selects one row and replaces it; a second press on it clears nothing', () {
      final c = make(mode: TableSelectionMode.single);
      c.pressRow('a');
      c.pressRow('c');
      expect(selection.peek(), {'c'});
      expect([for (final s in selections) s.$2], [TableChangeReason.rowPress, TableChangeReason.rowPress]);
    });

    test('multiple mode toggles, Shift extends a range in display order, select all toggles', () {
      final c = make();
      c.pressRow('b');
      c.pressRow('d');
      expect(selection.peek(), {'b', 'd'});
      c.pressRow('d');
      expect(selection.peek(), {'b'});
      c.pressRow('b');
      expect(selection.peek(), isEmpty);
      c.pressRow('b');
      c.pressRow('d', shift: true);
      expect(selection.peek(), {'b', 'c', 'd'}, reason: 'the range runs in display order from the anchor');
      c.selectAll();
      expect(selection.peek(), {'a', 'b', 'c', 'd'});
      expect(selections.last.$2, TableChangeReason.listNavigation);
      c.selectAll();
      expect(selection.peek(), isEmpty);
    });

    test('rows are not selectable by default; a cancel keeps the selection', () {
      var c = make(mode: TableSelectionMode.none);
      c.pressRow('a');
      expect(selection.peek(), isEmpty);
      expect(selections, isEmpty);
      c = TableController<(String, String, int), String>(
        inputs: Readable.constant(
          TableInputs<(String, String, int), String>(
            columns: const [],
            rows: Readable.constant(rows),
            rowKey: (r) => r.$1,
            selectionMode: TableSelectionMode.multiple,
            selection: selection,
            onSelectionChange: (next, d) => d.cancel(),
          ),
        ),
      );
      c.pressRow('a');
      expect(selection.peek(), isEmpty);
    });

    test('agent actions: sort by label and direction, select by key, clear', () {
      final c = make();
      final actions = {for (final a in TableController.agentActions<(String, String, int), String>()) a.id: a};
      actions['sort']!.invoke(c, const AgentCall({'column': 'Latency', 'direction': 'descending'}));
      expect(sort.peek(), const TableSort('latency', descending: true));
      expect(sorts.single.$2, TableChangeReason.imperative);
      expect(sorts.single.$3, ChangeSource.agent);
      expect(() => actions['sort']!.invoke(c, const AgentCall({'column': 'Note'})), throwsA(isA<AgentCallError>()));
      expect(() => actions['sort']!.invoke(c, const AgentCall({'column': 'Nope'})), throwsA(isA<AgentCallError>()));
      expect(actions['clear']!.enabled!(c), isFalse);
      actions['select']!.invoke(c, const AgentCall({'row': 'a'}));
      actions['select']!.invoke(c, const AgentCall({'row': 'c'}));
      expect(selection.peek(), {'a', 'c'});
      expect(() => actions['select']!.invoke(c, const AgentCall({'row': 'zzz'})), throwsA(isA<AgentCallError>()));
      expect(actions['clear']!.enabled!(c), isTrue);
      actions['clear']!.invoke(c, const AgentCall({}));
      expect(selection.peek(), isEmpty);
      final none = make(mode: TableSelectionMode.none);
      expect(actions['select']!.enabled!(none), isFalse);
    });
  });
}
