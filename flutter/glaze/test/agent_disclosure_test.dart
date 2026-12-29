import 'dart:ui' as ui;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:glaze/raw.dart' show AgentRegistry, AgentCallError;
// ignore: implementation_imports
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

var _builds = 0;

Widget _disclosure({
  Signal<bool>? open,
  bool defaultOpen = false,
  GlazeChangeCallback<bool, CollapsibleOpenReason>? onOpenChange,
  double body = 80,
}) => SizedBox(
  width: 300,
  child: GlazeAgentDisclosure(
    title: 'Read file',
    summary: '3 results',
    icon: iconChevronDown,
    open: open,
    defaultOpen: defaultOpen,
    onOpenChange: open == null ? onOpenChange : writes(open, onOpenChange),
    content: (context) {
      _builds++;
      return Padding(
        padding: const EdgeInsets.only(top: 6),
        child: SizedBox(height: body, child: const Text('lib/src/patterns/agent_prose.dart')),
      );
    },
  ),
);

double _panelHeight(WidgetTester tester) => tester.getSize(find.byType(GlazeAgentDisclosurePanel)).height;

void main() {
  setUp(() => _builds = 0);

  for (final mode in modes) {
    testWidgets('golden closed (${mode.name})', (tester) async {
      await pumpGlaze(tester, _disclosure(), mode: mode, size: const Size(320, 120));
      await expectGolden(tester, 'agent_disclosure/closed_${mode.name}');
    });
    testWidgets('golden open (${mode.name})', (tester) async {
      await pumpGlaze(tester, _disclosure(defaultOpen: true), mode: mode, size: const Size(320, 120));
      await expectGolden(tester, 'agent_disclosure/open_${mode.name}');
    });
  }

  testWidgets('flush puts the title on the column edge', (tester) async {
    Future<double> left(bool flush) async {
      await pumpGlaze(
        tester,
        Align(
          alignment: Alignment.topLeft,
          child: GlazeAgentDisclosure(title: 'Details', flush: flush, content: (_) => const SizedBox()),
        ),
        mode: modes.first,
        size: const Size(320, 120),
      );
      final x = tester.getTopLeft(find.text('Details')).dx;
      await tester.pumpWidget(const SizedBox());
      return x;
    }

    final padded = await left(false);
    final flush = await left(true);
    expect(flush, 0);
    expect(padded, greaterThan(0));
  });

  testWidgets('toggles by click, Space and Enter and writes the signal', (tester) async {
    final open = signal(false);
    final changes = <(bool, CollapsibleOpenReason, ChangeSource)>[];
    await pumpGlaze(
      tester,
      _disclosure(open: open, onOpenChange: (next, d) => changes.add((next, d.reason, d.source))),
    );
    await tester.tap(find.text('Read file'));
    await tester.pump();
    expect(open.value, isTrue);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(open.value, isFalse);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(open.value, isTrue);
    expect(changes.map((c) => c.$1), [true, false, true]);
    expect(changes.map((c) => c.$2).toSet(), {CollapsibleOpenReason.triggerPress});
    expect(changes.first.$3, ChangeSource.touch);
    expect(changes[1].$3, ChangeSource.keyboard);
    await tester.pumpAndSettle();
  });

  testWidgets('an outside write moves the panel and does not call onOpenChange', (tester) async {
    final open = signal(false);
    final changes = <bool>[];
    await pumpGlaze(tester, _disclosure(open: open, onOpenChange: (next, _) => changes.add(next)));
    open.value = true;
    await tester.pumpAndSettle();
    expect(_panelHeight(tester), 86);
    expect(changes, isEmpty);
  });

  testWidgets('onOpenChange runs before the write and may cancel or override', (tester) async {
    final open = signal(false);
    var cancel = true;
    var seenBefore = true;
    await pumpGlaze(
      tester,
      _disclosure(
        open: open,
        onOpenChange: (next, d) {
          seenBefore = open.value;
          if (cancel) d.cancel();
        },
      ),
    );
    await tester.tap(find.text('Read file'));
    await tester.pump();
    expect(seenBefore, isFalse);
    expect(open.value, isFalse);
    cancel = false;
    await tester.tap(find.text('Read file'));
    await tester.pumpAndSettle();
    expect(open.value, isTrue);
  });

  testWidgets('agent actions open, close and toggle through the funnel', (tester) async {
    AgentRegistry.enabled = true;
    addTearDown(() {
      AgentRegistry.enabled = false;
      AgentRegistry.reset();
    });
    final open = signal(false);
    final log = <(bool, CollapsibleOpenReason, ChangeSource)>[];
    await pumpGlaze(tester, _disclosure(open: open, onOpenChange: (next, d) => log.add((next, d.reason, d.source))));
    final target = AgentRegistry.find('collapsible', label: 'Read file').single;
    expect(target.actions.map((a) => a.id), ['open', 'close', 'toggle']);
    expect(target.canCall('close'), isFalse);
    target.call('open');
    expect(open.value, isTrue);
    expect(() => target.call('open'), throwsA(isA<AgentCallError>()));
    target.call('toggle');
    expect(open.value, isFalse);
    target.call('toggle');
    target.call('close');
    expect(open.value, isFalse);
    expect(log.map((e) => e.$2).toSet(), {CollapsibleOpenReason.imperative});
    expect(log.map((e) => e.$3).toSet(), {ChangeSource.agent});
    await tester.pumpAndSettle();
  });

  testWidgets('the height animates from the measured content', (tester) async {
    await pumpGlaze(tester, _disclosure());
    expect(_panelHeight(tester), 0);
    await tester.tap(find.text('Read file'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 60));
    final mid = _panelHeight(tester);
    expect(mid, greaterThan(0));
    expect(mid, lessThan(86));
    await tester.pump(const Duration(milliseconds: 400));
    expect(_panelHeight(tester), 86);
    await tester.tap(find.text('Read file'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 40));
    expect(_panelHeight(tester), inExclusiveRange(0, 86));
    await tester.pump(const Duration(milliseconds: 300));
    expect(_panelHeight(tester), 0);
  });

  testWidgets('reduced motion lands the height at once', (tester) async {
    await pumpGlaze(tester, _disclosure(), reducedMotion: true);
    await tester.tap(find.text('Read file'));
    await tester.pump();
    expect(_panelHeight(tester), 86);
    await tester.pumpAndSettle();
  });

  testWidgets('the content is built once, with the disclosure, and stays mounted', (tester) async {
    await pumpGlaze(tester, _disclosure());
    expect(_builds, 1);
    expect(find.text('lib/src/patterns/agent_prose.dart', skipOffstage: false), findsOneWidget);
    await tester.tap(find.text('Read file'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Read file'));
    await tester.pumpAndSettle();
    expect(_builds, 1);
  });

  testWidgets('semantics: the header is an expanded / collapsed button; closed content is hidden', (tester) async {
    final handle = tester.ensureSemantics();
    final open = signal(false);
    await pumpGlaze(tester, _disclosure(open: open));
    SemanticsData header() => tester.getSemantics(find.bySemanticsLabel('Read file, 3 results')).getSemanticsData();
    expect(header().flagsCollection.isButton, isTrue);
    expect(header().flagsCollection.isExpanded, ui.Tristate.isFalse);
    expect(find.bySemanticsLabel(RegExp('agent_prose')), findsNothing);
    open.value = true;
    await tester.pumpAndSettle();
    expect(header().flagsCollection.isExpanded, ui.Tristate.isTrue);
    expect(find.bySemanticsLabel(RegExp('agent_prose')), findsOneWidget);
    handle.dispose();
  });

  testWidgets('rebuild with another readable: the panel follows the new open', (tester) async {
    final a = signal(true), b = signal(false);
    final swap = await pumpGlazeSwap<Readable<bool>>(
      tester,
      a,
      (open) => SizedBox(
        width: 300,
        child: GlazeAgentDisclosurePanel(
          open: open,
          child: const SizedBox(height: 80, child: Text('body')),
        ),
      ),
      size: const Size(320, 200),
    );
    expect(_panelHeight(tester), 80);
    await swap(b);
    expect(_panelHeight(tester), 0, reason: 'b is closed');
    b.value = true;
    await settle(tester);
    expect(_panelHeight(tester), 80);
    a.value = false;
    await settle(tester);
    expect(_panelHeight(tester), 80, reason: 'the old readable no longer drives the panel');
    b.value = false;
    await settle(tester);
    expect(_panelHeight(tester), 0);
  });
}
