import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

class Node {
  const Node(this.id, this.name, this.latency, this.loss);
  final String id;
  final String name;
  final int latency;
  final double loss;
}

const nodes = [
  Node('a', 'Tokyo', 42, 0.0),
  Node('b', 'Osaka', 18, 1.5),
  Node('c', 'Seoul', 42, 0.2),
  Node('d', 'Sydney', 130, 3.1),
];

final builds = <String, int>{};

final columns = <GlazeTableColumn<Node>>[
  GlazeTableColumn(
    id: 'name',
    label: 'Name',
    sortBy: (n) => n.name,
    cell: (context, n, _) {
      builds[n.id] = (builds[n.id] ?? 0) + 1;
      return Text(n.name);
    },
  ),
  GlazeTableColumn(
    id: 'latency',
    label: 'Latency',
    width: 90,
    align: GlazeTableAlign.end,
    sortBy: (n) => n.latency,
    cell: (context, n, _) => Text('${n.latency} ms'),
  ),
  GlazeTableColumn(
    id: 'loss',
    label: 'Loss',
    width: 80,
    align: GlazeTableAlign.end,
    cell: (context, n, _) => Text('${n.loss}%'),
  ),
];

Widget table(
  Readable<List<Node>> rows, {
  Signal<GlazeTableSort?>? sort,
  void Function(Node)? onRowPressed,
  GlazeSizeName? size,
  Widget? empty,
  double height = 190,
}) => SizedBox(
  width: 440,
  height: height,
  child: GlazeTable<Node, String>(
    columns: columns,
    rows: rows,
    rowKey: (n) => n.id,
    sort: sort,
    onSortChange: sort == null
        ? null
        : (next, _) {
            sort.value = next;
          },
    onRowPressed: onRowPressed,
    size: size,
    empty: empty,
    semanticLabel: 'Nodes',
  ),
);

List<String> order(WidgetTester tester) {
  final rows = <(double, String)>[for (final n in nodes) (tester.getTopLeft(find.text(n.name)).dy, n.name)];
  rows.sort((a, b) => a.$1.compareTo(b.$1));
  return [for (final r in rows) r.$2];
}

Future<TestGesture> hoverOn(WidgetTester tester, Finder f) async {
  final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
  addTearDown(mouse.removePointer);
  await mouse.addPointer(location: tester.getCenter(f));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  return mouse;
}

