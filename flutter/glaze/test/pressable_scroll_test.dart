// GlazePressable activates through a tap recognizer in the gesture arena: a
// scroll that wins the pointer never activates the row under the finger
// (behavior-layer.md section 8).
import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill_flutter/rill_flutter.dart';

void main() {
  late List<String> pressed;
  late Map<int, bool> held;

  Widget list() => Directionality(
    textDirection: TextDirection.ltr,
    child: MediaQuery(
      data: const MediaQueryData(),
      child: ListView(
        children: [
          for (var i = 0; i < 30; i++)
            GlazePressable(
              onActivate: (source) => pressed.add('$i ${source.name}'),
              builder: (context, s) => Reactive(
                builder: (context) {
                  held[i] = s.pressed.value;
                  return SizedBox(height: 50, child: Text('row $i'));
                },
              ),
            ),
        ],
      ),
    ),
  );

  setUp(() {
    pressed = [];
    held = {};
  });

  testWidgets('a short tap activates', (tester) async {
    await tester.pumpWidget(list());
    await tester.tap(find.text('row 2'));
    await tester.pump();
    expect(pressed, ['2 touch']);
    expect(held[2], isFalse);
  });

  testWidgets('a drag that scrolls, then lifts over the same row, activates nothing', (tester) async {
    await tester.pumpWidget(list());
    final start = tester.getCenter(find.text('row 3'));
    final g = await tester.startGesture(start);
    await g.moveBy(const Offset(0, -30));
    await tester.pump();
    await g.moveBy(const Offset(0, 25));
    await tester.pump();
    // The finger is back inside row 3 when it lifts.
    expect(tester.getRect(find.text('row 3').first).inflate(25).contains(start + const Offset(0, -5)), isTrue);
    await g.up();
    await tester.pump();
    expect(pressed, isEmpty);
    expect(held.values.any((v) => v), isFalse);
  });

  testWidgets('a long press shows pressed; a scroll after it cancels without activating', (tester) async {
    await tester.pumpWidget(list());
    final g = await tester.startGesture(tester.getCenter(find.text('row 4')));
    await tester.pump(kPressTimeout + const Duration(milliseconds: 20));
    expect(held[4], isTrue, reason: 'pressed once the press deadline passed');
    await g.moveBy(const Offset(0, -40));
    await tester.pump();
    expect(held[4], isFalse, reason: 'the scroll won: the tap was cancelled');
    await g.up();
    await tester.pump();
    expect(pressed, isEmpty);
  });

  testWidgets('a scroll that wins before the press deadline never shows pressed', (tester) async {
    await tester.pumpWidget(list());
    final g = await tester.startGesture(tester.getCenter(find.text('row 5')));
    await tester.pump(const Duration(milliseconds: 20));
    await g.moveBy(const Offset(0, -40));
    await tester.pump();
    await tester.pump(kPressTimeout);
    expect(held.values.any((v) => v), isFalse);
    await g.up();
    await tester.pump();
    expect(pressed, isEmpty);
  });

  testWidgets('a mouse shows pressed on down (no drag competes) and activates on up', (tester) async {
    await tester.pumpWidget(list());
    final g = await tester.startGesture(tester.getCenter(find.text('row 1')), kind: PointerDeviceKind.mouse);
    await tester.pump();
    expect(held[1], isTrue);
    await g.up();
    await tester.pump();
    expect(held[1], isFalse);
    expect(pressed, ['1 mouse']);
  });
}
