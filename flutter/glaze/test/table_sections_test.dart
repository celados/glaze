// GlazeTable's desktop extensions: sections (fold, counts, per-section sort,
// a limit with "show all", keyboard over headers), the row state cells read,
// row actions on a scrim, column priority, the end inset, the context menu
// and a single controlled selection that follows the keyboard.
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

class Exit {
  const Exit(this.id, this.name, this.provider, this.latency);
  final String id;
  final String name;
  final String provider;
  final int latency;
}

const exits = [
  Exit('a1', 'Tokyo', 'Alpha', 80),
  Exit('b1', 'Seoul', 'Beta', 40),
  Exit('a2', 'Osaka', 'Alpha', 20),
  Exit('b2', 'Taipei', 'Beta', 60),
  Exit('a3', 'Nagoya', 'Alpha', 50),
];

final builds = <String, int>{};

Object _provider(Exit e) => e.provider;
String _label(Object s) => 'Via $s';

final columns = <GlazeTableColumn<Exit>>[
  GlazeTableColumn(
    id: 'name',
    label: 'Name',
    minWidth: 120,
    priority: 2,
    sortBy: (e) => e.name,
    cell: (context, e, state) {
      builds[e.id] = (builds[e.id] ?? 0) + 1;
      return Row(
        spacing: 4,
        children: [
          Flexible(child: Text(e.name)),
          // A leaf that follows the row's state without rebuilding the row.
          Reactive(builder: (context) => Text(state.lit.value ? '•' : '', key: ValueKey('lit-${e.id}'))),
        ],
      );
    },
  ),
  GlazeTableColumn(
    id: 'latency',
    label: 'Latency',
    width: 90,
    priority: 1,
    align: GlazeTableAlign.end,
    sortBy: (e) => e.latency,
    cell: (context, e, _) => Text('${e.latency} ms'),
  ),
  GlazeTableColumn(id: 'provider', label: 'Provider', width: 100, cell: (context, e, _) => Text(e.provider)),
];

final sectioned = GlazeTableSections<Exit>(of: _provider, label: _label);

Widget table(
  Readable<List<Exit>> rows, {
  GlazeTableSections<Exit>? sections,
  Readable<GlazeTableSort?>? sort,
  void Function(Exit)? onRowPressed,
  GlazeTableCellBuilder<Exit>? actions,
  void Function(Exit, Offset)? onRowContextMenu,
  TableSelectionMode selectionMode = TableSelectionMode.none,
  Readable<Set<String>>? selection,
  GlazeChangeCallback<Set<String>, TableChangeReason>? onSelectionChange,
  bool selectionFollowsFocus = false,
  bool deselectOnPress = false,
  Readable<double>? endInset,
  double width = 440,
  double height = 300,
}) => SizedBox(
  width: width,
  height: height,
  child: GlazeTable<Exit, String>(
    columns: columns,
    rows: rows,
    rowKey: (e) => e.id,
    sort: sort,
    sections: sections,
    onRowPressed: onRowPressed,
    actions: actions,
    onRowContextMenu: onRowContextMenu,
    selectionMode: selectionMode,
    selection: selection,
    onSelectionChange: onSelectionChange,
    selectionFollowsFocus: selectionFollowsFocus,
    deselectOnPress: deselectOnPress,
    endInset: endInset,
    semanticLabel: 'Exits',
  ),
);

/// Visible texts top to bottom among [texts].
List<String> order(WidgetTester tester, Iterable<String> texts) {
  final found = <(double, String)>[
    for (final t in texts)
      if (find.text(t).evaluate().isNotEmpty) (tester.getTopLeft(find.text(t)).dy, t),
  ];
  found.sort((a, b) => a.$1.compareTo(b.$1));
  return [for (final f in found) f.$2];
}

Future<TestGesture> hoverOn(WidgetTester tester, Finder f) async {
  final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
  addTearDown(mouse.removePointer);
  await mouse.addPointer(location: tester.getCenter(f));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  return mouse;
}

