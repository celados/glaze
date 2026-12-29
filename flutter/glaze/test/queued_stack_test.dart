// GlazeQueuedStack: the collapsed pile's geometry, the fan-out on hover and
// focus, the ↳ marker and the overflow count, edit / remove / Send now, the
// reorder (keys and drag), leaving cards, no rebuild per animation frame,
// reduced motion, semantics.
import 'package:flutter/foundation.dart' show TargetPlatform, debugDefaultTargetPlatformOverride;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

const _size = Size(420, 300);

List<QueuedMessage> _items(int n) => [
  for (var i = 0; i < n; i++) QueuedMessage(id: 'q$i', text: const ['First', 'Second', 'Third', 'Fourth', 'Fifth'][i]),
];

Widget _stack({
  required Readable<List<QueuedMessage>> queue,
  bool steer = false,
  List<QueuedMessage>? edited,
  List<QueuedMessage>? removed,
  List<QueuedMessage>? steered,
  GlazeChangeCallback<List<QueuedMessage>, InputMessageQueueReason>? onQueueChange,
}) => SizedBox(
  width: 420,
  height: 280,
  child: Stack(
    children: [
      Positioned(
        left: 0,
        right: 0,
        bottom: 20,
        child: GlazeQueuedStack(
          queue: queue,
          onQueueChange: onQueueChange,
          onEdit: (q) => edited?.add(q),
          onRemove: (q) => removed?.add(q),
          onSteer: steer ? (q) => steered?.add(q) : null,
        ),
      ),
    ],
  ),
);

bool _isCard(Widget w) => w is ReactiveTransform && w.alignment != null;

RenderReactiveTransform _card(WidgetTester tester, String text) => tester.renderObject<RenderReactiveTransform>(
  find.ancestor(of: find.text(text), matching: find.byWidgetPredicate(_isCard)),
);

double _y(WidgetTester tester, String text) => _card(tester, text).matrix.getTranslation().y;

double _scale(WidgetTester tester, String text) => _card(tester, text).matrix.storage[0];

double _opacity(WidgetTester tester, String text) => tester
    .renderObject<RenderReactiveOpacity>(
      find.ancestor(of: find.text(text), matching: find.byType(ReactiveOpacity)).first,
    )
    .opacity;

Future<TestGesture> _hover(WidgetTester tester, Finder at) async {
  final gesture = await tester.createGesture(kind: PointerDeviceKind.mouse);
  await gesture.addPointer(location: const Offset(1, 1));
  addTearDown(gesture.removePointer);
  await tester.pump();
  await gesture.moveTo(tester.getCenter(at));
  await tester.pump();
  return gesture;
}

void _desktop() {
  debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
  addTearDown(() => debugDefaultTargetPlatformOverride = null);
}

void _focusCard(WidgetTester tester, String text) => Focus.of(tester.element(find.text(text))).requestFocus();

Finder get _marker => find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconCornerDownRight);

