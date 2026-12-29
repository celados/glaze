import 'dart:ui' show Tristate;

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

Widget _button({
  String label = 'Ethan Huo',
  String? description,
  GlazeSidebarButtonSize size = GlazeSidebarButtonSize.md,
  Readable<bool>? active,
  Readable<bool>? disabled,
  VoidCallback? onPressed,
}) => SizedBox(
  width: 224,
  child: GlazeSidebarMenuButton(
    label: label,
    description: description,
    size: size,
    icon: size == GlazeSidebarButtonSize.lg ? null : iconInbox,
    leading: size == GlazeSidebarButtonSize.lg ? const GlazeAvatar(name: 'Ethan Huo') : null,
    trailingIcon: iconChevronsUpDown,
    active: active,
    disabled: disabled,
    onPressed: onPressed,
  ),
);

/// The account row of the gallery (example/lib/pages/sidebar.dart), at the foot
/// of a rail, in its own Overlay so the menu is captured.
Widget _account(Signal<bool> open, Signal<String> account) => SizedBox(
  width: 240,
  height: 440,
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Align(
          alignment: Alignment.bottomCenter,
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: GlazeMenu(
              open: open,
              onOpenChange: (v, _) => open.value = v,
              side: GlazeSide.top,
              sideOffset: 8,
              trigger: (context, t) => GlazeSidebarMenuButton(
                size: GlazeSidebarButtonSize.lg,
                leading: const GlazeAvatar(name: 'Ethan Huo'),
                label: 'Ethan Huo',
                description: 'Pro plan',
                trailingIcon: iconChevronsUpDown,
                focusNode: t.focusNode,
                active: t.open,
                expanded: t.open,
                onPressed: t.toggle,
              ),
              items: [
                GlazeMenuRadioGroup<String>(
                  label: 'Account',
                  value: account,
                  onValueChange: (v, _) => account.value = v,
                  options: const [
                    GlazeMenuRadioOption(value: 'personal', label: 'Ethan Huo'),
                    GlazeMenuRadioOption(value: 'team', label: 'Acme Inc'),
                  ],
                ),
                const GlazeMenuSeparator(),
                const GlazeMenuGroupLabel('Subscriptions'),
                GlazeMenuItem(label: 'Upgrade to Max', icon: iconSparkles, onSelect: () {}),
                GlazeMenuItem(label: 'Billing', icon: iconCreditCard, onSelect: () {}),
                const GlazeMenuSeparator(),
                GlazeMenuItem(label: 'Account settings', icon: iconSettings, onSelect: () {}),
                const GlazeMenuSeparator(),
                GlazeMenuItem(label: 'Sign out', icon: iconX, destructive: true, onSelect: () {}),
              ],
            ),
          ),
        ),
      ),
    ],
  ),
);

