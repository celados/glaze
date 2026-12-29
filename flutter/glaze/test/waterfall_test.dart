// GlazeWaterfall: UI SDK's Waterfall in Glaze's neutral look. Rows and the
// treegrid keyboard, selection and expansion through their funnels, agent
// actions, semantics, zoom without rebuilding rows, reduced motion, goldens.
import 'dart:ui' as ui;

import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

const trace = <GlazeWaterfallSpan>[
  GlazeWaterfallSpan(
    value: 'document',
    label: '/',
    start: 0,
    duration: 182,
    cells: ['14 kB'],
    tone: GlazeWaterfallTone.success,
    children: [
      GlazeWaterfallSpan(value: 'styles', label: 'app.css', start: 190, duration: 96, cells: ['8 kB']),
      GlazeWaterfallSpan(
        value: 'script',
        label: 'app.js',
        start: 192,
        duration: 410,
        cells: ['212 kB'],
        children: [
          GlazeWaterfallSpan(value: 'font', label: 'inter.woff2', start: 300, duration: 220, cells: ['48 kB']),
          GlazeWaterfallSpan(value: 'chunk', label: 'vendor.js', start: 420, duration: 180, cells: ['96 kB']),
        ],
      ),
    ],
  ),
  GlazeWaterfallSpan(
    value: 'user',
    label: 'api/user',
    start: 610,
    duration: 240,
    cells: ['1 kB'],
    tone: GlazeWaterfallTone.danger,
  ),
  GlazeWaterfallSpan(
    value: 'avatar',
    label: 'avatar.png',
    start: 860,
    duration: 150,
    cells: ['36 kB'],
    tone: GlazeWaterfallTone.warning,
  ),
];

const columns = [GlazeWaterfallColumn(label: 'Size')];
const marks = [GlazeWaterfallMark(time: 620, label: 'DOMContentLoaded')];

Widget waterfall({
  Signal<String?>? value,
  String? defaultValue,
  Signal<Set<String>>? expanded,
  Set<String> defaultExpanded = const {},
  Readable<(double, double)?>? range,
  GlazeChangeCallback<String?, WaterfallValueReason>? onValueChange,
  GlazeChangeCallback<Set<String>, WaterfallExpandedReason>? onExpandedChange,
  List<GlazeWaterfallMark> marks = const [],
  List<GlazeWaterfallSpan> items = trace,
  bool header = true,
  double height = 220,
}) => SizedBox(
  width: 560,
  height: height,
  child: GlazeWaterfall(
    items: items,
    semanticLabel: 'Connections',
    value: value,
    defaultValue: defaultValue,
    // The app writes its own source in the callback (unless it was canceled).
    onValueChange: value == null && onValueChange == null
        ? null
        : (next, d) {
            onValueChange?.call(next, d);
            if (!d.canceled) value?.value = next;
          },
    expanded: expanded,
    defaultExpanded: defaultExpanded,
    onExpandedChange: expanded == null && onExpandedChange == null
        ? null
        : (next, d) {
            onExpandedChange?.call(next, d);
            if (!d.canceled) expanded?.value = next;
          },
    range: range,
    columns: columns,
    marks: marks,
    header: header,
    nameWidth: 180,
  ),
);

const _size = Size(600, 260);

Future<void> _key(WidgetTester tester, LogicalKeyboardKey k) async {
  await tester.sendKeyEvent(k);
  await tester.pump();
}

/// `value:column` of the node holding focus ("document:0": the row).
String? _focused() => FocusManager.instance.primaryFocus?.debugLabel?.replaceFirst('waterfall:', '');

/// The painted bar of the row [value]'s timeline cell.
RenderBox _timeline(WidgetTester tester, int row) {
  final finder = find.byWidgetPredicate(
    (w) => w is ReactivePaint && w.painter.runtimeType.toString() == '_TimelinePainter',
  );
  return tester.renderObject<RenderBox>(finder.at(row));
}

