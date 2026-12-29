import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

import 'golden.dart';

const _question = 'Why does the tunnel drop every few minutes on the office network?';
const _answer =
    'The keepalive interval is longer than the NAT timeout, so the mapping expires between packets. '
    'Lower it to 25 seconds and the tunnel stays up.';

List<Widget> _actions() => [
  GlazeButton.icon(icon: iconCopy, semanticLabel: 'Copy', onPressed: () {}),
  GlazeButton.icon(icon: iconRefreshCw, semanticLabel: 'Regenerate', onPressed: () {}),
];

Future<void> _hover(WidgetTester tester, Finder over) async {
  final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
  await mouse.addPointer(location: Offset.zero);
  addTearDown(mouse.removePointer);
  await mouse.moveTo(tester.getCenter(over));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
}

// The effective opacity: the product of every Opacity above [of].
double _opacityOf(WidgetTester tester, Finder of) => tester
    .widgetList<Opacity>(find.ancestor(of: of, matching: find.byType(Opacity)))
    .fold(1.0, (a, o) => a * o.opacity);

// Desktop: the meta row reveals on hover (a touch platform always shows it).
void _t(String description, WidgetTesterCallback body) =>
    testWidgets(description, body, variant: TargetPlatformVariant.only(TargetPlatform.macOS));

void main() {
  for (final mode in modes) {
    _t('user message with time and actions (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 400,
          child: GlazeChatMessage(
            role: GlazeChatRole.user,
            entrance: false,
            body: const Text(_question),
            time: 'Wednesday 6:08 PM',
            actions: _actions(),
          ),
        ),
        mode: mode,
        size: const Size(420, 140),
      );
      await _hover(tester, find.text(_question));
      await expectGolden(tester, 'chat_message/user-${mode.name}');
    });

    _t('assistant message with actions (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 400,
          child: GlazeChatMessage(
            role: GlazeChatRole.assistant,
            entrance: false,
            body: const Text(_answer),
            actions: _actions(),
          ),
        ),
        mode: mode,
        size: const Size(420, 150),
      );
      await _hover(tester, find.textContaining('keepalive'));
      await expectGolden(tester, 'chat_message/assistant-${mode.name}');
    });

    _t('meta row at rest and attachments (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 400,
          child: GlazeChatMessage(
            role: GlazeChatRole.user,
            entrance: false,
            attachments: [
              for (var i = 0; i < 2; i++)
                const SizedBox.square(
                  dimension: 48,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: Color(0x22808080),
                      borderRadius: BorderRadius.all(Radius.circular(8)),
                    ),
                  ),
                ),
            ],
            body: const Text('See the attached configs.'),
            time: '6:08 PM',
            actions: _actions(),
          ),
        ),
        mode: mode,
        size: const Size(420, 170),
      );
      await expectGolden(tester, 'chat_message/attachments-${mode.name}');
    });
  }

  _t('role and author are announced; body can come from a builder', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      SizedBox(
        width: 300,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const GlazeChatMessage(role: GlazeChatRole.user, entrance: false, body: Text('Hello')),
            GlazeChatMessage(
              role: GlazeChatRole.assistant,
              entrance: false,
              author: 'Acme',
              bodyBuilder: (context) => const Text('Hi there'),
            ),
          ],
        ),
      ),
      size: const Size(320, 160),
    );
    expect(find.bySemanticsLabel('You'), findsOneWidget);
    expect(find.bySemanticsLabel('Acme'), findsOneWidget);
    expect(find.text('Hi there'), findsOneWidget);
    handle.dispose();
  });

  _t('the meta row reserves its height and fades in on hover', (tester) async {
    await pumpGlaze(
      tester,
      SizedBox(
        width: 300,
        child: GlazeChatMessage(
          role: GlazeChatRole.assistant,
          entrance: false,
          body: const Text('Reply'),
          actions: _actions(),
        ),
      ),
    );
    final before = tester.getSize(find.byType(GlazeChatMessage));
    final copy = find.bySemanticsLabel('Copy');
    expect(_opacityOf(tester, find.byType(GlazeButton).first), 0);
    await _hover(tester, find.text('Reply'));
    expect(_opacityOf(tester, find.byType(GlazeButton).first), 1);
    expect(tester.getSize(find.byType(GlazeChatMessage)), before);
    expect(copy, findsAny);
  });

  _t('the entrance plays once, at mount, not on rebuild', (tester) async {
    late StateSetter rebuild;
    var tick = 0;
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: GlazeTheme(
          data: GlazeThemeData(),
          child: StatefulBuilder(
            builder: (context, set) {
              rebuild = set;
              return SizedBox(
                width: 300,
                child: GlazeChatMessage(role: GlazeChatRole.user, body: Text('Hi $tick')),
              );
            },
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 40));
    final mid = _opacityOf(tester, find.textContaining('Hi'));
    expect(mid, inExclusiveRange(0, 1));
    final transform = tester.widget<Transform>(
      find.ancestor(of: find.textContaining('Hi'), matching: find.byType(Transform)).first,
    );
    expect(transform.transform.getTranslation().y, greaterThan(0));
    await tester.pump(const Duration(seconds: 1));
    expect(_opacityOf(tester, find.textContaining('Hi')), 1);
    rebuild(() => tick++);
    await tester.pump();
    expect(find.text('Hi 1'), findsOneWidget);
    expect(_opacityOf(tester, find.textContaining('Hi')), 1);
  });

  _t('entrance: false starts settled', (tester) async {
    await pumpGlaze(
      tester,
      const SizedBox(
        width: 300,
        child: GlazeChatMessage(role: GlazeChatRole.assistant, entrance: false, body: Text('Hi')),
      ),
    );
    expect(_opacityOf(tester, find.text('Hi')), 1);
  });

  _t('reduced motion keeps the fade and drops travel and scale', (tester) async {
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: GlazeTheme(
            data: GlazeThemeData(),
            child: const SizedBox(
              width: 300,
              child: GlazeChatMessage(role: GlazeChatRole.user, body: Text('Hi')),
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 40));
    expect(_opacityOf(tester, find.text('Hi')), inExclusiveRange(0, 1));
    final transform = tester.widget<Transform>(
      find.ancestor(of: find.text('Hi'), matching: find.byType(Transform)).first,
    );
    expect(transform.transform.isIdentity(), isTrue);
    await tester.pump(const Duration(seconds: 1));
    expect(_opacityOf(tester, find.text('Hi')), 1);
  });

  _t('a user bubble hugs its text and sits at the end', (tester) async {
    await pumpGlaze(
      tester,
      const SizedBox(
        key: ValueKey('frame'),
        width: 300,
        child: GlazeChatMessage(role: GlazeChatRole.user, entrance: false, body: Text('Hi')),
      ),
      size: const Size(320, 100),
    );
    final box = tester.getRect(
      find.descendant(of: find.byType(GlazeChatMessage), matching: find.byType(DecoratedBox)).first,
    );
    expect(box.width, lessThan(100));
    expect(box.right, closeTo(tester.getRect(find.byKey(const ValueKey('frame'))).right, 1));
  });
}
