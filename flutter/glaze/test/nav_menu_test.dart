import 'package:flutter/gestures.dart';

import 'dart:ui' show Tristate;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

const items = [
  GlazeNavItem(value: 'now', label: '现在', icon: iconGauge),
  GlazeNavItem(value: 'nodes', label: '节点', icon: iconEarth),
  GlazeNavItem(value: 'devices', label: '设备', icon: iconMonitor),
  GlazeNavItem(value: 'history', label: '历史', icon: iconClock),
  GlazeNavItem(value: 'changes', label: '变更', icon: iconGitBranch, isNew: true),
];

Widget nav(Signal<String?> value, {GlazeChangeCallback<String?, NavMenuChangeReason>? onValueChange}) => SizedBox(
  width: 220,
  child: GlazeNavMenu<String>(
    items: items,
    value: value,
    onValueChange: (next, d) {
      onValueChange?.call(next, d);
      if (!d.canceled) value.value = next;
    },
    semanticLabel: 'Primary',
  ),
);

void main() {
  slotTests();
  for (final mode in modes) {
    testWidgets('route at rest (${mode.name})', (tester) async {
      await pumpGlaze(tester, nav(signal('nodes')), mode: mode, size: const Size(260, 200));
      await expectGolden(tester, 'nav_menu/rest-${mode.name}');
    });

    testWidgets('hover (${mode.name})', (tester) async {
      await pumpGlaze(tester, nav(signal('nodes')), mode: mode, size: const Size(260, 200));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: tester.getCenter(find.text('设备').last));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await expectGolden(tester, 'nav_menu/hover-${mode.name}');
    });

    testWidgets('keyboard focus (${mode.name})', (tester) async {
      GlazeModality.reset();
      await pumpGlaze(tester, nav(signal('nodes')), mode: mode, size: const Size(260, 200));
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await expectGolden(tester, 'nav_menu/focus-${mode.name}');
    });
  }

  testWidgets('a click writes the route; the route is the one Tab stop; arrows wrap; Enter follows', (tester) async {
    GlazeModality.reset();
    final route = signal<String?>('nodes');
    final selected = <String>[];
    await pumpGlaze(tester, nav(route, onValueChange: (next, _) => selected.add(next!)), size: const Size(260, 200));
    await tester.tap(find.text('历史').last);
    await tester.pump();
    expect(route.value, 'history');
    expect(selected, ['history']);

    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(FocusManager.instance.primaryFocus?.debugLabel, 'GlazeNavMenu item 3');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pump();
    expect(FocusManager.instance.primaryFocus?.debugLabel, 'GlazeNavMenu item 0');
    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(route.value, 'changes');

    route.value = 'now';
    await tester.pump(const Duration(milliseconds: 400));
    expect(route.value, 'now');
  });

  testWidgets('uncontrolled: starts at defaultValue', (tester) async {
    await pumpGlaze(
      tester,
      const SizedBox(
        width: 220,
        child: GlazeNavMenu<String>(items: items, defaultValue: 'devices'),
      ),
      size: const Size(260, 200),
    );
    await tester.tap(find.text('现在').last);
    await tester.pump();
    final semantics = tester.getSemantics(find.bySemanticsLabel('现在'));
    expect(semantics.flagsCollection.isSelected, Tristate.isTrue);
    expect(semantics.flagsCollection.isLink, isTrue);
  });
}

class _Mark extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = const Color(0xFFF76B15);
    for (var i = 0; i < 3; i++) {
      canvas.drawRect(Rect.fromLTWH(1 + i * 5.0, 3, 4, 10), p);
    }
  }

  @override
  bool shouldRepaint(_Mark old) => false;
}

void slotTests() {
  final working = signal(false);
  final devices = signal('3/4');
  List<GlazeNavEntry<String>> wall() => [
    GlazeNavItem(
      value: 'acme',
      label: 'Acme',
      leading: (context, lit) => CustomPaint(painter: _Mark()),
      trailing: (context, lit) =>
          Reactive(builder: (context) => working.value ? const GlazeSpinner(size: 16, label: null) : GlazeKbd('⌘J')),
    ),
    const GlazeNavGap(),
    const GlazeNavItem(value: 'now', label: '现在', icon: iconGauge),
    GlazeNavItem(
      value: 'devices',
      label: '设备',
      icon: iconMonitor,
      semanticValue: devices,
      trailing: (context, lit) => Reactive(builder: (context) => Text(devices.value)),
    ),
    GlazeNavItem(
      value: 'changes',
      label: '变更',
      icon: iconGitBranch,
      trailing: (context, lit) => Text('!', style: TextStyle(color: context.glaze.warning.text)),
    ),
  ];

  for (final mode in modes) {
    testWidgets('slots and a group gap (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 220,
          child: GlazeNavMenu<String>(items: wall(), value: signal('now')),
        ),
        mode: mode,
        size: const Size(260, 200),
        reducedMotion: true,
      );
      await expectGolden(tester, 'nav_menu/slots-${mode.name}');
    });
  }

  testWidgets('arrows run across groups; a slot value is announced; a live slot rebuilds only itself', (tester) async {
    GlazeModality.reset();
    await pumpGlaze(
      tester,
      SizedBox(
        width: 220,
        child: GlazeNavMenu<String>(items: wall(), value: signal('acme')),
      ),
      size: const Size(260, 200),
    );
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pump();
    expect(FocusManager.instance.primaryFocus?.debugLabel, 'GlazeNavMenu item 1');
    expect(tester.getSemantics(find.bySemanticsLabel('设备')).value, '3/4');

    final rebuilt = <Type>[];
    debugOnRebuildDirtyWidget = (e, _) => rebuilt.add(e.widget.runtimeType);
    addTearDown(() => debugOnRebuildDirtyWidget = null);
    devices.value = '4/4';
    await tester.pump();
    expect(find.text('4/4'), findsOneWidget);
    expect(rebuilt, isNot(contains(GlazeNavMenu<String>)));
    expect(rebuilt.where((t) => t.toString().startsWith('_NavRow')), isEmpty);
  });

  // A parent rebuilds the menu with new items (a slot appears) in the
  // same frame the value changes. The rebuild hands new layer objects; the
  // highlight keeps its motions and slides on (no disposed-ticker start).
  testWidgets('a rebuild with new items in the frame the value changes keeps the route sliding', (tester) async {
    final alert = signal(false);
    final value = signal<String?>('now');
    await pumpGlaze(
      tester,
      SizedBox(
        width: 220,
        child: Reactive(
          builder: (context) => GlazeNavMenu<String>(
            items: [
              GlazeNavItem(
                value: 'now',
                label: '现在',
                icon: iconGauge,
                trailing: alert.value ? (context, lit) => const Text('!') : null,
              ),
              const GlazeNavItem(value: 'nodes', label: '节点', icon: iconEarth),
              const GlazeNavItem(value: 'changes', label: '变更', icon: iconGitBranch),
            ],
            value: value,
          ),
        ),
      ),
      size: const Size(260, 160),
    );
    await tester.pump(const Duration(milliseconds: 500));
    alert.value = true;
    value.value = 'nodes';
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(tester.takeException(), isNull);
    await tester.pumpAndSettle();
    expect(find.text('!'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