RRect _bar(RenderBox box, double startPercent, double sizePercent) {
  const inset = 8.0;
  final width = box.size.width - 2 * inset;
  final w = (width * sizePercent / 100).clamp(2, double.infinity).toDouble();
  final left = inset + width * startPercent / 100;
  return RRect.fromRectAndRadius(Rect.fromLTWH(left, (box.size.height - 6) / 2, w, 6), const Radius.circular(3));
}

/// The painter drew a bar at [expected] (to a hundredth of a pixel), in [color]
/// when given.
PaintPattern drawsBar(RRect expected, {Color? color}) => paints
  ..something((name, args) {
    if (name != #drawRRect) return false;
    final r = args[0] as RRect;
    final paint = args[1] as Paint;
    bool near(double a, double b) => (a - b).abs() < 0.01;
    return near(r.left, expected.left) &&
        near(r.top, expected.top) &&
        near(r.width, expected.width) &&
        near(r.height, expected.height) &&
        near(r.tlRadiusX, expected.tlRadiusX) &&
        (color == null || paint.color.toARGB32() == color.toARGB32());
  });

Future<TestGesture> hoverOn(WidgetTester tester, Finder f) async {
  final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
  addTearDown(mouse.removePointer);
  await mouse.addPointer(location: tester.getCenter(f));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  return mouse;
}

void main() {
  setUp(GlazeModality.reset);
  tearDown(() {
    AgentRegistry.enabled = false;
    AgentRegistry.reset();
  });

  group('rows', () {
    testWidgets('spans start collapsed and only the top-level rows show', (tester) async {
      await pumpGlaze(tester, waterfall(), size: _size);
      expect(find.text('/'), findsOneWidget);
      expect(find.text('api/user'), findsOneWidget);
      expect(find.text('app.css'), findsNothing);
      expect(find.text('14 kB'), findsOneWidget);
      expect(find.text('Name'), findsOneWidget);
      expect(find.text('Size'), findsOneWidget);
    });

    testWidgets('the header can be left out', (tester) async {
      await pumpGlaze(tester, waterfall(header: false), size: _size);
      expect(find.text('Name'), findsNothing);
      expect(find.text('api/user'), findsOneWidget);
    });

    testWidgets('rows are size.control tall and nested rows indent by 16px a level', (tester) async {
      final expanded = signal({'document', 'script'});
      await pumpGlaze(tester, waterfall(expanded: expanded), size: _size);
      // Rendered at 2x.
      expect(tester.getTopLeft(find.text('app.css')).dy - tester.getTopLeft(find.text('/')).dy, 36 * 2);
      final x = {
        for (final s in ['/', 'app.css', 'inter.woff2']) s: tester.getTopLeft(find.text(s)).dx,
      };
      expect(x['app.css']! - x['/']!, 16 * 2);
      expect(x['inter.woff2']! - x['app.css']!, 16 * 2);
    });

    testWidgets('a press on the chevron expands without selecting; a press on a cell selects', (tester) async {
      final value = signal<String?>(null);
      final expanded = signal(<String>{});
      await pumpGlaze(
        tester,
        waterfall(value: value, expanded: expanded),
        size: _size,
      );
      await tester.tap(find.byType(GlazeIcon).first);
      await tester.pump();
      expect(expanded.value, {'document'});
      expect(value.value, isNull);
      expect(find.text('app.css'), findsOneWidget);
      await tester.tap(find.text('app.css'));
      await tester.pump();
      expect(value.value, 'styles');
      expect(_focused(), 'styles:1', reason: 'the pressed cell holds focus');
      await tester.tap(find.text('8 kB'));
      await tester.pump();
      expect(_focused(), 'styles:2');
      await tester.tap(find.byType(GlazeIcon).first);
      await tester.pump();
      expect(expanded.value, isEmpty);
      expect(find.text('app.css'), findsNothing);
    });

    testWidgets('the waterfall keeps its own selection and expansion without signals', (tester) async {
      await pumpGlaze(tester, waterfall(), size: _size);
      await tester.tap(find.byType(GlazeIcon).first);
      await tester.pump();
      expect(find.text('app.css'), findsOneWidget);
      await tester.tap(find.text('app.css'));
      await tester.pump();
      await tester.tap(find.text('api/user'));
      await tester.pump();
      expect(find.text('app.css'), findsOneWidget);
    });

    testWidgets('the signals drive the waterfall from outside', (tester) async {
      final expanded = signal(<String>{});
      final value = signal<String?>(null);
      await pumpGlaze(
        tester,
        waterfall(expanded: expanded, value: value),
        size: _size,
      );
      expanded.value = {'document', 'script'};
      await tester.pump();
      expect(find.text('vendor.js'), findsOneWidget);
      expanded.value = <String>{};
      await tester.pump();
      expect(find.text('vendor.js'), findsNothing);
    });

    testWidgets('a long trace builds only the rows in view', (tester) async {
      final big = [
        for (var i = 0; i < 2000; i++)
          GlazeWaterfallSpan(value: 'j$i', label: 'job $i', start: i * 4.0, duration: 60, cells: ['$i']),
      ];
      await pumpGlaze(tester, waterfall(items: big), size: _size);
      expect(find.text('job 0'), findsOneWidget);
      expect(find.text('job 1999'), findsNothing);
      expect(find.byType(GlazeFluidItem).evaluate().length, lessThan(20));
    });
  });

  group('keyboard', () {
    testWidgets('one tab stop: Tab enters at the first row and has nowhere else to go', (tester) async {
      await pumpGlaze(tester, waterfall(), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_focused(), 'document:0');
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_focused(), 'document:0', reason: 'the only stop: Tab comes back to it');
    });

    testWidgets('Tab enters at the selected row, and returns to the cell focused last', (tester) async {
      final value = signal<String?>('avatar');
      await pumpGlaze(tester, waterfall(value: value), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_focused(), 'avatar:0');
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_focused(), 'avatar:1');
      await _key(tester, LogicalKeyboardKey.tab);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shift);
      await _key(tester, LogicalKeyboardKey.tab);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shift);
      expect(_focused(), 'avatar:1');
    });

    testWidgets('Down, Up, Home and End move between rows', (tester) async {
      await pumpGlaze(tester, waterfall(), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.arrowDown);
      expect(_focused(), 'user:0');
      await _key(tester, LogicalKeyboardKey.end);
      expect(_focused(), 'avatar:0');
      await _key(tester, LogicalKeyboardKey.arrowUp);
      expect(_focused(), 'user:0');
      await _key(tester, LogicalKeyboardKey.home);
      expect(_focused(), 'document:0');
    });

    testWidgets('Right expands a collapsed row, then moves into its cells; Left walks back', (tester) async {
      final expanded = signal(<String>{});
      await pumpGlaze(tester, waterfall(expanded: expanded), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(expanded.value, {'document'});
      expect(_focused(), 'document:0');
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_focused(), 'document:1');
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_focused(), 'document:2');
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_focused(), 'document:3', reason: 'the bar is the last cell');
      await _key(tester, LogicalKeyboardKey.arrowDown);
      expect(_focused(), 'styles:3', reason: 'Down in a cell keeps its column');
      await _key(tester, LogicalKeyboardKey.home);
      expect(_focused(), 'styles:1');
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_focused(), 'styles:0');
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_focused(), 'document:0', reason: 'a leaf goes to its parent');
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(expanded.value, isEmpty);
    });

    testWidgets('Enter and Space select the focused row', (tester) async {
      final value = signal<String?>(null);
      final seen = <(String?, WaterfallValueReason, ChangeSource)>[];
      await pumpGlaze(
        tester,
        waterfall(value: value, onValueChange: (next, d) => seen.add((next, d.reason, d.source))),
        size: _size,
      );
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.enter);
      expect(value.value, 'user');
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.space);
      expect(value.value, 'avatar');
      expect(seen, [
        ('user', WaterfallValueReason.itemPress, ChangeSource.keyboard),
        ('avatar', WaterfallValueReason.itemPress, ChangeSource.keyboard),
      ]);
    });

    testWidgets('typing moves to the next row whose label starts with it', (tester) async {
      await pumpGlaze(tester, waterfall(), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.keyA);
      expect(_focused(), 'user:0');
      await tester.pump(const Duration(seconds: 1));
      await tester.sendKeyEvent(LogicalKeyboardKey.keyA, character: 'a');
      await tester.pump();
      expect(_focused(), 'avatar:0');
      await tester.pump(const Duration(seconds: 1));
    });

    testWidgets('a collapse that hides the focused row moves focus to the span', (tester) async {
      final expanded = signal({'document', 'script'});
      await pumpGlaze(tester, waterfall(expanded: expanded, height: 320), size: const Size(600, 360));
      await tester.tap(find.text('vendor.js'));
      await tester.pump();
      expect(_focused(), 'chunk:1');
      await tester.tap(find.byType(GlazeIcon).first);
      await tester.pump();
      await tester.pump();
      expect(expanded.value, {'script'});
      expect(_focused(), 'document:0');
    });

    testWidgets('the keys scroll a row that is not built yet into view and focus it', (tester) async {
      final big = [
        for (var i = 0; i < 500; i++) GlazeWaterfallSpan(value: 'j$i', label: 'job $i', start: i * 4.0, duration: 60),
      ];
      await pumpGlaze(tester, waterfall(items: big), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.end);
      await tester.pump();
      await tester.pump();
      expect(_focused(), 'j499:0');
      expect(find.text('job 499'), findsOneWidget);
      await _key(tester, LogicalKeyboardKey.pageUp);
      await tester.pump();
      await tester.pump();
      expect(_focused(), isNot('j499:0'));
    });
  });

  group('funnels', () {
    testWidgets('a press asks with item-press and its source; the app\'s own writes are not reported', (tester) async {
      final value = signal<String?>(null);
      final expanded = signal(<String>{});
      final log = <Object>[];
      await pumpGlaze(
        tester,
        waterfall(
          value: value,
          expanded: expanded,
          onValueChange: (next, d) => log.add((next, d.reason, d.source)),
          onExpandedChange: (next, d) => log.add((next.join(','), d.reason, d.source)),
        ),
        size: _size,
      );
      await tester.tap(find.text('api/user'));
      await tester.pump();
      await tester.tap(find.byType(GlazeIcon).first);
      await tester.pump();
      expect(log, [
        ('user', WaterfallValueReason.itemPress, ChangeSource.touch),
        ('document', WaterfallExpandedReason.triggerPress, ChangeSource.touch),
      ]);
      value.value = 'avatar';
      expanded.value = {'document', 'script'};
      await tester.pump();
      expect(log, hasLength(2));
    });

    testWidgets('uncontrolled: cancel keeps the selection and the expansion; override writes another', (tester) async {
      final seen = <String?>[];
      await pumpGlaze(
        tester,
        waterfall(
          onValueChange: (next, d) {
            seen.add(next);
            d.cancel();
          },
          onExpandedChange: (next, d) => d.override({...next, 'script'}),
        ),
        size: _size,
      );
      await tester.tap(find.text('api/user'));
      await tester.pump();
      await tester.tap(find.text('api/user'));
      await tester.pump();
      expect(seen, ['user', 'user'], reason: 'canceled: nothing was written, so the same press asks again');
      await tester.tap(find.byType(GlazeIcon).first);
      await tester.pump();
      expect(find.text('vendor.js'), findsOneWidget);
    });

    testWidgets('uncontrolled: defaultValue and defaultExpanded start the state; presses write it', (tester) async {
      final seen = <String?>[];
      await pumpGlaze(
        tester,
        waterfall(
          defaultValue: 'user',
          defaultExpanded: {'document', 'script'},
          onValueChange: (next, _) => seen.add(next),
          height: 320,
        ),
        size: const Size(600, 360),
      );
      expect(find.text('vendor.js'), findsOneWidget);
      await tester.tap(find.text('api/user'));
      await tester.pump();
      expect(seen, isEmpty, reason: 'already the default value');
      await tester.tap(find.text('avatar.png'));
      await tester.pump();
      await tester.tap(find.text('avatar.png'));
      await tester.pump();
      expect(seen, ['avatar'], reason: 'the write stood, so the second press asks nothing');
    });

    testWidgets('controlled read-only: a press asks again and again, the selection stays put', (tester) async {
      final value = signal<String?>('user');
      final seen = <String?>[];
      await pumpGlaze(
        tester,
        SizedBox(
          width: 560,
          height: 220,
          child: GlazeWaterfall(
            items: trace,
            semanticLabel: 'Connections',
            value: value,
            onValueChange: (next, _) => seen.add(next),
          ),
        ),
        size: _size,
      );
      await tester.tap(find.text('avatar.png'));
      await tester.pump();
      await tester.tap(find.text('avatar.png'));
      await tester.pump();
      expect(seen, ['avatar', 'avatar']);
      expect(value.value, 'user');
    });

    testWidgets('keys expand with list-navigation', (tester) async {
      final reasons = <WaterfallExpandedReason>[];
      await pumpGlaze(tester, waterfall(onExpandedChange: (_, d) => reasons.add(d.reason)), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(reasons, [WaterfallExpandedReason.listNavigation]);
    });
  });

  group('agents', () {
    testWidgets('select, expand and collapse run through the funnels with source agent', (tester) async {
      AgentRegistry.enabled = true;
      final value = signal<String?>(null);
      final expanded = signal(<String>{});
      final log = <ChangeSource>[];
      await pumpGlaze(
        tester,
        waterfall(
          value: value,
          expanded: expanded,
          onValueChange: (_, d) => log.add(d.source),
          onExpandedChange: (_, d) => log.add(d.source),
        ),
        size: _size,
      );
      final target = AgentRegistry.find('waterfall', label: 'Connections').single;
      target.call('select', {'span': 'avatar'});
      await tester.pump();
      expect(value.value, 'avatar');
      target.call('expandAll');
      await tester.pump();
      expect(expanded.value, {'document', 'script'});
      expect(find.text('vendor.js'), findsOneWidget);
      target.call('collapse', {'span': 'script'});
      await tester.pump();
      expect(expanded.value, {'document'});
      target.call('collapseAll');
      await tester.pump();
      expect(expanded.value, isEmpty);
      expect(log, everyElement(ChangeSource.agent));
    });
  });

  group('semantics', () {
    testWidgets('a table of rows with level, place, expanded and selected; each bar says when and how long', (
      tester,
    ) async {
      final handle = tester.ensureSemantics();
      final expanded = signal({'document'});
      final value = signal<String?>('styles');
      await pumpGlaze(
        tester,
        waterfall(expanded: expanded, value: value),
        size: _size,
      );
      expect(tester.getSemantics(find.bySemanticsLabel('Connections').first).role, SemanticsRole.table);
      expect(find.bySemanticsLabel('Starts at 610 ms, lasts 240 ms'), findsOneWidget);
      expect(find.bySemanticsLabel('Starts at 0 ms, lasts 182 ms'), findsOneWidget);
      final rows = find.byWidgetPredicate((w) => w is Semantics && w.properties.role == SemanticsRole.row);
      final document = tester.getSemantics(rows.at(1));
      final data = document.getSemanticsData();
      expect(data.value, 'level 1, 1 of 3');
      expect(data.flagsCollection.isExpanded, ui.Tristate.isTrue);
      final styles = tester.getSemantics(rows.at(2)).getSemanticsData();
      expect(styles.value, 'level 2, 1 of 2');
      expect(styles.flagsCollection.isSelected, ui.Tristate.isTrue);
      expect(styles.flagsCollection.isExpanded, ui.Tristate.none);
      final user = tester.getSemantics(rows.at(4)).getSemanticsData();
      expect(user.flagsCollection.isSelected, ui.Tristate.isFalse);
      handle.dispose();
    });

    testWidgets('the axis is hidden from screen readers; the timeline header keeps its name', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, waterfall(marks: marks), size: _size);
      final header = tester.getSemantics(find.bySemanticsLabel('Timeline'));
      expect(header.role, SemanticsRole.columnHeader);
      var children = 0;
      header.visitChildren((_) {
        children++;
        return true;
      });
      expect(children, 0);
      expect(find.bySemanticsLabel(RegExp('DOMContentLoaded')), findsNothing);
      handle.dispose();
    });

    testWidgets('a format and a bar label of your own', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        SizedBox(
          width: 560,
          height: 120,
          child: GlazeWaterfall(
            items: trace,
            format: (ms) => '${ms.round()}ms',
            barLabel: (span, start, duration) => '${span.label}: ${start.round()} to ${(start + duration).round()}',
            semanticLabel: 'Connections',
          ),
        ),
        size: _size,
      );
      expect(find.bySemanticsLabel('api/user: 610 to 850'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('semantic expand and collapse actions go through the funnel as accessibility', (tester) async {
      final handle = tester.ensureSemantics();
      final expanded = signal(<String>{});
      final sources = <ChangeSource>[];
      await pumpGlaze(
        tester,
        waterfall(expanded: expanded, onExpandedChange: (_, d) => sources.add(d.source)),
        size: _size,
      );
      tester.semantics.performAction(find.semantics.byValue('level 1, 1 of 3'), SemanticsAction.expand);
      await tester.pump();
      expect(expanded.value, {'document'});
      expect(sources, [ChangeSource.accessibility]);
      handle.dispose();
    });
  });

  group('time axis', () {
    testWidgets('a range moves the bars and the ticks without rebuilding any row', (tester) async {
      final range = signal<(double, double)?>(null);
      await pumpGlaze(
        tester,
        waterfall(range: range, marks: marks),
        size: _size,
      );
      final api = _timeline(tester, 1);
      final muted = GlazeThemeData(mode: GlazeMode.light).colors.mutedForeground;
      final danger = GlazeThemeData(mode: GlazeMode.light).danger.primary;
      // api/user: 610..850 of 0..1010.
      expect(api, drawsBar(_bar(api, 610 / 1010 * 100, 240 / 1010 * 100), color: danger));
      var rebuilds = 0;
      debugOnRebuildDirtyWidget = (_, _) => rebuilds++;
      addTearDown(() => debugOnRebuildDirtyWidget = null);
      range.value = (500, 1000);
      for (var i = 0; i < 5; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(rebuilds, 0, reason: 'a zoom repaints; it rebuilds no row');
      expect(api, drawsBar(_bar(api, 22, 48), color: danger));
      expect(muted, isNot(danger));
    });

    testWidgets('a span outside the range draws no bar; one that crosses an edge shrinks to it', (tester) async {
      final range = signal<(double, double)?>((620, 1010));
      await pumpGlaze(tester, waterfall(range: range), size: _size);
      final document = _timeline(tester, 0);
      expect(document, isNot(paints..rrect()), reason: 'document ends at 182: no bar');
      final user = _timeline(tester, 1);
      expect(user, drawsBar(_bar(user, 0, 230 / 390 * 100)));
    });

    testWidgets('selecting repaints the bar in the foreground ink without a rebuild of the rows', (tester) async {
      final value = signal<String?>(null);
      await pumpGlaze(
        tester,
        waterfall(value: value, items: [trace[0].children[0]]),
        size: _size,
      );
      final t = GlazeThemeData(mode: GlazeMode.light);
      var bar = _timeline(tester, 0);
      expect(bar, paints..rrect(color: t.colors.mutedForeground));
      var rebuilds = 0;
      debugOnRebuildDirtyWidget = (_, _) => rebuilds++;
      addTearDown(() => debugOnRebuildDirtyWidget = null);
      value.value = 'styles';
      await tester.pump();
      bar = _timeline(tester, 0);
      expect(bar, paints..rrect(color: t.colors.foreground));
      expect(rebuilds, 1, reason: 'only the row\'s semantics reader (selected), not the row list or its cells');
    });
  });

  group('motion', () {
    Matrix4 chevron(WidgetTester tester) =>
        tester.renderObject<RenderReactiveTransform>(find.byType(ReactiveTransform).first).matrix;

    testWidgets('the chevron turns a quarter on the fast tier', (tester) async {
      final expanded = signal(<String>{});
      await pumpGlaze(tester, waterfall(expanded: expanded), size: _size);
      expect(chevron(tester).entry(0, 0), closeTo(1, 1e-6));
      expanded.value = {'document'};
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      final mid = chevron(tester).entry(0, 0);
      expect(mid, inExclusiveRange(0, 1), reason: 'turning');
      await tester.pumpAndSettle();
      expect(chevron(tester).entry(0, 0), closeTo(0, 1e-6));
    });

    testWidgets('reduced motion turns it at once', (tester) async {
      final expanded = signal(<String>{});
      await pumpGlaze(tester, waterfall(expanded: expanded), size: _size, reducedMotion: true);
      expanded.value = {'document'};
      await tester.pump();
      await tester.pump();
      expect(chevron(tester).entry(0, 0), closeTo(0, 1e-6));
    });
  });

  group('second consumer of the raw widget', () {
    testWidgets('RawWaterfall hands data and wired parts to a builder with no look', (tester) async {
      late RawWaterfallParts parts;
      final value = signal<String?>(null);
      await pumpGlaze(
        tester,
        SizedBox(
          width: 300,
          height: 100,
          child: RawWaterfall(
            items: trace,
            value: value,
            onValueChange: (next, _) => value.value = next,
            semanticLabel: 'Plain',
            columns: 0,
            builder: (context, p) {
              parts = p;
              p.rowHeight = 20;
              return p.rowList(
                itemBuilder: (context, row) => p.row(
                  row: row,
                  builder: (context, state) => Row(
                    children: [
                      p.cell(row: row, column: 1, label: row.item.label, builder: (_, _) => Text(row.item.label)),
                      p.cell(row: row, column: 2, builder: (_, _) => const SizedBox(width: 20, height: 20)),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      );
      expect(parts.controller.rows.peek().map((r) => r.value), ['document', 'user', 'avatar']);
      await tester.tap(find.text('avatar.png'));
      await tester.pump();
      expect(value.value, 'avatar');
      expect(parts.controller.focus.peek(), ('avatar', 1));
      expect(parts.nodes, contains(('avatar', 2)));
    });
  });

  group('goldens', () {
    for (final mode in modes) {
      testWidgets('collapsed (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          waterfall(marks: marks),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'waterfall/collapsed-${mode.name}');
      });

      testWidgets('expanded and selected (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          waterfall(expanded: signal({'document', 'script'}), value: signal('font'), marks: marks, height: 250),
          mode: mode,
          size: const Size(600, 290),
        );
        await expectGolden(tester, 'waterfall/expanded-selected-${mode.name}');
      });

      testWidgets('hovered row (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          waterfall(expanded: signal({'document'}), value: signal('user'), marks: marks),
          mode: mode,
          size: _size,
        );
        await hoverOn(tester, find.text('app.css'));
        await expectGolden(tester, 'waterfall/hover-${mode.name}');
      });

      testWidgets('keyboard focus on a bar and on a row (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          waterfall(expanded: signal({'document'}), marks: marks),
          mode: mode,
          size: _size,
        );
        await _key(tester, LogicalKeyboardKey.tab);
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await _key(tester, LogicalKeyboardKey.arrowRight);
        await _key(tester, LogicalKeyboardKey.arrowRight);
        await _key(tester, LogicalKeyboardKey.arrowRight);
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await tester.pump(const Duration(milliseconds: 300));
        expect(_focused(), 'script:3');
        await expectGolden(tester, 'waterfall/focus-bar-${mode.name}');
      });

      testWidgets('keyboard focus on a row (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          waterfall(expanded: signal({'document'})),
          mode: mode,
          size: _size,
        );
        await _key(tester, LogicalKeyboardKey.tab);
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await tester.pump(const Duration(milliseconds: 300));
        expect(_focused(), 'styles:0');
        await expectGolden(tester, 'waterfall/focus-row-${mode.name}');
      });

      testWidgets('zoomed (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          waterfall(
            expanded: signal({'document', 'script'}),
            range: signal<(double, double)?>((250, 650)),
            marks: marks,
            height: 250,
          ),
          mode: mode,
          size: const Size(600, 290),
        );
        await expectGolden(tester, 'waterfall/zoomed-${mode.name}');
      });
    }
  });
}
