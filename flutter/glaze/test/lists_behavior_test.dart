// The lists batch through its widgets: Tabs, Segmented control, Nav menu and
// Table report their change reasons and sources, can cancel, are listed in
// the agent registry, and the fluid hover ignores touch.
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

const _tabs = [
  GlazeTab(value: 'general', label: 'General'),
  GlazeTab(value: 'sync', label: 'Sync'),
  GlazeTab(value: 'about', label: 'About'),
];

const _segments = [
  GlazeSegment(value: 'day', label: 'Day'),
  GlazeSegment(value: 'week', label: 'Week'),
  GlazeSegment(value: 'year', label: 'Year'),
];

const _links = <GlazeNavEntry<String>>[
  GlazeNavItem(value: 'now', label: 'Now'),
  GlazeNavItem(value: 'nodes', label: 'Nodes'),
  GlazeNavItem(value: 'devices', label: 'Devices'),
];

class _Node {
  const _Node(this.id, this.name, this.latency);
  final String id;
  final String name;
  final int latency;
}

const _nodes = [_Node('a', 'Tokyo', 42), _Node('b', 'Osaka', 18), _Node('c', 'Seoul', 90)];

final _columns = <GlazeTableColumn<_Node>>[
  GlazeTableColumn(id: 'name', label: 'Name', sortBy: (n) => n.name, cell: (context, n, _) => Text(n.name)),
  GlazeTableColumn(
    id: 'latency',
    label: 'Latency',
    width: 90,
    sortBy: (n) => n.latency,
    cell: (context, n, _) => Text('${n.latency} ms'),
  ),
];

final _rows = signal<List<_Node>>(_nodes);

Finder _text(String label) => find.text(label).last;

