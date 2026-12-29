// The waterfall controller without a widget. The "waterfall rows" cases are
// ported from vercel-labs/ui (UI SDK) packages/core/test/waterfall.test.ts,
// commit b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE
// (rows' level, place and expansion, the bar's label, a range of your own,
// the axis following the range, the visible rows, the controller). The rest
// is Glaze's: the funnels, the keyboard reducer of the treegrid, focus, agent
// actions.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

const items = <WaterfallSpan>[
  WaterfallSpan(
    value: 'page',
    label: 'GET /',
    start: 0,
    duration: 1000,
    children: [
      WaterfallSpan(value: 'css', label: 'GET /app.css', start: 100, duration: 200),
      WaterfallSpan(
        value: 'js',
        label: 'GET /app.js',
        start: 100,
        duration: 500,
        children: [WaterfallSpan(value: 'api', label: 'GET /api/user', start: 600, duration: 300)],
      ),
    ],
  ),
  WaterfallSpan(value: 'font', label: 'GET /font.woff2', start: 1000, duration: 1000),
];

typedef _Log = List<(Object, ChangeReason, ChangeSource)>;

class _Rig {
  _Rig({
    Set<String>? open,
    String? selected,
    int columns = 1,
    GlazeChangeCallback<String?, WaterfallValueReason>? onValue,
    GlazeChangeCallback<Set<String>, WaterfallExpandedReason>? onExpanded,
    Readable<TimeRange?>? range,
    int maxTicks = 5,
    String Function(WaterfallSpan, double, double)? barLabel,
  }) : expanded = signal<Set<String>>(open ?? <String>{}),
       value = signal<String?>(selected) {
    c = WaterfallController(
      inputs: Readable.constant(
        WaterfallInputs(
          items: items,
          value: value,
          // The app writes its own source in the callback, unless it canceled.
          onValueChange: (next, d) {
            if (onValue != null) {
              onValue(next, d);
            } else {
              log.add((next ?? '', d.reason, d.source));
            }
            if (!d.canceled) value.value = next;
          },
          expanded: expanded,
          onExpandedChange: (next, d) {
            if (onExpanded != null) {
              onExpanded(next, d);
            } else {
              log.add((next.toList(), d.reason, d.source));
            }
            if (!d.canceled) expanded.value = next;
          },
          range: range,
          columns: columns,
          maxTicks: maxTicks,
          barLabel: barLabel,
        ),
      ),
    );
  }

  final Signal<Set<String>> expanded;
  final Signal<String?> value;
  final _Log log = [];
  late final WaterfallController c;

  List<String> get shown => [for (final r in c.rows.peek()) r.value];
  WaterfallFocus? get tab => c.tabStop.peek();
  bool key(WaterfallKey k, String row, {int column = 0, bool control = false, bool rtl = false}) =>
      c.handleKey(k, row: row, column: column, control: control, rtl: rtl);
}