void main() {
  late Signal<List<QueuedMessage>> queue;
  setUp(() => queue = signal(_items(4)));

  group('collapsed', () {
    testWidgets('cards pile: 12px higher and 0.05 smaller each, two peeks, the rest hidden', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      expect(
        [
          for (final t in ['First', 'Second', 'Third', 'Fourth']) _y(tester, t),
        ],
        [0, -12, -24, -24],
      );
      expect(
        [
          for (final t in ['First', 'Second', 'Third', 'Fourth']) _scale(tester, t),
        ],
        [closeTo(1, 1e-9), closeTo(0.95, 1e-9), closeTo(0.9, 1e-9), closeTo(0.9, 1e-9)],
      );
      expect(
        [
          for (final t in ['First', 'Second', 'Third', 'Fourth']) _opacity(tester, t),
        ],
        [1, 1, 1, 0],
      );
      expect(tester.getSize(find.byType(GlazeQueuedStack)).height, 44 + 2 * 12);
      expect(GlazeQueuedStack.collapsedHeight(4), 68);
      expect(GlazeQueuedStack.collapsedHeight(1), 44);
      expect(GlazeQueuedStack.collapsedHeight(0), 0);
    });

    testWidgets('the ↳ marker sits at the head; the count shows only past the peeks', (tester) async {
      _desktop();
      queue.value = _items(3);
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      expect(_marker, findsOneWidget);
      expect(_opacity(tester, '3'), 0, reason: 'three cards all show: no count');
      queue.value = _items(4);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('4'), findsOneWidget);
      expect(_opacity(tester, '4'), 1);
      queue.value = _items(2);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(_opacity(tester, '2'), 0);
    });

    testWidgets('card height is 44, 38 at the compact step', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: signal(_items(1))), size: _size);
      expect(tester.getSize(find.byType(GlazeQueuedStack)).height, 44);
      await pumpGlaze(
        tester,
        _stack(queue: signal(_items(1))),
        size: _size,
        theme: GlazeThemeData(size: GlazeSizeName.compact),
      );
      expect(tester.getSize(find.byType(GlazeQueuedStack)).height, 38);
    });

    testWidgets('an empty queue draws nothing', (tester) async {
      await pumpGlaze(tester, _stack(queue: signal(const <QueuedMessage>[])), size: _size);
      expect(tester.getSize(find.byType(GlazeQueuedStack)).height, 0);
      expect(_marker, findsNothing);
    });
  });

  group('expanded', () {
    testWidgets('hover fans the cards into a list (gap 8); leaving collapses', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      final gesture = await _hover(tester, find.text('First'));
      await tester.pump(const Duration(milliseconds: 500));
      expect(
        [
          for (final t in ['First', 'Second', 'Third', 'Fourth']) _y(tester, t),
        ],
        [0, -52, -104, -156],
      );
      expect(
        [
          for (final t in ['First', 'Second', 'Third', 'Fourth']) _opacity(tester, t),
        ],
        [1, 1, 1, 1],
      );
      expect(_scale(tester, 'Fourth'), closeTo(1, 1e-9));
      expect(tester.getSize(find.byType(GlazeQueuedStack)).height, 4 * 44 + 3 * 8);
      await gesture.moveTo(const Offset(2, 2));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(
        [
          for (final t in ['First', 'Second', 'Third']) _y(tester, t),
        ],
        [0, -12, -24],
      );
    });

    testWidgets('focus fans them out too', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      _focusCard(tester, 'Second');
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(_y(tester, 'Third'), -104);
    });

    testWidgets('touch: a tap on a collapsed card expands and pins it; the chevron collapses', (tester) async {
      // The test platform is Android: touch.
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      await tester.tap(find.text('First'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(_y(tester, 'Second'), -52);
      await tester.tap(find.bySemanticsLabel('Collapse queued messages'));
      await tester.pump(const Duration(milliseconds: 400));
      // The tap focused the button; blur so only the pin could hold it open.
      FocusManager.instance.primaryFocus?.unfocus();
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(_y(tester, 'Second'), -12);
      handle.dispose();
    });
  });

  group('actions', () {
    testWidgets('pencil and × call onEdit and onRemove; Send now only with onSteer', (tester) async {
      _desktop();
      final edited = <QueuedMessage>[], removed = <QueuedMessage>[];
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        _stack(queue: queue, edited: edited, removed: removed),
        size: _size,
      );
      await _hover(tester, find.text('First'));
      await tester.pump(const Duration(milliseconds: 500));
      expect(find.bySemanticsLabel('Send now: First'), findsNothing);
      await tester.tap(find.bySemanticsLabel('Edit: First'));
      await tester.pump();
      await tester.tap(find.bySemanticsLabel('Remove: First'));
      await tester.pump();
      expect([for (final q in edited) q.id], ['q0']);
      expect([for (final q in removed) q.id], ['q0']);
      handle.dispose();
    });

    testWidgets('Send now calls onSteer, and shows only with it', (tester) async {
      _desktop();
      final steered = <QueuedMessage>[];
      final handle2 = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        _stack(queue: queue, steer: true, steered: steered),
        size: _size,
      );
      await _hover(tester, find.text('First'));
      await tester.pump(const Duration(milliseconds: 500));
      await tester.tap(find.bySemanticsLabel('Send now: First'));
      await tester.pump();
      expect([for (final q in steered) q.id], ['q0']);
      handle2.dispose();
    });

    testWidgets('keys: Enter edits, Delete removes', (tester) async {
      _desktop();
      final edited = <QueuedMessage>[], removed = <QueuedMessage>[];
      await pumpGlaze(
        tester,
        _stack(queue: queue, edited: edited, removed: removed),
        size: _size,
      );
      _focusCard(tester, 'Second');
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyEvent(LogicalKeyboardKey.delete);
      expect([for (final q in edited) q.id], ['q1']);
      expect([for (final q in removed) q.id], ['q1']);
    });

    testWidgets('a double click on the text edits', (tester) async {
      _desktop();
      final edited = <QueuedMessage>[];
      await pumpGlaze(
        tester,
        _stack(queue: queue, edited: edited),
        size: _size,
      );
      await tester.tap(find.text('First'));
      await tester.pump(const Duration(milliseconds: 50));
      await tester.tap(find.text('First'));
      await tester.pump(const Duration(milliseconds: 400));
      expect([for (final q in edited) q.id], ['q0']);
    });

    testWidgets('a removed card leaves after its exit; the rest close up', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      queue.value = [queue.peek()[1], queue.peek()[2], queue.peek()[3]];
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 40));
      expect(find.text('First'), findsOneWidget, reason: 'still fading out');
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('First'), findsNothing);
      expect(_y(tester, 'Second'), 0);
    });
  });

  group('reorder', () {
    testWidgets('Alt+ArrowUp moves a card visually up (later in the queue), ArrowDown back', (tester) async {
      _desktop();
      final reasons = <InputMessageQueueReason>[];
      await pumpGlaze(
        tester,
        _stack(
          queue: queue,
          onQueueChange: (q, d) {
            reasons.add(d.reason);
            queue.value = q;
          },
        ),
        size: _size,
      );
      _focusCard(tester, 'First');
      await tester.pump();
      await tester.sendKeyDownEvent(LogicalKeyboardKey.alt);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.pump();
      expect([for (final q in queue.peek()) q.id], ['q1', 'q0', 'q2', 'q3']);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.alt);
      await tester.pump();
      expect([for (final q in queue.peek()) q.id], ['q0', 'q1', 'q2', 'q3']);
      expect(reasons, [InputMessageQueueReason.moveKey, InputMessageQueueReason.moveKey]);
      await tester.pump(const Duration(milliseconds: 500));
    });

    testWidgets('a read-only queue: the move is asked, the order is the app\'s until it follows', (tester) async {
      _desktop();
      final asked = <List<String>>[];
      final shown = computed(() => queue.value);
      await pumpGlaze(
        tester,
        _stack(queue: shown, onQueueChange: (q, d) => asked.add([for (final m in q) m.id])),
        size: _size,
      );
      _focusCard(tester, 'First');
      await tester.pump();
      await tester.sendKeyDownEvent(LogicalKeyboardKey.alt);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.alt);
      await tester.pump();
      expect(asked, [
        ['q1', 'q0', 'q2', 'q3'],
      ]);
      expect([for (final q in queue.peek()) q.id], ['q0', 'q1', 'q2', 'q3']);
      queue.value = [queue.peek()[1], queue.peek()[0], ...queue.peek().skip(2)];
      await tester.pump(const Duration(milliseconds: 500));
      expect([for (final q in shown.peek()) q.id], ['q1', 'q0', 'q2', 'q3']);
    });

    testWidgets('a canceled move keeps the order', (tester) async {
      _desktop();
      await pumpGlaze(
        tester,
        _stack(queue: queue, onQueueChange: (q, d) => d.cancel()),
        size: _size,
      );
      _focusCard(tester, 'First');
      await tester.pump();
      await tester.sendKeyDownEvent(LogicalKeyboardKey.alt);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.alt);
      expect([for (final q in queue.peek()) q.id], ['q0', 'q1', 'q2', 'q3']);
    });

    testWidgets('dragging a card down while expanded reorders it', (tester) async {
      _desktop();
      final reasons = <InputMessageQueueReason>[];
      await pumpGlaze(
        tester,
        _stack(
          queue: queue,
          onQueueChange: (q, d) {
            reasons.add(d.reason);
            queue.value = q;
          },
        ),
        size: _size,
      );
      final gesture = await _hover(tester, find.text('First'));
      await tester.pump(const Duration(milliseconds: 500));
      // Third sits two slots up; drag it to the bottom (the test surface draws at 2x).
      await gesture.moveTo(tester.getCenter(find.text('Third')));
      await gesture.down(tester.getCenter(find.text('Third')));
      for (var i = 0; i < 16; i++) {
        await gesture.moveBy(const Offset(0, 14));
        await tester.pump(const Duration(milliseconds: 16));
      }
      await gesture.up();
      await tester.pump(const Duration(milliseconds: 500));
      expect([for (final q in queue.peek()) q.id], ['q2', 'q0', 'q1', 'q3']);
      expect(reasons.every((r) => r == InputMessageQueueReason.drag), isTrue);
      expect(_y(tester, 'Third'), 0, reason: 'it settles in its new slot');
    });
  });

  group('motion', () {
    testWidgets('the fan-out rebuilds nothing per frame', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: queue), size: _size);
      await _hover(tester, find.text('First'));
      await tester.pump(); // the hover rebuilds the pile once
      await tester.pump(); // the watches start the spring
      var rebuilds = 0;
      debugOnRebuildDirtyWidget = (_, _) => rebuilds++;
      addTearDown(() => debugOnRebuildDirtyWidget = null);
      for (var i = 0; i < 5; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(_y(tester, 'Third'), inExclusiveRange(-104, -24), reason: 'still travelling');
      expect(rebuilds, 0);
    });

    testWidgets('reduced motion jumps', (tester) async {
      _desktop();
      await pumpGlaze(tester, _stack(queue: queue), size: _size, reducedMotion: true);
      await _hover(tester, find.text('First'));
      await tester.pump();
      await tester.pump();
      expect(_y(tester, 'Third'), -104);
      expect(tester.hasRunningAnimations, isFalse);
    });
  });

  testWidgets('semantics: a list of cards, each "Queued message i of n: text"', (tester) async {
    _desktop();
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, _stack(queue: queue), size: _size);
    expect(find.bySemanticsLabel('Queued messages'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('Queued message 1 of 4: First')), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('Queued message 3 of 4: Third')), findsOneWidget);
    handle.dispose();
  });

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      Widget scene() => SizedBox(
        width: 420,
        height: 340,
        child: Stack(
          children: [
            Align(
              alignment: Alignment.bottomCenter,
              child: Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: SizedBox(
                  width: 420 - 16,
                  child: GlazeInputMessage(
                    status: Readable.constant(InputMessageStatus.streaming),
                    queue: queue,
                    showQueue: false,
                    steer: true,
                    onStop: (_) {},
                    placeholder: 'Message Acme',
                  ),
                ),
              ),
            ),
            Positioned(
              left: 8,
              right: 8,
              bottom: 8 + 90,
              child: GlazeQueuedStack(queue: queue, onEdit: (_) {}, onRemove: (_) {}, onSteer: (_) {}),
            ),
          ],
        ),
      );

      testWidgets('collapsed with 4 queued', (tester) async {
        _desktop();
        queue.value = _items(4);
        await pumpGlaze(tester, scene(), mode: mode, size: const Size(420, 360));
        await expectGolden(tester, 'queued_stack/collapsed-${mode.name}');
      });

      testWidgets('expanded', (tester) async {
        _desktop();
        queue.value = _items(4);
        await pumpGlaze(tester, scene(), mode: mode, size: const Size(420, 360));
        await _hover(tester, find.text('First'));
        await tester.pump(const Duration(milliseconds: 600));
        await expectGolden(tester, 'queued_stack/expanded-${mode.name}');
      });
    });
  }
}
