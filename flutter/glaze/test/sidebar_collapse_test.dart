import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(640, 360);

Widget _shell(Signal<bool> collapsed, FocusNode navFocus, List<String> presses) => GlazeSidebarLayout(
  collapsed: collapsed,
  width: 200,
  header: const Padding(padding: EdgeInsets.all(12), child: Text('Waytap')),
  body: GlazeButton(
    label: 'Nodes',
    variant: GlazeButtonVariant.ghost,
    focusNode: navFocus,
    expand: true,
    onPressed: () => presses.add('nodes'),
  ),
  content: Align(
    alignment: Alignment.topLeft,
    child: GlazeButton(
      key: const ValueKey('page'),
      label: 'Page',
      variant: GlazeButtonVariant.tertiary,
      onPressed: () => presses.add('page'),
    ),
  ),
);

double _x(WidgetTester tester, Finder f) => tester.getTopLeft(f).dx / 2;

void main() {
  testWidgets('collapsing slides the sidebar out on a spring; the content widens into its place', (tester) async {
    final collapsed = signal(false);
    final nav = FocusNode();
    addTearDown(nav.dispose);
    await pumpGlaze(
      tester,
      SizedBox.fromSize(size: _size, child: _shell(collapsed, nav, [])),
      size: _size,
    );
    final page = find.byKey(const ValueKey('page'));
    expect(_x(tester, page), closeTo(200, 0.5));

    collapsed.value = true;
    await tester.pump();
    final xs = <double>[];
    for (var i = 0; i < 6; i++) {
      await tester.pump(const Duration(milliseconds: 16));
      xs.add(_x(tester, page));
    }
    expect(xs.first, lessThan(200));
    expect(xs.first, greaterThan(0), reason: 'it travels, not jumps');
    await settle(tester);
    expect(_x(tester, page), closeTo(0, 0.5));
    expect(tester.binding.hasScheduledFrame, isFalse, reason: 'nothing ticks once it lands');

    collapsed.value = false;
    await settle(tester);
    expect(_x(tester, page), closeTo(200, 0.5));
  });

  testWidgets('collapsed, the sidebar takes no focus, press or semantics', (tester) async {
    final handle = tester.ensureSemantics();
    final collapsed = signal(true);
    final nav = FocusNode();
    addTearDown(nav.dispose);
    final presses = <String>[];
    await pumpGlaze(
      tester,
      SizedBox.fromSize(size: _size, child: _shell(collapsed, nav, presses)),
      size: _size,
    );
    await settle(tester);
    expect(find.bySemanticsLabel('Sidebar'), findsNothing);
    nav.requestFocus();
    await tester.pump();
    expect(nav.hasFocus, isFalse);
    await tester.tap(find.byKey(const ValueKey('page')));
    await tester.pump();
    expect(presses, ['page']);

    collapsed.value = false;
    await settle(tester);
    expect(find.bySemanticsLabel('Sidebar'), findsOneWidget);
    nav.requestFocus();
    await tester.pump();
    expect(nav.hasFocus, isTrue);
    handle.dispose();
  });

  testWidgets('mounted collapsed: hidden from the first frame', (tester) async {
    final nav = FocusNode();
    addTearDown(nav.dispose);
    await pumpGlaze(
      tester,
      SizedBox.fromSize(size: _size, child: _shell(signal(true), nav, [])),
      size: _size,
    );
    expect(_x(tester, find.byKey(const ValueKey('page'))), closeTo(0, 0.5));
  });

  testWidgets('reduced motion lands at once', (tester) async {
    final collapsed = signal(false);
    final nav = FocusNode();
    addTearDown(nav.dispose);
    await pumpGlaze(
      tester,
      SizedBox.fromSize(size: _size, child: _shell(collapsed, nav, [])),
      size: _size,
      reducedMotion: true,
    );
    collapsed.value = true;
    await tester.pump();
    await tester.pump();
    expect(_x(tester, find.byKey(const ValueKey('page'))), closeTo(0, 0.5));
  });

  for (final mode in modes) {
    testWidgets('golden: halfway out (${mode.name})', (tester) async {
      final collapsed = signal(false);
      final nav = FocusNode();
      addTearDown(nav.dispose);
      await pumpGlaze(
        tester,
        SizedBox.fromSize(size: _size, child: _shell(collapsed, nav, [])),
        size: _size,
        mode: mode,
      );
      collapsed.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      await expectGolden(tester, 'sidebar_layout/collapsing-${mode.name}');
      await settle(tester);
    });
  }
}