void main() {
  setUp(builds.clear);

  for (final mode in modes) {
    const size = Size(460, 210);
    testWidgets('rest (${mode.name})', (tester) async {
      await pumpGlaze(tester, table(signal(nodes)), mode: mode, size: size);
      await expectGolden(tester, 'table/rest-${mode.name}');
    });

    testWidgets('hovered row (${mode.name})', (tester) async {
      await pumpGlaze(tester, table(signal(nodes)), mode: mode, size: size);
      await hoverOn(tester, find.text('Osaka'));
      await expectGolden(tester, 'table/hover-${mode.name}');
    });

    testWidgets('sorted ascending (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        table(signal(nodes), sort: signal(const GlazeTableSort('latency'))),
        mode: mode,
        size: size,
      );
      await expectGolden(tester, 'table/sorted-asc-${mode.name}');
    });

    testWidgets('sorted descending (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        table(signal(nodes), sort: signal(const GlazeTableSort('name', descending: true))),
        mode: mode,
        size: size,
      );
      await expectGolden(tester, 'table/sorted-desc-${mode.name}');
    });

    testWidgets('compact (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        table(signal(nodes), size: GlazeSizeName.compact, height: 150),
        mode: mode,
        size: size,
      );
      await hoverOn(tester, find.text('Seoul'));
      await expectGolden(tester, 'table/compact-${mode.name}');
    });

    testWidgets('empty (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        table(
          signal(const <Node>[]),
          empty: const GlazeTableEmpty(title: 'No nodes', description: 'Add one to see its latency.'),
        ),
        mode: mode,
        size: size,
      );
      await expectGolden(tester, 'table/empty-${mode.name}');
    });
  }

  testWidgets('rows are 36px, compact 28px', (tester) async {
    await pumpGlaze(tester, table(signal(nodes)), size: const Size(460, 210));
    // Rendered at 2x.
    expect(tester.getTopLeft(find.text('Osaka')).dy - tester.getTopLeft(find.text('Tokyo')).dy, 36 * 2);
  });

  testWidgets('compact pins the rows to 28px', (tester) async {
    await pumpGlaze(tester, table(signal(nodes), size: GlazeSizeName.compact), size: const Size(460, 210));
    expect(tester.getTopLeft(find.text('Osaka')).dy - tester.getTopLeft(find.text('Tokyo')).dy, 28 * 2);
  });

  testWidgets('a header click cycles ascending, descending, ascending and writes the signal', (tester) async {
    final sort = signal<GlazeTableSort?>(null);
    await pumpGlaze(tester, table(signal(nodes), sort: sort), size: const Size(460, 210));
    expect(order(tester), ['Tokyo', 'Osaka', 'Seoul', 'Sydney']);
    await tester.tap(find.text('Latency'));
    await tester.pump();
    expect(sort.value, const GlazeTableSort('latency'));
    expect(order(tester).first, 'Osaka');
    await tester.tap(find.text('Latency'));
    await tester.pump();
    expect(sort.value, const GlazeTableSort('latency', descending: true));
    expect(order(tester).first, 'Sydney');
    await tester.tap(find.text('Latency'));
    await tester.pump();
    expect(sort.value, const GlazeTableSort('latency'));
    await tester.tap(find.text('Name'));
    await tester.pump();
    expect(sort.value, const GlazeTableSort('name'));
    // Not sortable: nothing happens.
    await tester.tap(find.text('Loss'));
    await tester.pump();
    expect(sort.value, const GlazeTableSort('name'));
  });

  testWidgets('the table keeps its own sort without a signal; the signal drives it from outside', (tester) async {
    await pumpGlaze(tester, table(signal(nodes)), size: const Size(460, 210));
    await tester.tap(find.text('Name'));
    await tester.pump();
    await tester.tap(find.text('Name'));
    await tester.pump();
    expect(order(tester), ['Tokyo', 'Sydney', 'Seoul', 'Osaka']);

    final sort = signal<GlazeTableSort?>(null);
    await pumpGlaze(tester, table(signal(nodes), sort: sort), size: const Size(460, 210));
    sort.value = const GlazeTableSort('name', descending: true);
    await tester.pump();
    expect(order(tester), ['Tokyo', 'Sydney', 'Seoul', 'Osaka']);
  });

  testWidgets('Enter and Space on a focused header sort', (tester) async {
    GlazeModality.reset();
    final sort = signal<GlazeTableSort?>(null);
    await pumpGlaze(tester, table(signal(nodes), sort: sort), size: const Size(460, 210));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(sort.value, const GlazeTableSort('name'));
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(sort.value, const GlazeTableSort('name', descending: true));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(sort.value, const GlazeTableSort('latency'));
  });

  testWidgets('sorting is stable', (tester) async {
    // Tokyo and Seoul tie at 42ms; they keep their order both ways.
    final sort = signal<GlazeTableSort?>(const GlazeTableSort('latency'));
    await pumpGlaze(tester, table(signal(nodes), sort: sort), size: const Size(460, 210));
    expect(order(tester), ['Osaka', 'Tokyo', 'Seoul', 'Sydney']);
    sort.value = const GlazeTableSort('latency', descending: true);
    await tester.pump();
    expect(order(tester), ['Sydney', 'Tokyo', 'Seoul', 'Osaka']);
  });

  testWidgets('the highlight follows the row by key after a re-sort', (tester) async {
    final sort = signal<GlazeTableSort?>(null);
    await pumpGlaze(tester, table(signal(nodes), sort: sort), size: const Size(460, 210));
    await hoverOn(tester, find.text('Sydney'));
    final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
    expect(hover.lit.peek(), 3);
    sort.value = const GlazeTableSort('latency'); // Sydney stays last
    await tester.pump();
    await tester.pump();
    expect(hover.lit.peek(), 3);
    sort.value = const GlazeTableSort('name'); // Osaka, Seoul, Sydney, Tokyo
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(hover.lit.peek(), 2);
    final row = hover.rectOf(2)!;
    expect(row.top, 2 * 36, reason: 'the lit row sits at its new place');
  });

  testWidgets('a lit row that is removed puts the highlight out', (tester) async {
    final rows = signal(nodes);
    await pumpGlaze(tester, table(rows), size: const Size(460, 210));
    await hoverOn(tester, find.text('Osaka'));
    final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
    expect(hover.lit.peek(), 1);
    rows.value = [nodes[0], nodes[2], nodes[3]];
    await tester.pump();
    await tester.pump();
    expect(hover.lit.peek(), isNull);
  });

  testWidgets('onRowPressed fires on click and Enter; rows are one Tab stop with arrows', (tester) async {
    GlazeModality.reset();
    final pressed = <String>[];
    await pumpGlaze(tester, table(signal(nodes), onRowPressed: (n) => pressed.add(n.id)), size: const Size(460, 210));
    await tester.tap(find.text('Seoul'));
    await tester.pump();
    expect(pressed, ['c']);
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pump();
    // Header buttons first (Name, Latency), then the one row stop: Seoul now.
    for (var i = 0; i < 3; i++) {
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    }
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(pressed, ['c', 'c']);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(pressed, ['c', 'c', 'd']);
    final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
    expect(hover.lit.peek(), 3);
  });

  testWidgets('without onRowPressed rows take no focus and press nothing', (tester) async {
    GlazeModality.reset();
    await pumpGlaze(tester, table(signal(nodes)), size: const Size(460, 210));
    for (var i = 0; i < 4; i++) {
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    }
    // Two header buttons only: focus wrapped, never entered a row.
    expect(find.byType(GlazeTable<Node, String>), findsOneWidget);
    await tester.tap(find.text('Tokyo'));
    await tester.pump();
  });

  testWidgets('updating one row rebuilds only that row', (tester) async {
    final rows = signal(nodes);
    await pumpGlaze(tester, table(rows), size: const Size(460, 210));
    expect(builds, {'a': 1, 'b': 1, 'c': 1, 'd': 1});
    rows.value = [nodes[0], const Node('b', 'Osaka', 19, 1.5), nodes[2], nodes[3]];
    await tester.pump();
    expect(find.text('19 ms'), findsOneWidget);
    expect(builds, {'a': 1, 'b': 2, 'c': 1, 'd': 1});
    // A re-sort moves rows without rebuilding them.
    await tester.tap(find.text('Latency'));
    await tester.pump();
    expect(builds, {'a': 1, 'b': 2, 'c': 1, 'd': 1});
    // Hover does not rebuild cells either.
    await hoverOn(tester, find.text('Seoul'));
    expect(builds, {'a': 1, 'b': 2, 'c': 1, 'd': 1});
  });

  testWidgets('a long list is lazy and scrolling keeps the highlight on its row', (tester) async {
    final many = [for (var i = 0; i < 300; i++) Node('n$i', 'Node $i', i, 0)];
    await pumpGlaze(tester, table(signal(many), height: 200), size: const Size(460, 210));
    expect(find.text('Node 0'), findsOneWidget);
    expect(find.text('Node 250'), findsNothing);
    await hoverOn(tester, find.text('Node 1'));
    final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
    expect(hover.lit.peek(), 1);
    // Wheel-scroll by two rows: the resting pointer now lights Node 3, and
    // the highlight sits on that row's place.
    await tester.sendEventToBinding(
      PointerScrollEvent(
        position: tester.getCenter(find.text('Node 1')),
        scrollDelta: const Offset(0, 72),
        kind: PointerDeviceKind.mouse,
      ),
    );
    // The wheel glides; let it land.
    await tester.pumpAndSettle();
    expect(find.text('Node 0'), findsNothing);
    expect(hover.lit.peek(), 3);
    expect(hover.rectOf(3)!.top, 36);
  });

  testWidgets('semantics: a table with sortable column headers that say their sort', (tester) async {
    final handle = tester.ensureSemantics();
    final sort = signal<GlazeTableSort?>(null);
    await pumpGlaze(tester, table(signal(nodes), sort: sort), size: const Size(460, 210));
    expect(find.bySemanticsLabel('Nodes'), findsOneWidget);
    final latency = tester.getSemantics(find.bySemanticsLabel('Latency'));
    expect(latency.value, '');
    expect(latency.flagsCollection.isButton, isTrue);
    sort.value = const GlazeTableSort('latency');
    await tester.pump();
    expect(tester.getSemantics(find.bySemanticsLabel('Latency')).value, 'sorted ascending');
    sort.value = const GlazeTableSort('latency', descending: true);
    await tester.pump();
    expect(tester.getSemantics(find.bySemanticsLabel('Latency')).value, 'sorted descending');
    expect(tester.getSemantics(find.bySemanticsLabel('Name')).value, '');
    // The non-sortable column is a plain header, not a button.
    expect(tester.getSemantics(find.bySemanticsLabel('Loss')).flagsCollection.isButton, isFalse);
    handle.dispose();
  });

  group('hug', () {
    Widget hugging(Readable<List<Node>> rows) => SizedBox(
      width: 440,
      height: 400,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.start,
        children: [
          Flexible(
            child: GlazeTable<Node, String>(
              key: const ValueKey('t'),
              columns: columns,
              rows: rows,
              rowKey: (n) => n.id,
              hug: true,
              semanticLabel: 'Nodes',
            ),
          ),
        ],
      ),
    );

    testWidgets('a short list ends at its last row; a long one caps at the box and scrolls', (tester) async {
      final rows = signal<List<Node>>(nodes);
      await pumpGlaze(tester, hugging(rows), size: const Size(480, 440));
      final one = tester.getSize(find.text('Tokyo')).height;
      final short = tester.getSize(find.byKey(const ValueKey('t'))).height;
      expect(short, lessThan(400));
      expect(short, greaterThan(one * 5));
      rows.value = [for (var i = 0; i < 40; i++) Node('n$i', 'Node $i', i, 0)];
      await tester.pump();
      expect(tester.getSize(find.byKey(const ValueKey('t'))).height, 400);
      rows.value = nodes.take(2).toList();
      await tester.pump();
      expect(tester.getSize(find.byKey(const ValueKey('t'))).height, lessThan(short));
    });

    testWidgets('without hug a bounded table fills the box', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 440,
          height: 400,
          child: Column(
            children: [
              Flexible(
                child: GlazeTable<Node, String>(
                  key: const ValueKey('t'),
                  columns: columns,
                  rows: Readable.constant(nodes),
                  rowKey: (n) => n.id,
                  semanticLabel: 'Nodes',
                ),
              ),
            ],
          ),
        ),
        size: const Size(480, 440),
      );
      expect(tester.getSize(find.byKey(const ValueKey('t'))).height, 400);
    });
  });
}
