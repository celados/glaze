import 'dart:ui' show Tristate;

import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart' show AgentRegistry;
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _long =
    'The search returned nine files; the two that matter are the pressable, which owns focus and the keys, and the '
    'theme, whose size ladder the rows read.';

GlazeThinkingStep _step(
  String id, {
  GlazeThinkingStatus status = GlazeThinkingStatus.complete,
  Readable<GlazeThinkingStatus>? live,
  String? description,
  GlazeThinkingDetails? details,
  GlazeIconData? icon,
  WidgetBuilder? content,
}) => GlazeThinkingStep(
  id: id,
  label: id,
  description: description,
  details: details,
  icon: icon,
  status: live ?? Readable.constant(status),
  content: content,
);

Widget _wrap(Widget child, {double width = 300}) => SizedBox(width: width, child: child);

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 600));
}

Future<List<int>> _pixels(WidgetTester tester) async {
  final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('golden')));
  final bytes = await tester.runAsync(() async {
    final image = await boundary.toImage();
    final data = await image.toByteData();
    image.dispose();
    return data!.buffer.asUint8List();
  });
  return bytes!;
}

Future<void> tab(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  if (FocusManager.instance.primaryFocus == null) {
    FocusScope.of(tester.element(find.byType(Overlay).first)).nextFocus();
  }
  await tester.pump();
}

