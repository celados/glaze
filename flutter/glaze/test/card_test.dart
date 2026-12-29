import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _items = [
  ('Account', 'Profile, email and sign-in methods'),
  ('Appearance', 'Theme, density and motion'),
  ('Privacy', 'Permissions and data export'),
  ('Search', 'Indexing and shortcuts'),
];

Widget _card(
  int i, {
  VoidCallback? onPressed,
  Readable<bool>? selected,
  Readable<bool>? disabled,
  bool media = true,
  bool footer = true,
  bool dismissible = false,
  bool inline = false,
  FocusNode? focusNode,
}) {
  final item = _items[i % _items.length];
  return GlazeCard(
    label: item.$1,
    onPressed: onPressed ?? () {},
    selected: selected,
    disabled: disabled,
    focusNode: focusNode,
    dismissible: dismissible,
    dismissOnHover: false,
    children: [
      if (media) GlazeCardMedia(icon: iconCircle),
      GlazeCardHeader(children: [GlazeCardTitle(item.$1), GlazeCardDescription(item.$2)]),
      if (footer)
        GlazeCardFooter(
          children: [
            const GlazeCardButton(label: 'Connect'),
            if (!inline) const GlazeCardButton(label: 'Get started', variant: GlazeCardButtonVariant.primary),
          ],
        ),
    ],
  );
}

Widget _stackedCard(int i, {Readable<bool>? selected, bool footer = true}) {
  final item = _items[i % _items.length];
  return GlazeCard(
    label: item.$1,
    onPressed: () {},
    selected: selected,
    children: [
      GlazeCardHeader(
        children: [
          GlazeCardMedia(icon: iconCircle),
          GlazeCardTitle(item.$1),
          GlazeCardDescription(item.$2),
        ],
      ),
      if (footer)
        const GlazeCardFooter(
          children: [
            GlazeCardButton(label: 'Get started', variant: GlazeCardButtonVariant.primary),
            GlazeCardButton(label: 'Learn more', variant: GlazeCardButtonVariant.secondary),
            GlazeCardButton(label: 'Connect'),
          ],
        ),
    ],
  );
}

