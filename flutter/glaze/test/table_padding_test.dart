import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

final _columns = <GlazeTableColumn<int>>[
  GlazeTableColumn(id: 'n', label: 'N', cell: (context, n, _) => Text('Row $n')),
];

Widget _table(int count, {bool hug = false, bool sticky = true, Readable<double>? endInset}) => GlazeTable<int, int>(
  columns: _columns,
  rows: signal([for (var i = 0; i < count; i++) i]),
  rowKey: (n) => n,
  padding: const EdgeInsets.fromLTRB(24, 8, 24, 16),
  hug: hug,
  endInset: endInset,
  stickyHeader: sticky,
);

void main() {
  const size = Size(300, 200); // drawn at 2x: a 600 × 400 box

  testWidgets('padding: the viewport spans the box, the frame and rows are inset', (tester) async {
    await pumpGlaze(tester, _table(30), size: size);
    final box = tester.getRect(find.byType(GlazeTable<int, int>));
    final scroller = tester.getRect(find.byType(Scrollable));
    expect(scroller.left, box.left);
    expect(scroller.right, box.right);
    expect(scroller.bottom, box.bottom);
    expect(tester.getTopLeft(find.text('Row 0')).dx, greaterThanOrEqualTo(box.left + 24));
    expect(tester.getTopRight(find.text('Row 0')).dx, lessThanOrEqualTo(box.right - 24));
  });

  testWidgets('padding: the wheel over the padding scrolls the table', (tester) async {
    await pumpGlaze(tester, _table(30), size: size);
    final position = tester.state<ScrollableState>(find.byType(Scrollable)).position;
    expect(position.pixels, 0);
    final box = tester.getRect(find.byType(GlazeTable<int, int>));
    final wheel = TestPointer(1, PointerDeviceKind.mouse);
    await tester.sendEventToBinding(wheel.hover(Offset(box.left + 8, 200)));
    await tester.sendEventToBinding(wheel.scroll(const Offset(0, 120)));
    await tester.pump();
    expect(position.pixels, greaterThan(0));
    // Rows scrolled under the header stay clear of it; the header holds its place.
    expect(tester.getTopLeft(find.text('N')).dy, lessThan(tester.getTopLeft(find.text('Row 0')).dy + 40));
  });

  testWidgets('padding: a hugging table keeps its viewport to the bottom, its frame ends at the rows', (tester) async {
    await pumpGlaze(tester, _table(3, hug: true), size: size);
    final box = tester.getRect(find.byType(GlazeTable<int, int>));
    expect(tester.getRect(find.byType(Scrollable)).bottom, box.bottom);
    // The scene is drawn at 2x: header + 3 rows of 36, in a 2 px border.
    final frames = tester
        .widgetList<DecoratedBox>(find.byType(DecoratedBox))
        .where((w) => w.decoration is BoxDecoration && (w.decoration as BoxDecoration).border != null);
    final frame = tester.getRect(find.byWidget(frames.first));
    expect(frame.left, 48);
    expect(frame.height, closeTo(2 * (2 + 4 * 36), 1));
    expect(frame.bottom, lessThan(box.bottom - 2 * 16));
  });

  testWidgets('padding: a scrollbar sits at the box edge once the rows overflow', (tester) async {
    await pumpGlaze(tester, _table(30), size: size);
    final position = tester.state<ScrollableState>(find.byType(Scrollable)).position;
    expect(position.maxScrollExtent, greaterThan(0));
    position.jumpTo(40);
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.byType(RawScrollbar), findsOneWidget);
  });

  testWidgets('padding: endInset extends the padding; the viewport still spans the box', (tester) async {
    final inset = signal(0.0);
    await pumpGlaze(tester, _table(30, endInset: inset), size: size);
    final box = tester.getRect(find.byType(GlazeTable<int, int>));
    inset.value = 100;
    await tester.pump();
    expect(tester.getRect(find.byType(Scrollable)).right, box.right);
    expect(tester.getRect(find.byType(Scrollable)).left, box.left);
    // The frame's end moved in by the inset (the scene is drawn at 2x).
    final frames = tester
        .widgetList<DecoratedBox>(find.byType(DecoratedBox))
        .where((w) => w.decoration is BoxDecoration && (w.decoration as BoxDecoration).border != null);
    expect(tester.getRect(find.byWidget(frames.first)).right, box.right - 2 * (24 + 100));
  });
}