void main() {
  setUp(GlazeModality.reset);

  testWidgets('sizes: sm 28, md 32 (the nav row), lg 48 with and without a description', (tester) async {
    await pumpGlaze(
      tester,
      SizedBox(
        width: 224,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _button(label: 'sm', size: GlazeSidebarButtonSize.sm),
            _button(label: 'md'),
            _button(label: 'lg', size: GlazeSidebarButtonSize.lg, description: 'Pro plan'),
            _button(label: 'lg-bare', size: GlazeSidebarButtonSize.lg),
            GlazeNavMenu<String>(
              items: const [GlazeNavItem(value: 'a', label: 'nav')],
            ),
          ],
        ),
      ),
      size: const Size(260, 260),
    );
    double heightOf(String label) =>
        tester.getSize(find.ancestor(of: find.text(label).last, matching: find.byType(GlazeSidebarMenuButton))).height;
    expect(heightOf('sm'), 28);
    expect(heightOf('md'), 32);
    expect(heightOf('lg'), 48);
    expect(heightOf('lg-bare'), 48);
    expect(tester.getSize(find.byType(GlazeNavMenu<String>)).height, 32, reason: 'md is a nav row');
  });

  test('a description needs size lg; an icon excludes a leading widget', () {
    expect(() => GlazeSidebarMenuButton(label: 'x', description: 'y'), throwsAssertionError);
    expect(() => GlazeSidebarMenuButton(label: 'x', icon: iconInbox, leading: const SizedBox()), throwsAssertionError);
  });

  testWidgets('semantics: one button named by the label and the description', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, _button(size: GlazeSidebarButtonSize.lg, description: 'Pro plan', onPressed: () {}));
    final node = tester.getSemantics(find.bySemanticsLabel('Ethan Huo\nPro plan'));
    expect(node.flagsCollection.isButton, isTrue);
    expect(node.flagsCollection.isEnabled, Tristate.isTrue);
    expect(find.bySemanticsLabel('Ethan Huo'), findsNothing, reason: 'the avatar is decorative');
    handle.dispose();
  });

  testWidgets('presses call onPressed', (tester) async {
    var presses = 0;
    await pumpGlaze(tester, _button(onPressed: () => presses++));
    await tester.tap(find.text('Ethan Huo').last);
    expect(presses, 1);
  });

  testWidgets('disabled does not press', (tester) async {
    var presses = 0;
    await pumpGlaze(tester, _button(onPressed: () => presses++, disabled: Readable.constant(true)));
    await tester.tap(find.text('Ethan Huo').last, warnIfMissed: false);
    expect(presses, 0);
  });

  testWidgets('Enter activates a focused row', (tester) async {
    var presses = 0;
    final node = FocusNode();
    addTearDown(node.dispose);
    await pumpGlaze(
      tester,
      GlazeSidebarMenuButton(label: 'Inbox', focusNode: node, autofocus: true, onPressed: () => presses++),
    );
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    expect(presses, 1);
  });

  testWidgets('active: the label is semibold, then regular again', (tester) async {
    final active = signal(true);
    await pumpGlaze(tester, _button(label: 'Projects', active: active));
    FontWeight? weight() => tester.widget<Text>(find.text('Projects').last).style!.fontWeight;
    expect(weight(), GlazeWeight.semibold.fontWeight);
    active.value = false;
    await tester.pump();
    expect(weight(), GlazeWeight.normal.fontWeight);
  });

  testWidgets('rebuild with another readable: active follows the new one', (tester) async {
    final a = signal(true), b = signal(false);
    final swap = await pumpGlazeSwap<Readable<bool>>(tester, a, (active) => _button(label: 'Projects', active: active));
    final t = GlazeThemeData(mode: GlazeMode.light);
    RenderObject row() => tester.renderObject(
      find.descendant(of: find.byType(GlazeSidebarMenuButton), matching: find.byType(CustomPaint)).first,
    );
    FontWeight? weight() => tester.widget<Text>(find.text('Projects').last).style!.fontWeight;
    expect(row(), paints..rrect(color: t.colors.active));
    expect(weight(), GlazeWeight.semibold.fontWeight);
    await swap(b);
    expect(row(), isNot(paints..rrect()), reason: 'b is false: the fill leaves with the swap');
    expect(weight(), GlazeWeight.normal.fontWeight);
    b.value = true;
    await settle(tester);
    expect(row(), paints..rrect(color: t.colors.active));
    expect(weight(), GlazeWeight.semibold.fontWeight);
    a.value = false;
    await settle(tester);
    expect(row(), paints..rrect(color: t.colors.active), reason: 'the old readable no longer drives the row');
    b.value = false;
    await settle(tester);
    expect(row(), isNot(paints..rrect()));
  });

  testWidgets('rebuild with another readable: disabled follows the new one', (tester) async {
    final a = signal(false), b = signal(true);
    final swap = await pumpGlazeSwap<Readable<bool>>(tester, a, (disabled) => _button(disabled: disabled));
    RenderObject row() => tester.renderObject(
      find.descendant(of: find.byType(GlazeSidebarMenuButton), matching: find.byType(CustomPaint)).first,
    );
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    addTearDown(mouse.removePointer);
    final center = tester.getCenter(find.byType(GlazeSidebarMenuButton));
    await mouse.moveTo(center);
    await settle(tester);
    expect(row(), paints..rrect(), reason: 'a is enabled: the hover fill');
    await swap(b);
    await settle(tester);
    expect(row(), isNot(paints..rrect()), reason: 'b is disabled: the pointer over it lights nothing');
    b.value = false;
    await settle(tester);
    await mouse.moveTo(Offset.zero);
    await mouse.moveTo(center);
    await settle(tester);
    expect(row(), paints..rrect(), reason: 'b is enabled now');
    a.value = true;
    await settle(tester);
    expect(row(), paints..rrect(), reason: 'the old readable no longer drives the row');
    b.value = true;
    await settle(tester);
    expect(row(), isNot(paints..rrect()));
  });

  testWidgets('a menu trigger: opens on press, wears active while open, returns focus on close', (tester) async {
    final open = signal(false);
    await pumpGlaze(tester, _account(open, signal('personal')), size: const Size(240, 440));
    final trigger = find.byType(GlazeSidebarMenuButton);
    FontWeight? weight() =>
        tester.widget<Text>(find.descendant(of: trigger, matching: find.text('Ethan Huo')).last).style!.fontWeight;
    expect(weight(), GlazeWeight.normal.fontWeight);
    expect(find.text('Sign out'), findsNothing);

    await tester.tap(trigger);
    await tester.pumpAndSettle();
    expect(open.peek(), isTrue);
    expect(find.text('Sign out'), findsOneWidget);
    expect(find.text('Subscriptions'), findsOneWidget);
    expect(weight(), GlazeWeight.semibold.fontWeight);

    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(open.peek(), isFalse);
    expect(find.text('Sign out'), findsNothing);
    expect(weight(), GlazeWeight.normal.fontWeight);
    expect(
      Focus.of(tester.element(find.descendant(of: trigger, matching: find.text('Ethan Huo')).last)).hasPrimaryFocus,
      isTrue,
    );
  });

  testWidgets('a group label is a header', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, const SizedBox(width: 224, child: GlazeSidebarGroupLabel('Workspace')));
    final node = tester.getSemantics(find.bySemanticsLabel('Workspace'));
    expect(node.flagsCollection.isHeader, isTrue);
    handle.dispose();
  });

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;

      testWidgets('account row at rest ($m)', (tester) async {
        await pumpGlaze(tester, _account(signal(false), signal('personal')), mode: mode, size: const Size(240, 440));
        await expectGolden(tester, 'sidebar_menu/account-rest-$m');
      });

      testWidgets('account row with the menu open ($m)', (tester) async {
        await pumpGlaze(tester, _account(signal(false), signal('personal')), mode: mode, size: const Size(240, 440));
        await tester.tap(find.byType(GlazeSidebarMenuButton));
        await tester.pumpAndSettle();
        await expectGolden(tester, 'sidebar_menu/account-open-$m');
      });

      testWidgets('rows: sizes, active, hover, disabled ($m)', (tester) async {
        await pumpGlaze(
          tester,
          SizedBox(
            width: 224,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const GlazeSidebarGroupLabel('Workspace'),
                GlazeSidebarMenuButton(label: 'Inbox', icon: iconInbox, onPressed: () {}),
                GlazeSidebarMenuButton(
                  label: 'Projects',
                  icon: iconFolder,
                  active: Readable.constant(true),
                  onPressed: () {},
                ),
                GlazeSidebarMenuButton(
                  label: 'Archive',
                  size: GlazeSidebarButtonSize.sm,
                  icon: iconPanelLeft,
                  onPressed: () {},
                ),
                GlazeSidebarMenuButton(label: 'Billing', icon: iconCreditCard, disabled: Readable.constant(true)),
              ],
            ),
          ),
          mode: mode,
          size: const Size(260, 200),
        );
        final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        addTearDown(mouse.removePointer);
        await mouse.addPointer(location: tester.getCenter(find.text('Inbox').last));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        await expectGolden(tester, 'sidebar_menu/rows-$m');
      });
    }
  });
}