void main() {
  for (final mode in modes) {
    testWidgets('basic inline group (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 420,
          child: GlazeCardGroup(
            orientation: GlazeCardOrientation.inline,
            children: [for (var i = 0; i < 4; i++) _card(i, inline: true)],
          ),
        ),
        mode: mode,
        size: const Size(460, 340),
      );
      await expectGolden(tester, 'card/basic-${mode.name}');
    });

    testWidgets('outlined inline group (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 420,
          child: GlazeCardGroup(
            orientation: GlazeCardOrientation.inline,
            border: GlazeCardBorder.outlined,
            children: [for (var i = 0; i < 3; i++) _card(i, inline: true)],
          ),
        ),
        mode: mode,
        size: const Size(460, 260),
      );
      await expectGolden(tester, 'card/outlined-${mode.name}');
    });

    testWidgets('grid, outlined and separated (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 560,
          child: GlazeCardGroup(
            columns: 2,
            border: GlazeCardBorder.outlined,
            separated: true,
            children: [for (var i = 0; i < 4; i++) _stackedCard(i)],
          ),
        ),
        mode: mode,
        size: const Size(600, 350),
      );
      await expectGolden(tester, 'card/grid-separated-${mode.name}');
    });

    testWidgets('joined grid with dividers (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 560,
          child: GlazeCardGroup(columns: 2, children: [for (var i = 0; i < 4; i++) _stackedCard(i, footer: false)]),
        ),
        mode: mode,
        size: const Size(600, 300),
      );
      await expectGolden(tester, 'card/grid-joined-${mode.name}');
    });

    testWidgets('selected (${mode.name})', (tester) async {
      final sel = signal(true);
      await pumpGlaze(
        tester,
        SizedBox(
          width: 420,
          child: GlazeCardGroup(
            orientation: GlazeCardOrientation.inline,
            children: [for (var i = 0; i < 3; i++) _card(i, selected: i == 1 ? sel : null, footer: false)],
          ),
        ),
        mode: mode,
        size: const Size(460, 260),
      );
      await expectGolden(tester, 'card/selected-${mode.name}');
    });

    testWidgets('standalone, compose and dismissible (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 360,
          child: GlazeCard(
            dismissible: true,
            dismissOnHover: false,
            onDismiss: () {},
            children: [
              const GlazeCardHeader(children: [GlazeCardEyebrow('NEW'), GlazeCardTitle('Fluid Functionalism')]),
              GlazeCardContent(
                children: [
                  GlazeCardFeature(icon: iconCheck, title: 'Magnetic hover', description: 'One highlight per list'),
                  GlazeCardFeature(icon: iconCircle, title: 'Springs'),
                ],
              ),
              GlazeCardFooter(
                children: [
                  GlazeCardButton(label: 'Get started', variant: GlazeCardButtonVariant.primary, onPressed: () {}),
                  GlazeCardButton(
                    label: 'Docs',
                    variant: GlazeCardButtonVariant.link,
                    icon: iconChevronDown,
                    iconAtEnd: true,
                  ),
                ],
              ),
            ],
          ),
        ),
        mode: mode,
        size: const Size(400, 300),
      );
      await expectGolden(tester, 'card/standalone-${mode.name}');
    });

    testWidgets('disabled (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 420,
          child: GlazeCardGroup(
            orientation: GlazeCardOrientation.inline,
            children: [
              _card(0, inline: true),
              _card(1, inline: true, disabled: Readable.constant(true)),
            ],
          ),
        ),
        mode: mode,
        size: const Size(460, 180),
      );
      await expectGolden(tester, 'card/disabled-${mode.name}');
    });

    for (final state in ['hover', 'focus']) {
      testWidgets('group $state (${mode.name})', (tester) async {
        GlazeModality.reset();
        final node = FocusNode();
        addTearDown(node.dispose);
        await pumpGlaze(
          tester,
          SizedBox(
            width: 420,
            child: GlazeCardGroup(
              orientation: GlazeCardOrientation.inline,
              children: [
                for (var i = 0; i < 3; i++)
                  _card(i, inline: true, media: false, footer: false, focusNode: i == 1 ? node : null),
              ],
            ),
          ),
          mode: mode,
          size: const Size(460, 260),
        );
        if (state == 'focus') {
          // Keyboard modality (a navigation key; a modifier alone does not count), focus on the second card.
          await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
          node.requestFocus();
        } else {
          final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
          await mouse.addPointer(location: tester.getCenter(find.text('Appearance').last));
          await mouse.moveTo(tester.getCenter(find.text('Appearance').last));
          addTearDown(mouse.removePointer);
        }
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 500));
        await expectGolden(tester, 'card/$state-${mode.name}');
      });
    }
  }

  testWidgets('a pressable card activates; a nested button stays independent', (tester) async {
    var card = 0, button = 0;
    await pumpGlaze(
      tester,
      GlazeCard(
        label: 'Account',
        onPressed: () => card++,
        children: [
          const GlazeCardHeader(children: [GlazeCardTitle('Account')]),
          GlazeCardFooter(
            children: [GlazeCardButton(label: 'Connect', onPressed: () => button++)],
          ),
        ],
      ),
      size: const Size(360, 200),
    );
    await tester.tap(find.text('Account').last);
    expect((card, button), (1, 0));
    await tester.tap(find.text('Connect'));
    expect((card, button), (1, 1));
  });

  testWidgets('disabled blocks presses; semantics carry label and selected', (tester) async {
    final handle = tester.ensureSemantics();
    final disabled = signal(false);
    final selected = signal(true);
    var presses = 0;
    await pumpGlaze(
      tester,
      GlazeCard(
        label: 'Plan',
        onPressed: () => presses++,
        disabled: disabled,
        selected: selected,
        children: const [
          GlazeCardHeader(children: [GlazeCardTitle('Plan')]),
        ],
      ),
      size: const Size(360, 160),
    );
    final node = tester.getSemantics(find.byType(GlazePressable));
    expect(node.label, contains('Plan'));
    expect(node.flagsCollection.isSelected.toBoolOrNull(), isTrue);
    await tester.tap(find.byType(GlazeCard));
    expect(presses, 1);
    disabled.value = true;
    await tester.pump();
    await tester.tap(find.byType(GlazeCard), warnIfMissed: false);
    expect(presses, 1);
    handle.dispose();
  });

  testWidgets('dismiss is hidden until hover, then calls onDismiss', (tester) async {
    var dismissed = 0;
    await pumpGlaze(
      tester,
      GlazeCard(
        dismissible: true,
        onDismiss: () => dismissed++,
        children: const [
          GlazeCardHeader(children: [GlazeCardTitle('Promo')]),
        ],
      ),
      size: const Size(360, 160),
    );
    double opacity() => tester
        .widget<Opacity>(find.ancestor(of: find.byType(GlazePressable), matching: find.byType(Opacity)).first)
        .opacity;
    expect(opacity(), 0);
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: const Offset(1, 1));
    addTearDown(mouse.removePointer);
    await mouse.moveTo(tester.getCenter(find.text('Promo').last));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 200));
    expect(opacity(), 1);
    await tester.tap(find.bySemanticsLabel('Dismiss'));
    expect(dismissed, 1);
  });

  testWidgets('toggling selected repaints the card without rebuilding the group', (tester) async {
    final selected = signal(false);
    var builds = 0;
    await pumpGlaze(
      tester,
      GlazeCardGroup(
        children: [
          GlazeCard(
            onPressed: () {},
            selected: selected,
            children: [
              Builder(
                builder: (context) {
                  builds++;
                  return const GlazeCardHeader(children: [GlazeCardTitle('A')]);
                },
              ),
            ],
          ),
        ],
      ),
      size: const Size(360, 160),
    );
    final before = builds;
    selected.value = true;
    await tester.pump(const Duration(milliseconds: 200));
    expect(builds, before);
  });

  testWidgets('rebuild with another readable: selected follows the new one', (tester) async {
    final a = signal(true), b = signal(false);
    final swap = await pumpGlazeSwap<Readable<bool>>(
      tester,
      a,
      (selected) => SizedBox(width: 320, child: _card(0, selected: selected, media: false, footer: false)),
      size: const Size(360, 160),
      reducedMotion: true,
    );
    final picked = await pixelsOf(tester);
    await swap(b);
    final rest = await pixelsOf(tester);
    expect(listEquals(picked, rest), isFalse, reason: 'b is not selected: the fill and the semibold title leave');
    b.value = true;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), picked), isTrue);
    a.value = false;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), picked), isTrue, reason: 'the old readable no longer drives the card');
    b.value = false;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), rest), isTrue);
  });
}