const names = ['Via Alpha', 'Via Beta', 'Tokyo', 'Seoul', 'Osaka', 'Taipei', 'Nagoya'];

String? focusedText(WidgetTester tester) {
  final ctx = FocusManager.instance.primaryFocus?.context;
  if (ctx == null) return null;
  final texts = find.descendant(of: find.byWidget(ctx.widget), matching: find.byType(Text)).evaluate();
  return texts.isEmpty ? null : (texts.first.widget as Text).data;
}

void main() {
  setUp(builds.clear);

  group('sections', () {
    testWidgets('a header per section with its count; rows sort inside it, sections keep their place', (tester) async {
      final sort = signal<GlazeTableSort?>(null);
      await pumpGlaze(
        tester,
        table(signal(exits), sections: sectioned, sort: sort),
        size: const Size(460, 320),
      );
      expect(order(tester, names), ['Via Alpha', 'Tokyo', 'Osaka', 'Nagoya', 'Via Beta', 'Seoul', 'Taipei']);
      expect(find.text('3'), findsOneWidget);
      expect(find.text('2'), findsOneWidget);
      sort.value = const GlazeTableSort('latency');
      await tester.pump();
      expect(order(tester, names), ['Via Alpha', 'Osaka', 'Nagoya', 'Tokyo', 'Via Beta', 'Seoul', 'Taipei']);
      sort.value = const GlazeTableSort('latency', descending: true);
      await tester.pump();
      expect(order(tester, names), ['Via Alpha', 'Tokyo', 'Nagoya', 'Osaka', 'Via Beta', 'Taipei', 'Seoul']);
    });

    testWidgets('an explicit order puts listed sections first', (tester) async {
      final s = GlazeTableSections<Exit>(of: _provider, label: _label, order: const ['Beta']);
      await pumpGlaze(tester, table(signal(exits), sections: s), size: const Size(460, 320));
      expect(order(tester, names).first, 'Via Beta');
    });

    testWidgets('a header click folds and unfolds its section; the header lights like a row', (tester) async {
      await pumpGlaze(tester, table(signal(exits), sections: sectioned), size: const Size(460, 320));
      await tester.tap(find.text('Via Alpha'));
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Tokyo'), findsNothing);
      expect(order(tester, names), ['Via Alpha', 'Via Beta', 'Seoul', 'Taipei']);
      final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
      await hoverOn(tester, find.text('Via Beta'));
      expect(hover.lit.peek(), 1, reason: 'the header is line 1 now');
      await tester.tap(find.text('Via Alpha'));
      await tester.pump();
      expect(find.text('Tokyo'), findsOneWidget);
    });

    testWidgets('controlled folding asks onCollapsedChange with sectionPress and shows the source', (tester) async {
      final collapsed = signal<Set<Object>>({'Beta'});
      final seen = <(Set<Object>, TableChangeReason)>[];
      final s = GlazeTableSections<Exit>(
        of: _provider,
        label: _label,
        collapsed: collapsed,
        onCollapsedChange: (next, d) {
          seen.add((next, d.reason));
          collapsed.value = next;
        },
      );
      await pumpGlaze(tester, table(signal(exits), sections: s), size: const Size(460, 320));
      expect(find.text('Seoul'), findsNothing);
      await tester.tap(find.text('Via Beta'));
      await tester.pump();
      expect(seen.single.$1, isEmpty);
      expect(seen.single.$2, TableChangeReason.sectionPress);
      expect(find.text('Seoul'), findsOneWidget);
      collapsed.value = {'Alpha'};
      await tester.pump();
      expect(find.text('Tokyo'), findsNothing);
    });

    testWidgets('keyboard: arrows cross headers and rows, Left folds, Right unfolds, Left on a row goes up', (
      tester,
    ) async {
      GlazeModality.reset();
      await pumpGlaze(
        tester,
        table(signal(exits), sections: sectioned, onRowPressed: (_) {}),
        size: const Size(460, 320),
      );
      // Two sortable headers, then the body's one stop: the first header line.
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      await tester.pump();
      expect(focusedText(tester), 'Via Alpha');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(focusedText(tester), 'Tokyo');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.pump();
      expect(focusedText(tester), 'Via Alpha', reason: 'Left on a row goes to its header');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.pump();
      expect(find.text('Tokyo'), findsNothing, reason: 'Left on an open header folds');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(focusedText(tester), 'Via Beta', reason: 'a folded section is one line');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pump();
      expect(find.text('Tokyo'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pump();
      expect(focusedText(tester), 'Taipei');
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pump();
      expect(focusedText(tester), 'Via Alpha');
      // Enter on a header folds too.
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(find.text('Tokyo'), findsNothing);
    });

    testWidgets('a read-only table roves over headers only', (tester) async {
      GlazeModality.reset();
      await pumpGlaze(tester, table(signal(exits), sections: sectioned), size: const Size(460, 320));
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(focusedText(tester), 'Via Beta');
    });

    testWidgets('a limit shows the first rows and a "show all" line that reveals the rest', (tester) async {
      GlazeModality.reset();
      final s = GlazeTableSections<Exit>(
        of: _provider,
        label: _label,
        limit: 2,
        moreLabel: (hidden, count) => 'All $count ($hidden more)',
      );
      await pumpGlaze(
        tester,
        table(signal(exits), sections: s, onRowPressed: (_) {}),
        size: const Size(460, 320),
      );
      expect(order(tester, [...names, 'All 3 (1 more)']), [
        'Via Alpha',
        'Tokyo',
        'Osaka',
        'All 3 (1 more)',
        'Via Beta',
        'Seoul',
        'Taipei',
      ]);
      // From the keyboard: Enter on the line puts focus on the row it revealed.
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      }
      await tester.pump();
      expect(focusedText(tester), 'All 3 (1 more)');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      await tester.pump();
      expect(find.text('Nagoya'), findsOneWidget);
      expect(focusedText(tester), 'Nagoya');
    });

    for (final keyboard in [false, true]) {
      testWidgets('show all focuses the first revealed read-only row (keyboard: $keyboard)', (tester) async {
        GlazeModality.reset();
        final sections = GlazeTableSections<Exit>(of: _provider, label: _label, limit: 1);
        await pumpGlaze(tester, table(signal(exits), sections: sections), size: const Size(460, 320));
        if (keyboard) {
          for (var i = 0; i < 3; i++) {
            await tester.sendKeyEvent(LogicalKeyboardKey.tab);
          }
          await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
          await tester.pump();
          expect(focusedText(tester), 'Show all 3');
          await tester.sendKeyEvent(LogicalKeyboardKey.enter);
        } else {
          final mouse = await hoverOn(tester, find.text('Show all 3'));
          await mouse.down(tester.getCenter(find.text('Show all 3')));
          await mouse.up();
        }
        await tester.pumpAndSettle();
        expect(focusedText(tester), 'Osaka');
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.pump();
        expect(focusedText(tester), 'Via Beta');
      });
    }

    testWidgets('a selected row is never hidden by the limit', (tester) async {
      final s = GlazeTableSections<Exit>(of: _provider, label: _label, limit: 2);
      final selection = signal<Set<String>>({'a3'});
      await pumpGlaze(
        tester,
        table(signal(exits), sections: s, selectionMode: TableSelectionMode.single, selection: selection),
        size: const Size(460, 320),
      );
      expect(find.text('Nagoya'), findsOneWidget);
      expect(find.text('Show all 3'), findsNothing);
      selection.value = {'b1'};
      await tester.pump();
      expect(find.text('Nagoya'), findsNothing);
      expect(find.text('Show all 3'), findsOneWidget);
    });

    testWidgets('a long sectioned list is lazy; End and Up reach rows that were not built', (tester) async {
      GlazeModality.reset();
      final many = [for (var i = 0; i < 150; i++) Exit('e$i', 'Exit $i', 'P${i ~/ 50}', i)];
      await pumpGlaze(
        tester,
        table(signal(many), sections: sectioned, onRowPressed: (_) {}, height: 200),
        size: const Size(460, 210),
      );
      expect(find.text('Exit 149'), findsNothing);
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pump();
      await tester.pump();
      expect(focusedText(tester), 'Exit 149');
      // In view: inside the table's box.
      final box = tester.getRect(find.byType(GlazeTable<Exit, String>));
      final row = tester.getRect(find.text('Exit 149'));
      expect(box.contains(row.center), isTrue);
      for (var i = 0; i < 50; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
        await tester.pump();
      }
      expect(focusedText(tester), 'Via P2', reason: '50 rows up and the header above them');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.pump();
      await tester.pump();
      expect(focusedText(tester), 'Exit 99');
      expect(box.contains(tester.getRect(find.text('Exit 99')).center), isTrue);
    });
  });

  group('row state', () {
    testWidgets('a cell reads the row state in a leaf: hover changes it without rebuilding the row', (tester) async {
      await pumpGlaze(tester, table(signal(exits)), size: const Size(460, 320));
      expect(builds, {'a1': 1, 'b1': 1, 'a2': 1, 'b2': 1, 'a3': 1});
      expect(find.text('•'), findsNothing);
      final mouse = await hoverOn(tester, find.text('Seoul'));
      expect((tester.widget(find.byKey(const ValueKey('lit-b1'))) as Text).data, '•');
      await mouse.moveTo(tester.getCenter(find.text('Osaka')));
      await tester.pump();
      expect((tester.widget(find.byKey(const ValueKey('lit-b1'))) as Text).data, '');
      expect((tester.widget(find.byKey(const ValueKey('lit-a2'))) as Text).data, '•');
      expect(builds, {'a1': 1, 'b1': 1, 'a2': 1, 'b2': 1, 'a3': 1});
    });
  });

  group('actions', () {
    Widget action(String label, void Function() onPressed) =>
        GlazeButton(label: label, variant: GlazeButtonVariant.secondary, onPressed: onPressed);

    // The effective opacity: every Opacity above the label.
    double opacityOf(WidgetTester tester, String label) => [
      for (final e in find.ancestor(of: find.text(label), matching: find.byType(Opacity)).evaluate())
        (e.widget as Opacity).opacity,
    ].fold(1.0, (a, b) => a * b);

    testWidgets('hidden at rest, shown while the row is lit; a press is theirs, not the row\'s', (tester) async {
      final pressed = <String>[];
      final used = <String>[];
      await pumpGlaze(
        tester,
        table(
          signal(exits),
          onRowPressed: (e) => pressed.add(e.id),
          actions: (context, e, _) => action('Use ${e.name}', () => used.add(e.id)),
        ),
        size: const Size(460, 320),
      );
      expect(opacityOf(tester, 'Use Seoul'), 0);
      await hoverOn(tester, find.text('Seoul'));
      expect(opacityOf(tester, 'Use Seoul'), 1);
      expect(opacityOf(tester, 'Use Tokyo'), 0);
      await tester.tap(find.text('Use Seoul'));
      await tester.pump();
      expect(used, ['b1']);
      expect(pressed, isEmpty);
      // A long press on the action still is not the row's.
      final g = await tester.startGesture(tester.getCenter(find.text('Use Seoul')));
      await tester.pump(const Duration(milliseconds: 400));
      await g.up();
      await tester.pump();
      expect(used, ['b1', 'b1']);
      expect(pressed, isEmpty);
      // The row itself still presses.
      await tester.tap(find.text('Seoul'));
      await tester.pump();
      expect(pressed, ['b1']);
      await tester.pump(const Duration(milliseconds: 300));
    });

    testWidgets('take no column width: the last column keeps its place', (tester) async {
      await pumpGlaze(tester, table(signal(exits)), size: const Size(460, 320));
      final before = tester.getTopLeft(find.text('Beta').first);
      await pumpGlaze(
        tester,
        table(signal(exits), actions: (context, e, _) => action('Use', () {})),
        size: const Size(460, 320),
      );
      expect(tester.getTopLeft(find.text('Beta').first), before);
    });

    testWidgets('Tab from the focused row reaches its actions and shows them; other rows\' are skipped', (
      tester,
    ) async {
      GlazeModality.reset();
      final used = <String>[];
      await pumpGlaze(
        tester,
        table(
          signal(exits),
          onRowPressed: (_) {},
          actions: (context, e, _) => action('Use ${e.name}', () => used.add(e.id)),
        ),
        size: const Size(460, 320),
      );
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(focusedText(tester), 'Seoul');
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump(const Duration(milliseconds: 300));
      expect(focusedText(tester), 'Use Seoul');
      expect(opacityOf(tester, 'Use Seoul'), 1);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(used, ['b1']);
      // Next Tab leaves the table (wraps to the first header), not into
      // another row's actions.
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      expect(focusedText(tester), 'Name');
    });

    testWidgets('rest is quiet: no frames scheduled once the reveal has settled', (tester) async {
      await pumpGlaze(
        tester,
        table(signal(exits), onRowPressed: (_) {}, actions: (context, e, _) => action('Use', () {})),
        size: const Size(460, 320),
      );
      final mouse = await hoverOn(tester, find.text('Seoul'));
      await mouse.moveTo(const Offset(-10, -10));
      await tester.pumpAndSettle();
      expect(tester.binding.hasScheduledFrame, isFalse);
    });
  });

  group('columns', () {
    testWidgets('a narrow table hides the lowest priority first; the name column stays', (tester) async {
      final width = signal(440.0);
      final rows = signal(exits);
      await pumpGlaze(
        tester,
        Reactive(builder: (context) => table(rows, width: width.value)),
        size: const Size(460, 320),
      );
      expect(find.text('Provider'), findsOneWidget);
      expect(find.text('Latency'), findsOneWidget);
      width.value = 300; // 120 + 90 + 100 > 300: Provider (priority 0) goes.
      await tester.pump();
      expect(find.text('Provider'), findsNothing);
      expect(find.text('Latency'), findsOneWidget);
      width.value = 180; // then Latency (priority 1).
      await tester.pump();
      expect(find.text('Latency'), findsNothing);
      expect(find.text('Tokyo'), findsOneWidget);
      width.value = 80; // the last column never hides; it truncates.
      await tester.pump();
      expect(find.text('Name'), findsOneWidget);
      expect(tester.takeException(), isNull);
      width.value = 440;
      await tester.pump();
      expect(find.text('Provider'), findsOneWidget);
    });

    testWidgets('a resize that keeps the same columns does not rebuild cells', (tester) async {
      final width = signal(440.0);
      final rows = signal(exits);
      await pumpGlaze(
        tester,
        Reactive(builder: (context) => table(rows, width: width.value)),
        size: const Size(460, 320),
      );
      expect(builds['a1'], 1);
      width.value = 400;
      await tester.pump();
      width.value = 360;
      await tester.pump();
      expect(builds['a1'], 1);
    });

    testWidgets('endInset narrows the rows frame by frame and hides columns that no longer fit', (tester) async {
      final inset = signal(0.0);
      await pumpGlaze(tester, table(signal(exits), endInset: inset), size: const Size(460, 320));
      final full = tester.getTopRight(find.text('Provider')).dx;
      inset.value = 40;
      await tester.pump();
      expect(tester.getTopRight(find.text('Provider')).dx, lessThan(full));
      expect(builds['a1'], 1, reason: 'an inset that keeps the columns only lays out');
      inset.value = 200;
      await tester.pump();
      expect(find.text('Provider'), findsNothing);
    });
  });

  group('context menu', () {
    testWidgets('a secondary click and Shift+F10 report the row and a global position', (tester) async {
      GlazeModality.reset();
      final seen = <(String, Offset)>[];
      await pumpGlaze(
        tester,
        table(signal(exits), onRowContextMenu: (e, at) => seen.add((e.id, at))),
        size: const Size(460, 320),
      );
      final at = tester.getCenter(find.text('Seoul'));
      await tester.tapAt(at, buttons: kSecondaryButton);
      await tester.pump();
      expect(seen, [('b1', at)]);
      // Rows with a context menu take focus.
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shift);
      await tester.sendKeyEvent(LogicalKeyboardKey.f10);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shift);
      await tester.pump();
      expect(seen.length, 2);
      expect(seen.last.$1, 'a1');
      await tester.pump(const Duration(milliseconds: 300));
    });
  });

  group('inspector selection', () {
    testWidgets('single, controlled: the selected row carries accent (light), is the Tab stop, follows the arrows', (
      tester,
    ) async {
      GlazeModality.reset();
      final selection = signal<Set<String>>({'b1'});
      final seen = <TableChangeReason>[];
      await pumpGlaze(
        tester,
        table(
          signal(exits),
          selectionMode: TableSelectionMode.single,
          selection: selection,
          selectionFollowsFocus: true,
          onSelectionChange: (next, d) {
            seen.add(d.reason);
            selection.value = next;
          },
        ),
        size: const Size(460, 320),
      );
      for (var i = 0; i < 3; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      }
      await tester.pump();
      expect(focusedText(tester), 'Seoul', reason: 'Tab lands on the selected row');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(selection.value, {'a2'});
      expect(seen, [TableChangeReason.listNavigation]);
      // The app moves it: the table follows, no callback.
      selection.value = {'a3'};
      await tester.pump();
      expect(seen.length, 1);
      final row = find.ancestor(of: find.text('Nagoya'), matching: find.byType(DecoratedBox)).first;
      final t = GlazeThemeData(mode: GlazeMode.light);
      expect(
        (tester.widget<DecoratedBox>(row).decoration as BoxDecoration).color,
        Color.alphaBlend(t.colors.hover, t.colors.accent),
      );
      expect(
        GlazeTable.selectedFillOf(GlazeThemeData(mode: GlazeMode.dark)),
        GlazeThemeData(mode: GlazeMode.dark).colors.active,
      );
    });
  });

  testWidgets('deselectOnPress: pressing the inspected row closes it, another row moves it', (tester) async {
    final selection = signal<Set<String>>({});
    final pressed = <String>[];
    await pumpGlaze(
      tester,
      table(
        signal(exits),
        selectionMode: TableSelectionMode.single,
        selection: selection,
        onSelectionChange: (next, _) => selection.value = next,
        deselectOnPress: true,
        onRowPressed: (e) => pressed.add(e.id),
      ),
      size: const Size(460, 320),
    );
    await tester.tap(find.text('Seoul'));
    await tester.pump();
    expect(selection.value, {'b1'});
    await tester.tap(find.text('Osaka'));
    await tester.pump();
    expect(selection.value, {'a2'});
    await tester.tap(find.text('Osaka'));
    await tester.pump();
    expect(selection.value, isEmpty);
    expect(pressed, ['b1', 'a2', 'a2']);
    await tester.pump(const Duration(milliseconds: 300));
  });

  for (final mode in modes) {
    testWidgets('sections with a limit and a lit row\'s actions (${mode.name})', (tester) async {
      final s = GlazeTableSections<Exit>(
        of: _provider,
        label: _label,
        limit: 2,
        defaultCollapsed: const {'Beta'},
        trailing: (context, section) => Text(section == 'Alpha' ? 'in use' : ''),
      );
      await pumpGlaze(
        tester,
        table(
          signal(exits),
          sections: s,
          onRowPressed: (_) {},
          selectionMode: TableSelectionMode.single,
          selection: signal({'a2'}),
          actions: (context, e, _) =>
              GlazeButton(label: 'Use', variant: GlazeButtonVariant.secondary, onPressed: () {}),
          height: 220,
        ),
        mode: mode,
        size: const Size(460, 230),
      );
      await hoverOn(tester, find.text('Tokyo'));
      await expectGolden(tester, 'table/sections-${mode.name}');
    });
  }
}