void main() {
  final all = [
    _step('Read the request', description: 'Two files and a question.'),
    _step('Search the codebase', status: GlazeThinkingStatus.active, icon: iconSearch),
    _step('Write the summary', status: GlazeThinkingStatus.pending),
  ];
  final withDetails = [
    _step(
      'Read the request',
      description: 'Two files and a question.',
      details: const GlazeThinkingDetails(
        summary: 'Looked at 3 files',
        lines: ['pressable.dart', 'theme.dart'],
        defaultOpen: true,
      ),
    ),
    _step('Search the codebase', description: _long, icon: iconSearch),
  ];

  for (final mode in modes) {
    Future<void> shot(
      WidgetTester tester,
      String name,
      List<GlazeThinkingStep> steps, {
      bool open = true,
      Size size = const Size(320, 200),
    }) async {
      await pumpGlaze(
        tester,
        _wrap(GlazeThinkingSteps(steps: Readable.constant(steps), defaultOpen: open)),
        mode: mode,
        size: size,
        reducedMotion: true,
      );
      await expectGolden(tester, 'thinking_steps/$name-${mode.name}');
    }

    testWidgets('complete (${mode.name})', (tester) async {
      await shot(tester, 'complete', [
        _step('Read the request', description: 'Two files and a question.'),
        _step('Wrote the summary'),
      ]);
    });
    testWidgets('active shimmers, still under reduced motion (${mode.name})', (tester) async {
      await shot(tester, 'active', [
        _step('Read the request'),
        _step('Search the codebase', status: GlazeThinkingStatus.active),
      ]);
    });
    testWidgets('pending draws nothing (${mode.name})', (tester) async {
      await shot(tester, 'pending', [
        _step('Read the request'),
        _step('Not yet', status: GlazeThinkingStatus.pending),
      ], size: const Size(320, 120));
    });
    testWidgets('icons, details and a long description (${mode.name})', (tester) async {
      await shot(tester, 'details', withDetails, size: const Size(320, 360));
    });
    testWidgets('collapsed (${mode.name})', (tester) async {
      await shot(tester, 'collapsed', all, open: false, size: const Size(320, 64));
    });
  }

  testWidgets('adding a step does not rebuild the others', (tester) async {
    final builds = <String, int>{};
    GlazeThinkingStep counted(String id) => _step(
      id,
      content: (context) {
        builds[id] = (builds[id] ?? 0) + 1;
        return const SizedBox(height: 4);
      },
    );
    final a = counted('a'), b = counted('b');
    final list = signal<List<GlazeThinkingStep>>([a, b]);
    await pumpGlaze(tester, _wrap(GlazeThinkingSteps(steps: list)), size: const Size(320, 240));
    await _settle(tester);
    expect(builds, {'a': 1, 'b': 1});
    list.value = [a, b, counted('c')];
    await _settle(tester);
    expect(builds, {'a': 1, 'b': 1, 'c': 1});
    expect(find.text('c'), findsOneWidget);
  });

  testWidgets('a status change repaints only its step, and the connector moves to the new last step', (tester) async {
    final builds = <String, int>{};
    final status = signal(GlazeThinkingStatus.active);
    final next = signal(GlazeThinkingStatus.pending);
    GlazeThinkingStep counted(String id, Readable<GlazeThinkingStatus> s) => _step(
      id,
      live: s,
      content: (context) {
        builds[id] = (builds[id] ?? 0) + 1;
        return const SizedBox(height: 4);
      },
    );
    final steps = [
      counted('a', Readable.constant(GlazeThinkingStatus.complete)),
      counted('b', status),
      counted('c', next),
    ];
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant(steps))),
      size: const Size(320, 240),
      reducedMotion: true,
    );
    await _settle(tester);
    expect(find.text('c'), findsNothing, reason: 'pending is not drawn');
    expect(find.text('b…'), findsWidgets);
    final before = Map.of(builds);
    status.value = GlazeThinkingStatus.complete;
    await tester.pump();
    expect(find.text('b'), findsOneWidget);
    expect(find.text('b…'), findsNothing);
    expect(builds, before);
    next.value = GlazeThinkingStatus.active;
    await _settle(tester);
    expect(find.text('c…'), findsWidgets);
    expect(builds, before);
  });

  testWidgets('rebuild with another readable: a replaced step follows its new status', (tester) async {
    final a = signal(GlazeThinkingStatus.active), b = signal(GlazeThinkingStatus.pending);
    final steps = signal([_step('a', live: a)]);
    await pumpGlaze(tester, _wrap(GlazeThinkingSteps(steps: steps)), size: const Size(320, 160), reducedMotion: true);
    await settle(tester);
    expect(find.text('a…'), findsWidgets);
    steps.value = [_step('a', live: b)];
    await settle(tester);
    expect(find.text('a…'), findsNothing, reason: 'b is pending: the step leaves');
    expect(find.text('a'), findsNothing);
    b.value = GlazeThinkingStatus.active;
    await settle(tester);
    expect(find.text('a…'), findsWidgets);
    b.value = GlazeThinkingStatus.complete;
    await settle(tester);
    expect(find.text('a'), findsOneWidget);
    a.value = GlazeThinkingStatus.pending;
    await settle(tester);
    expect(find.text('a'), findsOneWidget, reason: 'the old readable no longer drives the step');
    b.value = GlazeThinkingStatus.pending;
    await settle(tester);
    expect(find.text('a'), findsNothing);
  });

  testWidgets('rebuild with another readable: the header label follows the new one', (tester) async {
    final a = signal('First'), b = signal('Second');
    final steps = Readable.constant(all);
    final swap = await pumpGlazeSwap<Readable<String>>(
      tester,
      a,
      (label) => _wrap(GlazeThinkingSteps(steps: steps, label: label)),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    expect(find.text('First'), findsWidgets);
    await swap(b);
    expect(find.text('Second'), findsWidgets);
    expect(find.text('First'), findsNothing);
    b.value = 'Third';
    await settle(tester);
    expect(find.text('Third'), findsWidgets);
    a.value = 'Old';
    await settle(tester);
    expect(find.text('Old'), findsNothing);
  });

  testWidgets('click and keyboard toggle the open signal', (tester) async {
    final open = signal(true);
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant(all), open: open, onOpenChange: writes(open))),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    await tester.tap(find.text('Thinking').last);
    await tester.pump();
    expect(open.value, false);
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(open.value, true);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(open.value, false);
  });

  testWidgets('onOpenChange is asked before the write with the reason and source, and may cancel', (tester) async {
    final open = signal(true);
    final log = <(bool, CollapsibleOpenReason, ChangeSource, bool)>[];
    var cancel = true;
    await pumpGlaze(
      tester,
      _wrap(
        GlazeThinkingSteps(
          steps: Readable.constant(all),
          open: open,
          onOpenChange: writes(open, (next, d) {
            log.add((next, d.reason, d.source, open.value));
            if (cancel) d.cancel();
          }),
        ),
      ),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    await tester.tap(find.text('Thinking').last);
    await tester.pump();
    expect(open.value, true, reason: 'canceled');
    cancel = false;
    await tester.tap(find.text('Thinking').last);
    await tester.pump();
    expect(open.value, false);
    open.value = true;
    await tester.pump();
    expect(log.map((e) => e.$1), [false, false], reason: 'an app write is not reported');
    expect(log.map((e) => e.$2).toSet(), {CollapsibleOpenReason.triggerPress});
    expect(log.first.$3, ChangeSource.touch);
    expect(log.first.$4, true, reason: 'asked before the write');
  });

  testWidgets('an agent can open, close and toggle the steps', (tester) async {
    AgentRegistry.enabled = true;
    addTearDown(() {
      AgentRegistry.enabled = false;
      AgentRegistry.reset();
    });
    final open = signal(true);
    await pumpGlaze(
      tester,
      _wrap(
        GlazeThinkingSteps(
          steps: Readable.constant(all),
          open: open,
          onOpenChange: writes(open),
          semanticLabel: 'Steps',
        ),
      ),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    final target = AgentRegistry.find('collapsible', label: 'Steps').single;
    target.call('close');
    expect(open.value, false);
    target.call('toggle');
    expect(open.value, true);
  });

  testWidgets('an internal signal starts at defaultOpen', (tester) async {
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant(all), defaultOpen: false)),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    expect(find.text('Read the request'), findsNothing);
    await tester.tap(find.text('Thinking').last);
    await tester.pump();
    expect(find.text('Read the request'), findsOneWidget);
  });

  testWidgets('the panel height animates, and lands at once under reduced motion', (tester) async {
    final open = signal(true);
    final steps = Readable.constant([_step('a'), _step('b')]);
    Future<double> height() async => tester.getSize(find.byType(GlazeThinkingSteps)).height;

    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: steps, open: open, onOpenChange: writes(open))),
      size: const Size(320, 200),
    );
    await _settle(tester);
    final full = await height();
    open.value = false;
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 40));
    final mid = await height();
    expect(mid, lessThan(full));
    expect(mid, greaterThan(30));
    await _settle(tester);
    final closed = await height();
    expect(closed, lessThan(mid));
    expect(find.text('a'), findsNothing, reason: 'closed and settled: out of the tree walk');
  });

  testWidgets('under reduced motion the panel lands at once', (tester) async {
    final open = signal(true);
    final steps = Readable.constant([_step('a'), _step('b')]);
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: steps, open: open, onOpenChange: writes(open))),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    await _settle(tester);
    double height() => tester.getSize(find.byType(GlazeThinkingSteps)).height;
    final full = height();
    open.value = false;
    await tester.pump();
    expect(height(), lessThan(full));
    expect(find.text('a'), findsNothing);
    open.value = true;
    await tester.pump();
    expect(height(), full);
  });

  testWidgets('a step opens its space on the slow spring after it leaves pending', (tester) async {
    final s = signal(GlazeThinkingStatus.pending);
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant([_step('a', live: s)]))),
      size: const Size(320, 200),
    );
    await _settle(tester);
    final h0 = tester.getSize(find.byType(GlazeThinkingSteps)).height;
    s.value = GlazeThinkingStatus.complete;
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 60));
    final h1 = tester.getSize(find.byType(GlazeThinkingSteps)).height;
    await _settle(tester);
    final h2 = tester.getSize(find.byType(GlazeThinkingSteps)).height;
    expect(h1, greaterThan(h0));
    expect(h1, lessThan(h2));
  });

  testWidgets('the shimmer runs only while an active step is visible; nothing ticks when idle', (tester) async {
    final s = signal(GlazeThinkingStatus.active);
    final open = signal(true);
    await pumpGlaze(
      tester,
      _wrap(
        GlazeThinkingSteps(
          steps: Readable.constant([_step('a', live: s)]),
          open: open,
        ),
      ),
      size: const Size(320, 100),
    );
    await _settle(tester);
    Future<bool> moves() async {
      final a = await _pixels(tester);
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pump(const Duration(milliseconds: 40));
      final b = await _pixels(tester);
      return !listEquals(a, b);
    }

    expect(await moves(), isTrue, reason: 'the loop is running');

    // Complete: the loop is gone and nothing ticks.
    s.value = GlazeThinkingStatus.complete;
    await _settle(tester);
    expect(await moves(), isFalse);
    expect(tester.binding.hasScheduledFrame, isFalse);
    expect(tester.binding.transientCallbackCount, 0);

    // Active again: it runs. Closed: the panel is out of the ticker tree.
    s.value = GlazeThinkingStatus.active;
    await _settle(tester);
    expect(await moves(), isTrue);
    open.value = false;
    await _settle(tester);
    expect(await moves(), isFalse);
    expect(tester.binding.hasScheduledFrame, isFalse);
    expect(tester.binding.transientCallbackCount, 0);
  });

  testWidgets('under reduced motion the loop stops and draws a still frame', (tester) async {
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant([_step('a', status: GlazeThinkingStatus.active)]))),
      size: const Size(320, 100),
      reducedMotion: true,
    );
    await _settle(tester);
    final a = await _pixels(tester);
    await tester.pump(const Duration(milliseconds: 500));
    expect(listEquals(a, await _pixels(tester)), isTrue, reason: 'a still frame');
    expect(tester.binding.hasScheduledFrame, isFalse);
    expect(tester.binding.transientCallbackCount, 0);
  });

  testWidgets('semantics: a list of steps with their status; the active one is a live region', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant(all), semanticLabel: 'Reasoning', defaultOpen: true)),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    await _settle(tester);
    expect(find.bySemanticsLabel('Reasoning'), findsOneWidget);
    final done = tester.getSemantics(find.text('Read the request'));
    expect(done.value, 'Complete');
    final live = tester.getSemantics(find.text('Search the codebase…', skipOffstage: false).first);
    expect(live.value, 'In progress');
    expect(live.flagsCollection.isLiveRegion, isTrue);
    expect(find.bySemanticsLabel(RegExp('Write the summary')), findsNothing, reason: 'pending is not exposed');
    final header = tester.getSemantics(find.byType(GlazePressable));
    expect(header.label, contains('Thinking'));
    expect(header.flagsCollection.isExpanded, Tristate.isTrue);
    handle.dispose();
  });

  testWidgets('the header label is live', (tester) async {
    final label = signal('Thinking');
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant(all), label: label)),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    expect(find.text('Thinking'), findsWidgets);
    label.value = 'Thought for 12 s';
    await tester.pump();
    expect(find.text('Thought for 12 s'), findsWidgets);
  });

  testWidgets('a nested disclosure toggles on its own', (tester) async {
    await pumpGlaze(
      tester,
      _wrap(
        GlazeThinkingSteps(
          steps: Readable.constant([
            _step(
              'a',
              details: const GlazeThinkingDetails(summary: 'Looked at 2 files', lines: ['one.dart', 'two.dart']),
            ),
          ]),
        ),
      ),
      size: const Size(320, 240),
      reducedMotion: true,
    );
    await _settle(tester);
    expect(find.text('one.dart'), findsNothing);
    await tester.tap(find.text('Looked at 2 files').last);
    await tester.pump();
    expect(find.text('one.dart'), findsOneWidget);
    expect(find.text('a'), findsOneWidget);
  });

  testWidgets('mouse hover lights the header without an exception', (tester) async {
    await pumpGlaze(
      tester,
      _wrap(GlazeThinkingSteps(steps: Readable.constant(all))),
      size: const Size(320, 200),
      reducedMotion: true,
    );
    final g = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await g.addPointer(location: tester.getCenter(find.text('Thinking').last));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 120));
    await g.removePointer();
    expect(tester.takeException(), isNull);
  });
}
