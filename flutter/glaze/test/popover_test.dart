import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(360, 260);

Widget _popover({
  Signal<bool>? open,
  bool showClose = false,
  bool modal = false,
  String? title = 'Node details',
  String? description = 'Reachable over the tailnet.',
  GlazeSide side = GlazeSide.bottom,
  GlazeAlign align = GlazeAlign.center,
  GlazeChangeCallback<bool, PopoverOpenReason>? onOpenChange,
  Alignment alignment = Alignment.topCenter,
  WidgetBuilder? content,
}) {
  return SizedBox(
    width: _size.width,
    height: _size.height,
    child: Overlay(
      initialEntries: [
        OverlayEntry(
          builder: (context) => Align(
            alignment: alignment,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: GlazePopover(
                open: open,
                title: title,
                description: description,
                showClose: showClose,
                modal: modal,
                side: side,
                align: align,
                onOpenChange: open == null ? onOpenChange : writes(open, onOpenChange),
                trigger: (context, t) => GlazeButton(
                  label: 'Details',
                  variant: GlazeButtonVariant.tertiary,
                  focusNode: t.focusNode,
                  autofocus: true,
                  active: t.open,
                  onPressed: t.toggle,
                ),
                content:
                    content ??
                    (context) => Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: 8,
                      children: [
                        const Text('Host  mac-studio'),
                        GlazeButton(label: 'Copy name', variant: GlazeButtonVariant.secondary, onPressed: () {}),
                        const GlazePopoverClose(label: 'Done'),
                      ],
                    ),
              ),
            ),
          ),
        ),
      ],
    ),
  );
}

Future<void> _openIt(WidgetTester tester) async {
  await tester.tap(find.text('Details'));
  await tester.pumpAndSettle();
}