void main() {
  tearDown(() {
    AgentRegistry.enabled = false;
    AgentRegistry.reset();
  });

  group('Tabs', () {
    Widget tabs({
      Signal<String?>? value,
      GlazeChangeCallback<String?, TabsChangeReason>? onValueChange,
      GlazeTabsVariant variant = GlazeTabsVariant.subtle,
    }) => SizedBox(
      width: 320,
      child: GlazeTabs<String>(
        items: _tabs,
        value: value,
        defaultValue: 'general',
        onValueChange: (next, d) {
          onValueChange?.call(next, d);
          // The app's own write: a controlled value is never written by the component.
          if (!d.canceled) value?.value = next;
        },
        variant: variant,
        semanticLabel: 'Settings',
        panel: (context, v) => Text('Panel $v'),
      ),
    );

    testWidgets('a press reports item-press; Enter on a focused tab reports item-press from the keyboard', (
      tester,
    ) async {
      final seen = <(String?, TabsChangeReason, ChangeSource)>[];
      await pumpGlaze(
        tester,
        tabs(onValueChange: (next, d) => seen.add((next, d.reason, d.source))),
        size: const Size(320, 110),
      );
      await tester.tap(_text('Sync'));
      await tester.pump(const Duration(milliseconds: 300));
      expect(seen, [('sync', TabsChangeReason.itemPress, ChangeSource.touch)]);
      expect(find.text('Panel sync'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(seen.last, ('about', TabsChangeReason.itemPress, ChangeSource.keyboard));
    });

    testWidgets('automatic activation reports list-navigation for arrows', (tester) async {
      final seen = <(String?, TabsChangeReason)>[];
      await pumpGlaze(
        tester,
        tabs(variant: GlazeTabsVariant.underline, onValueChange: (next, d) => seen.add((next, d.reason))),
        size: const Size(320, 110),
      );
      await tester.tap(_text('General'));
      await tester.pump();
      seen.clear();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(seen, [('sync', TabsChangeReason.listNavigation)]);
    });

    testWidgets('onValueChange can cancel: the tab and its panel stay', (tester) async {
      final value = signal<String?>('general');
      await pumpGlaze(
        tester,
        tabs(value: value, onValueChange: (next, d) => d.cancel()),
        size: const Size(320, 110),
      );
      await tester.tap(_text('Sync'));
      await tester.pump(const Duration(milliseconds: 300));
      expect(value.value, 'general');
      expect(find.text('Panel general'), findsOneWidget);
    });

    testWidgets('an agent lists the tabs and selects one through the funnel', (tester) async {
      AgentRegistry.enabled = true;
      final seen = <(TabsChangeReason, ChangeSource)>[];
      await pumpGlaze(
        tester,
        tabs(onValueChange: (next, d) => seen.add((d.reason, d.source))),
        size: const Size(320, 110),
      );
      final target = AgentRegistry.find('tabs', label: 'Settings').single;
      expect([for (final a in target.actions) a.id], ['select']);
      target.call('select', {'label': 'About'});
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Panel about'), findsOneWidget);
      expect(seen, [(TabsChangeReason.imperative, ChangeSource.agent)]);
      expect(() => target.call('select', {'label': 'Nope'}), throwsA(isA<AgentCallError>()));
    });

    testWidgets('RawTabs: a second consumer with data and builders only', (tester) async {
      final value = signal<String?>('x');
      await pumpGlaze(
        tester,
        RawTabs<String>(
          items: const [TabsItem('x', 'X'), TabsItem('y', 'Y')],
          value: value,
          onValueChange: (next, _) => value.value = next,
          tabBuilder: (context, tab) =>
              Reactive(builder: (context) => Text('${tab.value}${tab.state.selected.value ? '*' : ''}')),
          builder: (context, parts) => Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              parts.roving(parts.list(Row(mainAxisSize: MainAxisSize.min, children: [parts.tab(0), parts.tab(1)]))),
              parts.panel((context, v) => Text('panel $v')),
            ],
          ),
        ),
        size: const Size(200, 80),
      );
      expect(find.text('x*'), findsOneWidget);
      await tester.tap(find.text('y'));
      await tester.pump();
      expect(value.value, 'y');
      expect(find.text('panel y'), findsOneWidget);
    });
  });

  group('Segmented control', () {
    Widget control({
      Signal<String?>? value,
      GlazeChangeCallback<String?, SegmentedControlChangeReason>? onValueChange,
    }) => GlazeSegmentedControl<String>(
      segments: _segments,
      value: value,
      defaultValue: 'day',
      onValueChange: (next, d) {
        onValueChange?.call(next, d);
        // The app's own write: a controlled value is never written by the component.
        if (!d.canceled) value?.value = next;
      },
      semanticLabel: 'Range',
    );

    testWidgets('a press reports item-press, arrows report list-navigation, cancel keeps the value', (tester) async {
      final seen = <(String?, SegmentedControlChangeReason)>[];
      final value = signal<String?>('day');
      var cancel = false;
      await pumpGlaze(
        tester,
        control(
          value: value,
          onValueChange: (next, d) {
            seen.add((next, d.reason));
            if (cancel) d.cancel();
          },
        ),
        size: const Size(300, 60),
      );
      await tester.tap(_text('Week'));
      await tester.pump(const Duration(milliseconds: 300));
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(seen, [
        ('week', SegmentedControlChangeReason.itemPress),
        ('year', SegmentedControlChangeReason.listNavigation),
      ]);
      cancel = true;
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pump();
      expect(value.value, 'year');
    });

    testWidgets('an agent selects an item by label', (tester) async {
      AgentRegistry.enabled = true;
      final value = signal<String?>('day');
      final sources = <ChangeSource>[];
      await pumpGlaze(
        tester,
        control(value: value, onValueChange: (n, d) => sources.add(d.source)),
        size: const Size(300, 60),
      );
      final target = AgentRegistry.find('segmented-control', label: 'Range').single;
      target.call('select', {'label': 'Year'});
      expect(value.value, 'year');
      expect(sources, [ChangeSource.agent]);
    });
  });

  group('Nav menu', () {
    Widget nav(
      Signal<String?> route, {
      GlazeChangeCallback<String?, NavMenuChangeReason>? onValueChange,
      void Function(String, ChangeSource)? onActivate,
    }) => SizedBox(
      width: 220,
      child: GlazeNavMenu<String>(
        items: _links,
        value: route,
        onValueChange: (next, d) {
          onValueChange?.call(next, d);
          // The app's own write: a controlled value is never written by the component.
          if (!d.canceled) route.value = next;
        },
        onActivate: onActivate,
        semanticLabel: 'Primary',
      ),
    );

    testWidgets('a press reports link-press and activates; the current link only activates; Enter is keyboard', (
      tester,
    ) async {
      final route = signal<String?>('now');
      final changes = <(String?, NavMenuChangeReason)>[];
      final activations = <(String, ChangeSource)>[];
      await pumpGlaze(
        tester,
        nav(
          route,
          onValueChange: (next, d) => changes.add((next, d.reason)),
          onActivate: (v, s) => activations.add((v, s)),
        ),
        size: const Size(260, 160),
      );
      await tester.tap(_text('Nodes'));
      await tester.pump();
      expect(route.value, 'nodes');
      expect(changes, [('nodes', NavMenuChangeReason.linkPress)]);
      await tester.tap(_text('Nodes'));
      await tester.pump();
      expect(changes, hasLength(1));
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(route.value, 'devices');
      expect(activations, [
        ('nodes', ChangeSource.touch),
        ('nodes', ChangeSource.touch),
        ('devices', ChangeSource.keyboard),
      ]);
    });

    testWidgets('cancel keeps the route; an agent navigates by label', (tester) async {
      AgentRegistry.enabled = true;
      final route = signal<String?>('now');
      var cancel = true;
      final seen = <ChangeSource>[];
      await pumpGlaze(
        tester,
        nav(
          route,
          onValueChange: (next, d) {
            seen.add(d.source);
            if (cancel) d.cancel();
          },
        ),
        size: const Size(260, 160),
      );
      final target = AgentRegistry.find('nav-menu', label: 'Primary').single;
      target.call('navigate', {'label': 'Devices'});
      expect(route.value, 'now');
      cancel = false;
      target.call('navigate', {'label': 'Devices'});
      expect(route.value, 'devices');
      expect(seen, [ChangeSource.agent, ChangeSource.agent]);
    });
  });

  group('Table', () {
    Widget table({
      Signal<GlazeTableSort?>? sort,
      GlazeChangeCallback<GlazeTableSort?, TableChangeReason>? onSortChange,
      TableSelectionMode mode = TableSelectionMode.none,
      Signal<Set<String>>? selection,
      GlazeChangeCallback<Set<String>, TableChangeReason>? onSelectionChange,
    }) => SizedBox(
      width: 440,
      height: 190,
      child: GlazeTable<_Node, String>(
        columns: _columns,
        rows: _rows,
        rowKey: (n) => n.id,
        sort: sort,
        onSortChange: sort == null && onSortChange == null
            ? null
            : (next, d) {
                onSortChange?.call(next, d);
                if (!d.canceled) sort?.value = next;
              },
        selectionMode: mode,
        selection: selection,
        onSelectionChange: selection == null && onSelectionChange == null
            ? null
            : (next, d) {
                onSelectionChange?.call(next, d);
                if (!d.canceled) selection?.value = next;
              },
        semanticLabel: 'Nodes',
      ),
    );

    List<String> order(WidgetTester tester) {
      final names = ['Tokyo', 'Osaka', 'Seoul'];
      final found = [for (final n in names) (n, tester.getTopLeft(find.text(n)).dy)];
      found.sort((a, b) => a.$2.compareTo(b.$2));
      return [for (final f in found) f.$1];
    }

    testWidgets('a header press reports header-press and may be canceled', (tester) async {
      final sort = signal<GlazeTableSort?>(null);
      final seen = <(GlazeTableSort?, TableChangeReason)>[];
      var cancel = false;
      await pumpGlaze(
        tester,
        table(
          sort: sort,
          onSortChange: (next, d) {
            seen.add((next, d.reason));
            if (cancel) d.cancel();
          },
        ),
        size: const Size(460, 210),
      );
      await tester.tap(find.text('Latency'));
      await tester.pump();
      expect(seen, [(const GlazeTableSort('latency'), TableChangeReason.headerPress)]);
      expect(order(tester), ['Osaka', 'Tokyo', 'Seoul']);
      cancel = true;
      await tester.tap(find.text('Latency'));
      await tester.pump();
      expect(sort.value, const GlazeTableSort('latency'), reason: 'canceled');
    });

    testWidgets('single selection: a click selects, the callback runs before the write, cancel keeps it', (
      tester,
    ) async {
      final selection = signal<Set<String>>(<String>{});
      final seen = <(Set<String>, TableChangeReason)>[];
      var cancel = false;
      await pumpGlaze(
        tester,
        table(
          mode: TableSelectionMode.single,
          selection: selection,
          onSelectionChange: (next, d) {
            seen.add((next, d.reason));
            if (cancel) d.cancel();
          },
        ),
        size: const Size(460, 210),
      );
      await tester.tap(find.text('Osaka'));
      await tester.pump();
      expect(selection.value, {'b'});
      expect(seen.single.$1, {'b'});
      expect(seen.single.$2, TableChangeReason.rowPress);
      cancel = true;
      await tester.tap(find.text('Seoul'));
      await tester.pump();
      expect(selection.value, {'b'});
    });

    testWidgets('multiple selection: clicks toggle, Ctrl+A selects all, Ctrl+A selects all', (tester) async {
      final selection = signal<Set<String>>(<String>{});
      await pumpGlaze(
        tester,
        table(mode: TableSelectionMode.multiple, selection: selection),
        size: const Size(460, 210),
      );
      await tester.tap(find.text('Tokyo'));
      await tester.tap(find.text('Seoul'));
      await tester.pump();
      expect(selection.value, {'a', 'c'});
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.controlLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyA);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.controlLeft);
      await tester.pump();
      expect(selection.value, {'a', 'b', 'c'});
    });

    testWidgets('without a selection mode a click selects nothing', (tester) async {
      final selection = signal<Set<String>>(<String>{});
      await pumpGlaze(tester, table(selection: selection), size: const Size(460, 210));
      await tester.tap(find.text('Osaka'));
      await tester.pump();
      expect(selection.value, isEmpty);
    });

    testWidgets('an agent sorts and selects through the funnels', (tester) async {
      AgentRegistry.enabled = true;
      final sort = signal<GlazeTableSort?>(null);
      final selection = signal<Set<String>>(<String>{});
      final sources = <ChangeSource>[];
      await pumpGlaze(
        tester,
        table(
          sort: sort,
          selection: selection,
          mode: TableSelectionMode.multiple,
          onSortChange: (n, d) => sources.add(d.source),
          onSelectionChange: (n, d) => sources.add(d.source),
        ),
        size: const Size(460, 210),
      );
      final target = AgentRegistry.find('table', label: 'Nodes').single;
      expect([for (final a in target.actions) a.id], ['sort', 'select', 'clear']);
      target.call('sort', {'column': 'Latency', 'direction': 'descending'});
      target.call('select', {'row': 'b'});
      await tester.pump();
      expect(sort.value, const GlazeTableSort('latency', descending: true));
      expect(selection.value, {'b'});
      expect(order(tester), ['Seoul', 'Tokyo', 'Osaka']);
      target.call('clear');
      expect(selection.value, isEmpty);
      expect(sources, everyElement(ChangeSource.agent));
    });
  });

  testWidgets('the fluid hover lights for a mouse and ignores touch', (tester) async {
    await pumpGlaze(
      tester,
      SizedBox(
        width: 200,
        height: 100,
        child: GlazeFluidHover(
          highlight: const GlazeFluidLook(color: Color(0xFF888888), radius: 4),
          child: Column(
            children: [
              for (var i = 0; i < 2; i++) GlazeFluidItem(index: i, child: const SizedBox(height: 40, width: 200)),
            ],
          ),
        ),
      ),
      size: const Size(240, 140),
    );
    final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
    final second = tester.getCenter(find.byType(GlazeFluidItem).last);
    // A hover that arrives as a touch pointer (an emulated or platform-made one).
    await tester.sendEventToBinding(PointerAddedEvent(position: second, kind: PointerDeviceKind.touch, device: 7));
    await tester.sendEventToBinding(PointerHoverEvent(position: second, kind: PointerDeviceKind.touch, device: 7));
    await tester.pump();
    expect(hover.lit.peek(), isNull, reason: 'touch lights nothing');
    await tester.sendEventToBinding(PointerRemovedEvent(position: second, kind: PointerDeviceKind.touch, device: 7));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    addTearDown(mouse.removePointer);
    await mouse.addPointer(location: second);
    await tester.pump();
    expect(hover.lit.peek(), 1);
  });
}