void main() {
  group('waterfall rows', () {
    test('rows carry their level, place among siblings, parent and index', () {
      final r = _Rig(open: {'page'});
      final rows = {for (final row in r.c.rows.peek()) row.value: row};
      expect(rows.keys, ['page', 'css', 'js', 'font']);
      expect([rows['page']!.level, rows['page']!.posInSet, rows['page']!.setSize], [1, 1, 2]);
      expect(rows['page']!.hasChildren, isTrue);
      expect([rows['js']!.level, rows['js']!.posInSet, rows['js']!.setSize], [2, 2, 2]);
      expect(rows['js']!.parent, 'page');
      expect(rows['css']!.hasChildren, isFalse);
      expect([for (final row in r.c.rows.peek()) row.index], [0, 1, 2, 3]);
      expect(r.c.isExpanded('page'), isTrue);
      expect(r.c.isExpanded('js'), isFalse);
      expect(r.c.isSelected('page'), isFalse);
    });

    test('spans start collapsed: only top-level rows show', () {
      expect(_Rig().shown, ['page', 'font']);
    });

    test('the bar names the span\'s start and duration, in a label of your own too', () {
      final api = items[0].children[1].children.single;
      expect(_Rig().c.barLabelOf(api), 'Starts at 600 ms, lasts 300 ms');
      expect(
        _Rig(barLabel: (s, start, duration) => '${s.label} ${start.toInt()} ${duration.toInt()}').c.barLabelOf(api),
        'GET /api/user 600 300',
      );
    });

    test('a range of your own moves every bar', () {
      final api = items[0].children[1].children.single;
      final r = _Rig(range: Readable.constant((500.0, 1000.0)));
      final p = r.c.placement(api);
      expect((p.start, p.size), (20.0, 60.0));
      expect(r.c.range.peek(), (500.0, 1000.0));
      expect(_Rig().c.range.peek(), (0.0, 2000.0), reason: 'without one: the earliest start to the latest end');
    });

    test('the axis follows a range changed in place', () {
      final range = signal<TimeRange?>((0.0, 1000.0));
      final r = _Rig(range: range, maxTicks: 3);
      expect([for (final t in r.c.ticks.peek()) t.time], [0, 500]);
      range.value = (0.0, 100.0);
      expect([for (final t in r.c.ticks.peek()) t.time], [0, 50]);
      range.value = null;
      expect(r.c.range.peek(), (0.0, 2000.0));
    });

    test('a bar outside the range is outside; a mark says where it sits', () {
      final r = _Rig(range: Readable.constant((500.0, 1000.0)));
      expect(r.c.outside(items[0].children[0]), isTrue, reason: 'css ends at 300');
      expect(r.c.outside(items[0].children[1].children.single), isFalse);
      final m = r.c.markState(750);
      expect((m.position, m.outside, m.label), (50.0, false, '0.75 sec'));
      expect(r.c.markState(100).outside, isTrue);
    });

    test('the visible rows follow the expanded spans', () {
      expect(
        [
          for (final row in visibleWaterfallRows(items, {'page', 'js'})) (row.item.value, row.level, row.index),
        ],
        [('page', 1, 0), ('css', 2, 1), ('js', 2, 2), ('api', 3, 3), ('font', 1, 4)],
      );
    });

    test('the controller expands, collapses and selects', () {
      final r = _Rig();
      expect(r.c.expandAll(), ChangeOutcome.committed);
      expect(r.expanded.peek(), {'page', 'js'});
      expect(r.c.setOpen('js', false), ChangeOutcome.committed);
      expect(r.c.isExpanded('js'), isFalse);
      expect(r.c.setOpen('css', false), ChangeOutcome.unchanged, reason: 'a span without children');
      expect(r.c.requestValue('api'), ChangeOutcome.committed);
      expect(r.value.peek(), 'api');
      expect(r.c.toggle('js'), ChangeOutcome.committed);
      expect(r.c.collapseAll(), ChangeOutcome.committed);
      expect(r.expanded.peek(), isEmpty);
    });
  });

  group('the funnels', () {
    test('a press selects through item-press with its source; an app write is not reported', () {
      final r = _Rig();
      r.c.pressRow('font', source: ChangeSource.touch);
      expect(r.value.peek(), 'font');
      expect(r.log, [('font', WaterfallValueReason.itemPress, ChangeSource.touch)]);
      r.value.value = 'page';
      r.expanded.value = {'page'};
      expect(r.log, hasLength(1));
      expect(r.c.value.peek(), 'page');
      expect(r.shown, ['page', 'css', 'js', 'font']);
    });

    test('cancel keeps the selection; override writes another (uncontrolled)', () {
      var r = _Rig(onValue: (_, d) => d.cancel());
      r.c.pressRow('font');
      expect(r.value.peek(), isNull);
      r = _Rig(onExpanded: (_, d) => d.cancel());
      expect(r.c.setOpen('page', true), ChangeOutcome.canceled);
      expect(r.expanded.peek(), isEmpty);
      // Uncontrolled: the funnel writes the override itself.
      final c = WaterfallController(
        inputs: Readable.constant(
          WaterfallInputs(
            items: items,
            onValueChange: (_, d) => d.override('page'),
            onExpandedChange: (next, d) => d.override({...next, 'js'}),
          ),
        ),
      );
      c.pressRow('font');
      expect(c.value.peek(), 'page');
      c.setOpen('page', true);
      expect(c.expanded.peek(), {'page', 'js'});
    });

    test('defaults seed the own state; a controlled value read-only never changes', () {
      final c = WaterfallController(
        inputs: Readable.constant(const WaterfallInputs(items: items)),
        initialValue: 'css',
        initialExpanded: {'page'},
      );
      expect(c.value.peek(), 'css');
      expect(c.expanded.peek(), {'page'});
      c.pressRow('font');
      expect(c.value.peek(), 'font');
      final fixed = signal<String?>('css');
      final asked = <String?>[];
      final k = WaterfallController(
        inputs: Readable.constant(
          WaterfallInputs(items: items, value: fixed, onValueChange: (next, _) => asked.add(next)),
        ),
      );
      expect(k.pressRow('font'), ChangeOutcome.committed, reason: 'asked and not canceled');
      expect(asked, ['font']);
      expect(fixed.peek(), 'css');
      expect(k.value.peek(), 'css');
    });

    test('expansion reasons: keys list-navigation, the indicator trigger-press, code imperative', () {
      final r = _Rig();
      r.key(WaterfallKey.arrowRight, 'page');
      r.c.pressIndicator('js', source: ChangeSource.mouse);
      r.c.setOpen('page', false);
      expect(
        [for (final e in r.log) (e.$2, e.$3)],
        [
          (WaterfallExpandedReason.listNavigation, ChangeSource.keyboard),
          (WaterfallExpandedReason.triggerPress, ChangeSource.mouse),
          (WaterfallExpandedReason.imperative, ChangeSource.programmatic),
        ],
      );
    });

    test('the indicator expands without selecting and focuses the row', () {
      final r = _Rig();
      r.c.pressIndicator('page');
      expect(r.expanded.peek(), {'page'});
      expect(r.value.peek(), isNull);
      expect(r.c.focus.peek(), ('page', 0));
    });

    test('unknown spans are not selected by a press', () {
      final r = _Rig();
      expect(r.c.pressRow('nope'), ChangeOutcome.unchanged);
      expect(r.log, isEmpty);
    });
  });

  group('keyboard (treegrid)', () {
    test('Down and Up move between rows, Home and End to the first and last', () {
      final r = _Rig();
      expect(r.key(WaterfallKey.arrowDown, 'page'), isTrue);
      expect(r.c.focus.peek(), ('font', 0));
      r.key(WaterfallKey.arrowDown, 'font');
      expect(r.c.focus.peek(), ('font', 0), reason: 'the last row stays');
      r.key(WaterfallKey.arrowUp, 'font');
      expect(r.c.focus.peek(), ('page', 0));
      r.key(WaterfallKey.end, 'page');
      expect(r.c.focus.peek(), ('font', 0));
      r.key(WaterfallKey.home, 'font');
      expect(r.c.focus.peek(), ('page', 0));
    });

    test('Page Down and Up move a page of rows, clamped', () {
      final r = _Rig(open: {'page', 'js'});
      r.c.handleKey(WaterfallKey.pageDown, row: 'page', pageSize: 3);
      expect(r.c.focus.peek(), ('api', 0));
      r.c.handleKey(WaterfallKey.pageDown, row: 'api', pageSize: 3);
      expect(r.c.focus.peek(), ('font', 0));
      r.c.handleKey(WaterfallKey.pageUp, row: 'font', pageSize: 99);
      expect(r.c.focus.peek(), ('page', 0));
    });

    test('Right expands a collapsed row, then moves into its cells', () {
      final r = _Rig(columns: 1);
      r.key(WaterfallKey.arrowRight, 'page');
      expect(r.expanded.peek(), {'page'});
      expect(r.c.focus.peek(), isNull, reason: 'the first Right only expands');
      r.key(WaterfallKey.arrowRight, 'page');
      expect(r.c.focus.peek(), ('page', 1));
      r.key(WaterfallKey.arrowRight, 'page', column: 1);
      expect(r.c.focus.peek(), ('page', 2));
      r.key(WaterfallKey.arrowRight, 'page', column: 2);
      expect(r.c.focus.peek(), ('page', 3));
      expect(r.key(WaterfallKey.arrowRight, 'page', column: 3), isTrue, reason: 'the last cell: consumed, stays');
      expect(r.c.focus.peek(), ('page', 3));
      expect(r.c.cellCount, 3);
    });

    test('Right on a leaf moves into its cells', () {
      final r = _Rig();
      r.key(WaterfallKey.arrowRight, 'font');
      expect(r.c.focus.peek(), ('font', 1));
    });

    test('Left moves back through the cells to the row, collapses it, then to the parent', () {
      final r = _Rig(open: {'page', 'js'});
      r.key(WaterfallKey.arrowLeft, 'api', column: 2);
      expect(r.c.focus.peek(), ('api', 1));
      r.key(WaterfallKey.arrowLeft, 'api', column: 1);
      expect(r.c.focus.peek(), ('api', 0));
      r.key(WaterfallKey.arrowLeft, 'api');
      expect(r.c.focus.peek(), ('js', 0), reason: 'a leaf goes to its parent');
      r.key(WaterfallKey.arrowLeft, 'js');
      expect(r.expanded.peek(), {'page'}, reason: 'an expanded row collapses');
      r.key(WaterfallKey.arrowLeft, 'js');
      expect(r.c.focus.peek(), ('page', 0));
      r.key(WaterfallKey.arrowLeft, 'page');
      expect(r.expanded.peek(), isEmpty);
      expect(r.key(WaterfallKey.arrowLeft, 'page'), isFalse, reason: 'a collapsed top-level row: nothing');
    });

    test('in right-to-left text Left and Right swap', () {
      final r = _Rig();
      r.key(WaterfallKey.arrowLeft, 'page', rtl: true);
      expect(r.expanded.peek(), {'page'});
      r.key(WaterfallKey.arrowRight, 'page', rtl: true);
      expect(r.expanded.peek(), isEmpty);
    });

    test('Down and Up in a cell keep its column; Home and End go to the row\'s ends, with Control the column\'s', () {
      final r = _Rig(open: {'page'});
      r.key(WaterfallKey.arrowDown, 'page', column: 2);
      expect(r.c.focus.peek(), ('css', 2));
      r.key(WaterfallKey.home, 'css', column: 2);
      expect(r.c.focus.peek(), ('css', 1));
      r.key(WaterfallKey.end, 'css', column: 1);
      expect(r.c.focus.peek(), ('css', 3));
      r.key(WaterfallKey.end, 'css', column: 3, control: true);
      expect(r.c.focus.peek(), ('font', 3), reason: 'Control+End: the last row, same column');
      r.key(WaterfallKey.home, 'font', column: 3, control: true);
      expect(r.c.focus.peek(), ('page', 3));
    });

    test('Enter and Space select the focused row; a typeahead query keeps Space', () {
      final r = _Rig();
      r.key(WaterfallKey.enter, 'font');
      expect(r.value.peek(), 'font');
      expect(r.log.last, ('font', WaterfallValueReason.itemPress, ChangeSource.keyboard));
      r.key(WaterfallKey.space, 'page');
      expect(r.value.peek(), 'page');
      expect(r.c.typeahead('g', row: 'page'), isTrue);
      r.key(WaterfallKey.space, 'font');
      expect(r.value.peek(), 'page', reason: 'Space continued the query ("g ")');
      r.c.dispose();
    });

    test('typing moves to the next row whose label starts with it', () {
      final r = _Rig(open: {'page', 'js'});
      expect(r.c.typeahead('g', row: 'page'), isTrue);
      expect(r.c.focus.peek(), ('css', 0), reason: 'the next row after the current one');
      r.c.dispose();
      final s = _Rig();
      expect(s.c.typeahead('z', row: 'page'), isFalse);
      s.c.dispose();
    });

    test('a key from a row that is not shown is not handled', () {
      final r = _Rig();
      expect(r.key(WaterfallKey.arrowDown, 'api'), isFalse);
    });

    test('Control with the arrows is not ours', () {
      final r = _Rig();
      expect(r.key(WaterfallKey.arrowDown, 'page', control: true), isFalse);
      expect(r.key(WaterfallKey.arrowRight, 'page', control: true), isFalse);
      expect(r.key(WaterfallKey.enter, 'page', control: true), isFalse);
    });
  });

  group('focus', () {
    test('one tab stop: the selected row, else the first, then wherever focus was last', () {
      final r = _Rig();
      expect(r.tab, ('page', 0));
      r.value.value = 'font';
      expect(r.tab, ('font', 0));
      r.c.noteFocus('page', 2);
      expect(r.tab, ('page', 2), reason: 'a focused cell keeps the tab stop');
      r.c.noteFocus('page', 0);
      r.value.value = null;
      expect(r.tab, ('page', 0));
    });

    test('a cell hidden by a collapse gives up the tab stop', () {
      final r = _Rig(open: {'page'});
      r.c.noteFocus('css', 2);
      expect(r.tab, ('css', 2));
      r.expanded.value = <String>{};
      expect(r.tab, ('page', 0));
    });

    test('a collapse that hides the focused row moves focus to the outermost collapsed span', () {
      final r = _Rig(open: {'page', 'js'});
      r.c.noteFocus('api', 2);
      expect(r.c.setOpen('page', false), ChangeOutcome.committed);
      expect(r.c.focus.peek(), ('page', 0));
      r.c.expandAll();
      r.c.noteFocus('api', 1);
      r.c.collapseAll();
      expect(r.c.focus.peek(), ('page', 0));
    });

    test('reveal opens the ancestors and focuses the row; a refused expansion does nothing', () {
      var r = _Rig();
      r.c.reveal('api');
      expect(r.expanded.peek(), {'page', 'js'});
      expect(r.c.focus.peek(), ('api', 0));
      r = _Rig(onExpanded: (_, d) => d.cancel());
      r.c.reveal('api');
      expect(r.c.focus.peek(), isNull);
      r.c.reveal('nope');
      expect(r.c.focus.peek(), isNull);
    });

    test('focus lands only on a known row; a column stays within the row', () {
      final r = _Rig();
      r.c.moveFocus('nope', 0);
      expect(r.c.focus.peek(), isNull);
      r.c.moveFocus('page', 99);
      expect(r.c.focus.peek(), ('page', 3));
    });
  });

  group('agents', () {
    test('select, expand, collapse, expand all, collapse all, through the funnels with source agent', () {
      final r = _Rig();
      final actions = {for (final a in WaterfallController.agentActions) a.id: a};
      expect(actions.keys, ['select', 'expand', 'collapse', 'expandAll', 'collapseAll']);
      actions['select']!.invoke(r.c, const AgentCall({'span': 'font'}));
      expect(r.value.peek(), 'font');
      expect(r.log.last, ('font', WaterfallValueReason.imperative, ChangeSource.agent));
      actions['expand']!.invoke(r.c, const AgentCall({'span': 'page'}));
      expect(r.expanded.peek(), {'page'});
      expect(r.log.last.$3, ChangeSource.agent);
      actions['expandAll']!.invoke(r.c, const AgentCall({}));
      expect(r.expanded.peek(), {'page', 'js'});
      actions['collapse']!.invoke(r.c, const AgentCall({'span': 'js'}));
      expect(r.expanded.peek(), {'page'});
      actions['collapseAll']!.invoke(r.c, const AgentCall({}));
      expect(r.expanded.peek(), isEmpty);
      expect(actions['collapse']!.enabled!(r.c), isFalse);
    });

    test('a call that cannot run is an error', () {
      final r = _Rig();
      final actions = {for (final a in WaterfallController.agentActions) a.id: a};
      expect(() => actions['select']!.invoke(r.c, const AgentCall({'span': 'nope'})), throwsA(isA<AgentCallError>()));
      expect(() => actions['expand']!.invoke(r.c, const AgentCall({'span': 'font'})), throwsA(isA<AgentCallError>()));
      expect(() => actions['expand']!.invoke(r.c, const AgentCall({})), throwsA(isA<AgentCallError>()));
      final target = AgentTarget.of(r.c, kind: 'waterfall', actions: WaterfallController.agentActions);
      expect(target.kind, 'waterfall');
      expect(() => target.call('select', const {}, ChangeSource.agent), throwsA(isA<AgentCallError>()));
      target.call('select', const {'span': 'page'}, ChangeSource.agent);
      expect(r.value.peek(), 'page');
    });
  });

  test('replacing the items keeps the controller: rows, tab stop and ticks follow', () {
    final inputs = signal(const WaterfallInputs(items: items));
    final c = WaterfallController(inputs: inputs);
    expect([for (final r in c.rows.peek()) r.value], ['page', 'font']);
    inputs.value = const WaterfallInputs(
      items: [WaterfallSpan(value: 'x', label: 'x', start: 5, duration: 10)],
    );
    expect([for (final r in c.rows.peek()) r.value], ['x']);
    expect(c.tabStop.peek(), ('x', 0));
    expect(c.range.peek(), (5.0, 15.0));
  });
}