void main() {
  setUp(GlazeModality.reset);

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;
      testWidgets('open $m', (tester) async {
        await pumpGlaze(
          tester,
          _popover(open: signal(true)),
          mode: mode,
          size: _size,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'popover/open-$m');
      });
      testWidgets('open with close $m', (tester) async {
        await pumpGlaze(
          tester,
          _popover(open: signal(true), showClose: true),
          mode: mode,
          size: _size,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'popover/close-$m');
      });
    }
  });

  group('behavior', () {
    testWidgets('click opens, content shows', (tester) async {
      await pumpGlaze(tester, _popover(), size: _size);
      expect(find.text('Node details'), findsNothing);
      await _openIt(tester);
      expect(find.text('Node details'), findsOneWidget);
      expect(find.text('Reachable over the tailnet.'), findsOneWidget);
    });

    testWidgets('Enter on the focused trigger opens', (tester) async {
      await pumpGlaze(tester, _popover(), size: _size);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(find.text('Node details'), findsOneWidget);
    });

    testWidgets('focus moves inside, Tab stays, Escape returns it to the trigger', (tester) async {
      await pumpGlaze(tester, _popover(), size: _size);
      await _openIt(tester);
      final panel = find.byKey(const ValueKey('raw-popover-panel'));
      bool inside() {
        final ctx = FocusManager.instance.primaryFocus?.context;
        if (ctx == null) return false;
        return find
            .descendant(of: panel, matching: find.byElementPredicate((e) => identical(e, ctx)), matchRoot: true)
            .evaluate()
            .isNotEmpty;
      }

      expect(inside(), isTrue);
      for (var i = 0; i < 5; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await tester.pump();
        expect(inside(), isTrue, reason: 'Tab $i left the popover');
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Node details'), findsNothing);
      final primary = FocusManager.instance.primaryFocus!;
      expect(find.descendant(of: find.byType(GlazeButton), matching: find.text('Details')), findsOneWidget);
      expect(primary.context!.findAncestorWidgetOfExactType<GlazeButton>()?.label, 'Details');
    });

    testWidgets('an outside press closes', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _popover(open: open), size: _size);
      await _openIt(tester);
      expect(open.value, isTrue);
      await tester.tapAt(const Offset(20, 230));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(find.text('Node details'), findsNothing);
    });

    testWidgets('a close part and the close button close', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _popover(open: open, showClose: true), size: _size);
      await _openIt(tester);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      await _openIt(tester);
      await tester.tap(find.bySemanticsLabel('Close'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });

    testWidgets('open is two-way: writes from the app are followed without onOpenChange', (tester) async {
      final log = <(bool, PopoverOpenReason)>[];
      final open = signal(false);
      await pumpGlaze(
        tester,
        _popover(open: open, onOpenChange: (next, d) => log.add((next, d.reason))),
        size: _size,
      );
      open.value = true;
      await tester.pumpAndSettle();
      expect(find.text('Node details'), findsOneWidget);
      expect(log, isEmpty);
      await tester.tap(find.text('Details'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(log, [(false, PopoverOpenReason.triggerPress)]);
    });

    testWidgets('every user change asks first, with its reason; a cancel keeps it', (tester) async {
      final log = <PopoverOpenReason>[];
      var cancel = false;
      final open = signal(false);
      await pumpGlaze(
        tester,
        _popover(
          open: open,
          onOpenChange: (next, d) {
            log.add(d.reason);
            if (cancel) d.cancel();
          },
        ),
        size: _size,
      );
      await _openIt(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      await _openIt(tester);
      await tester.tapAt(const Offset(20, 230));
      await tester.pumpAndSettle();
      await _openIt(tester);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(log, [
        PopoverOpenReason.triggerPress,
        PopoverOpenReason.escapeKey,
        PopoverOpenReason.triggerPress,
        PopoverOpenReason.outsidePress,
        PopoverOpenReason.triggerPress,
        PopoverOpenReason.closePress,
      ]);
      cancel = true;
      await _openIt(tester);
      expect(open.value, isFalse, reason: 'a canceled open stays closed');
      cancel = false;
      await _openIt(tester);
      cancel = true;
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isTrue, reason: 'a canceled Escape keeps it open');
      expect(find.text('Node details'), findsOneWidget);
    });

    testWidgets('system back asks to close; the route stays', (tester) async {
      final log = <(PopoverOpenReason, ChangeSource)>[];
      final open = signal(false);
      final navigator = GlobalKey<NavigatorState>();
      await pumpGlaze(
        tester,
        WidgetsApp(
          navigatorKey: navigator,
          color: const Color(0xFF000000),
          pageRouteBuilder: <T>(settings, builder) =>
              PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
          home: const SizedBox.expand(),
        ),
        size: _size,
      );
      unawaited(
        navigator.currentState!.push(
          PageRouteBuilder<void>(
            pageBuilder: (_, _, _) => _popover(open: open, onOpenChange: (_, d) => log.add((d.reason, d.source))),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await _openIt(tester);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(log.last, (PopoverOpenReason.back, ChangeSource.system));
      expect(open.value, isFalse);
      expect(navigator.currentState!.canPop(), isTrue, reason: 'the host route stays');
    });

    testWidgets('modal absorbs the page below and dismisses', (tester) async {
      var pressed = 0;
      final open = signal(true);
      await pumpGlaze(
        tester,
        Stack(
          children: [
            Positioned(
              left: 0,
              bottom: 0,
              child: GlazeButton(label: 'Below', onPressed: () => pressed++),
            ),
            _popover(open: open, modal: true),
          ],
        ),
        size: _size,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Below'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(pressed, 0);
      expect(open.value, isFalse);
    });
  });

  group('semantics', () {
    testWidgets('dialog named by the title; trigger expanded', (tester) async {
      final handle = tester.ensureSemantics();
      final open = signal(false);
      await pumpGlaze(tester, _popover(open: open), size: _size);
      // GlazeButton has no `expanded` yet, so the state sits on the node wrapping it.
      dynamic expandedOf() => tester.getSemantics(find.text('Details')).parent!.getSemanticsData().flagsCollection;
      expect(expandedOf().isExpanded != ui.Tristate.none, isTrue);
      expect(expandedOf().isExpanded, ui.Tristate.isFalse);
      await _openIt(tester);
      expect(expandedOf().isExpanded, ui.Tristate.isTrue);
      final node = tester.getSemantics(
        find.byWidgetPredicate((w) => w is Semantics && w.properties.role == SemanticsRole.dialog),
      );
      expect(node.getSemanticsData().role, SemanticsRole.dialog);
      expect(node.getSemanticsData().flagsCollection.scopesRoute, isTrue);
      expect(node.label, 'Node details');
      handle.dispose();
    });
  });
}
