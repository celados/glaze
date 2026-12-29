import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(320, 300);

Widget _menu({
  Signal<bool>? open,
  required List<GlazeMenuEntry> items,
  GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange,
  Size size = _size,
}) {
  // Its own Overlay inside the golden's boundary, so the popup is captured.
  return SizedBox(
    width: size.width,
    height: size.height,
    child: Overlay(initialEntries: [OverlayEntry(builder: (context) => _scene(open, items, onOpenChange))]),
  );
}

Widget _scene(
  Signal<bool>? open,
  List<GlazeMenuEntry> items, [
  GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange,
]) {
  return Align(
    alignment: Alignment.topCenter,
    child: Padding(
      padding: const EdgeInsets.only(top: 16),
      child: GlazeMenu(
        open: open,
        items: items,
        onOpenChange: open == null ? onOpenChange : writes(open, onOpenChange),
        trigger: (context, t) => GlazeButton(
          label: 'Profiles',
          variant: GlazeButtonVariant.tertiary,
          trailingIcon: iconChevronDown,
          focusNode: t.focusNode,
          autofocus: true,
          active: t.open,
          onPressed: t.toggle,
        ),
      ),
    ),
  );
}

List<GlazeMenuEntry> _basic(List<String> log) => [
  GlazeMenuItem(label: 'Rename', onSelect: () => log.add('rename')),
  GlazeMenuItem(label: 'Duplicate', onSelect: () => log.add('duplicate')),
  GlazeMenuItem(label: 'Archive', disabled: Readable.constant(true), onSelect: () => log.add('archive')),
  GlazeMenuItem(label: 'Delete', onSelect: () => log.add('delete')),
];

Future<void> _open(WidgetTester tester) async {
  await tester.tap(find.text('Profiles'));
  await tester.pumpAndSettle();
}

Finder _row(String label) => find.text(label);

Widget _tile(String letter) => Container(
  key: ValueKey('tile-$letter'),
  width: 20,
  height: 20,
  alignment: Alignment.center,
  color: const Color(0xFF808080),
  child: Text(letter),
);

void main() {
  setUp(GlazeModality.reset);

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;

      testWidgets('closed trigger $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(items: _basic([])),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'menu/closed-$m');
      });

      testWidgets('open at rest $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(items: _basic([])),
          mode: mode,
          size: _size,
        );
        await _open(tester);
        await expectGolden(tester, 'menu/open-$m');
      });

      testWidgets('submenu open $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(
            items: [
              GlazeMenuItem(label: 'Rename', icon: iconPencil, onSelect: () {}),
              GlazeMenuSubmenu(
                label: 'Share',
                icon: iconShare2,
                items: [
                  GlazeMenuItem(label: 'Copy link', icon: iconLink, onSelect: () {}),
                  GlazeMenuItem(label: 'Email', icon: iconMail, onSelect: () {}),
                ],
              ),
              GlazeMenuItem(label: 'Delete', icon: iconTrash, destructive: true, onSelect: () {}),
            ],
            size: const Size(640, 300),
          ),
          mode: mode,
          size: const Size(640, 300),
        );
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.pumpAndSettle();
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
        await tester.pumpAndSettle();
        await expectGolden(tester, 'menu/submenu-$m');
      });

      testWidgets('hover $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(items: _basic([])),
          mode: mode,
          size: _size,
        );
        await _open(tester);
        final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        await mouse.addPointer(location: Offset.zero);
        addTearDown(mouse.removePointer);
        await mouse.moveTo(tester.getCenter(_row('Duplicate')));
        await tester.pumpAndSettle();
        await expectGolden(tester, 'menu/hover-$m');
      });

      testWidgets('keyboard ring $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(items: _basic([])),
          mode: mode,
          size: _size,
        );
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.pumpAndSettle();
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.pumpAndSettle();
        await expectGolden(tester, 'menu/keyboard-$m');
      });

      testWidgets('disabled item $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(items: _basic([])),
          mode: mode,
          size: _size,
        );
        await _open(tester);
        await expectGolden(tester, 'menu/disabled-$m');
      });

      testWidgets('checkbox and radio $m', (tester) async {
        final notify = signal(true);
        final mute = signal(false);
        final group = signal('b');
        await pumpGlaze(
          tester,
          _menu(
            items: [
              GlazeMenuCheckboxItem(label: 'Notifications', checked: notify),
              GlazeMenuCheckboxItem(label: 'Mute', checked: mute),
              const GlazeMenuSeparator(),
              GlazeMenuRadioGroup<String>(
                value: group,
                options: const [
                  GlazeMenuRadioOption(value: 'a', label: 'Hong Kong'),
                  GlazeMenuRadioOption(value: 'b', label: 'Tokyo'),
                  GlazeMenuRadioOption(value: 'c', label: 'Singapore'),
                ],
              ),
            ],
          ),
          mode: mode,
          size: _size,
        );
        await _open(tester);
        await expectGolden(tester, 'menu/checked-$m');
      });

      testWidgets('workspace switcher: leading tiles, checked fill and tick, action row $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(
            items: [
              GlazeMenuRadioGroup<String>(
                value: signal('a'),
                options: [
                  for (final (v, l) in [('a', 'Acme Inc'), ('b', 'Fluid Labs'), ('c', 'Personal')])
                    GlazeMenuRadioOption(value: v, label: l, leading: (context, lit) => _tile(l[0])),
                ],
              ),
              GlazeMenuItem(label: 'New workspace', icon: iconPlus, onSelect: () {}),
            ],
          ),
          mode: mode,
          size: _size,
        );
        await _open(tester);
        await expectGolden(tester, 'menu/workspace-$m');
      });

      testWidgets('separator and group label, shortcut $m', (tester) async {
        await pumpGlaze(
          tester,
          _menu(
            items: [
              const GlazeMenuGroupLabel('Profiles'),
              GlazeMenuItem(label: 'Personal', icon: iconCircle, description: 'ethan@example.com'),
              GlazeMenuItem(label: 'Work', icon: iconCircle),
              const GlazeMenuSeparator(),
              GlazeMenuItem(label: 'Settings', shortcut: '⌘,'),
              GlazeMenuItem(label: 'Sign out', destructive: true, icon: iconX),
            ],
          ),
          mode: mode,
          size: _size,
        );
        await _open(tester);
        await expectGolden(tester, 'menu/groups-$m');
      });
    }
  });

  group('behavior', () {
    testWidgets('opens by click and external write; closed content is unmounted', (tester) async {
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic([])),
        size: _size,
      );
      expect(_row('Rename'), findsNothing);
      await _open(tester);
      expect(open.value, isTrue);
      expect(_row('Rename'), findsOneWidget);
      open.value = false;
      await tester.pumpAndSettle();
      expect(_row('Rename'), findsNothing);
      open.value = true;
      await tester.pumpAndSettle();
      expect(_row('Rename'), findsOneWidget);
    });

    for (final key in [LogicalKeyboardKey.enter, LogicalKeyboardKey.space, LogicalKeyboardKey.arrowDown]) {
      testWidgets('${key.keyLabel} on the trigger opens and focuses the first row', (tester) async {
        final log = <String>[];
        await pumpGlaze(tester, _menu(items: _basic(log)), size: _size);
        await tester.sendKeyEvent(key);
        await tester.pumpAndSettle();
        expect(_row('Rename'), findsOneWidget);
        await tester.sendKeyEvent(LogicalKeyboardKey.enter);
        await tester.pumpAndSettle();
        expect(log, ['rename']);
      });
    }

    testWidgets('ArrowUp on the trigger opens on the last row', (tester) async {
      final log = <String>[];
      await pumpGlaze(tester, _menu(items: _basic(log)), size: _size);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(log, ['delete']);
    });

    testWidgets('arrows loop and reach disabled rows, which do nothing; Home and End', (tester) async {
      final log = <String>[];
      await pumpGlaze(tester, _menu(items: _basic(log)), size: _size);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      // Rename -> Duplicate -> Archive (disabled, still reached) -> Delete ->
      // loops to Rename -> back to Delete.
      for (var i = 0; i < 4; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(log, ['delete']);

      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'RawMenu row 2', reason: 'Archive holds focus');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(log, ['delete'], reason: 'a disabled row does not run');
      expect(_row('Archive'), findsOneWidget, reason: 'and the menu stays open');

      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.sendKeyEvent(LogicalKeyboardKey.space);
      await tester.pumpAndSettle();
      expect(log, ['delete', 'rename']);
    });

    testWidgets('typeahead finds a row by name', (tester) async {
      final log = <String>[];
      await pumpGlaze(tester, _menu(items: _basic(log)), size: _size);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD, character: 'd');
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyE, character: 'e');
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyE);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(log, ['delete']);
    });

    testWidgets('Enter closes and returns focus to the trigger', (tester) async {
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic([])),
        size: _size,
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(_row('Rename'), findsNothing);
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'RawMenu trigger');
    });

    testWidgets('Escape closes and returns focus to the trigger', (tester) async {
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic([])),
        size: _size,
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'RawMenu trigger');
    });

    testWidgets('Escape closes a pointer-opened menu', (tester) async {
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic([])),
        size: _size,
      );
      await _open(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });

    testWidgets('Tab closes', (tester) async {
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic([])),
        size: _size,
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });

    testWidgets('outside click closes', (tester) async {
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic([])),
        size: _size,
      );
      await _open(tester);
      await tester.tapAt(const Offset(4, 280));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });

    testWidgets('clicking a row selects and closes; a disabled row does nothing', (tester) async {
      final log = <String>[];
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(open: open, items: _basic(log)),
        size: _size,
      );
      await _open(tester);
      await tester.tap(_row('Archive'));
      await tester.pumpAndSettle();
      expect(log, isEmpty);
      expect(open.value, isTrue);
      await tester.tap(_row('Duplicate'));
      await tester.pumpAndSettle();
      expect(log, ['duplicate']);
      expect(open.value, isFalse);
    });

    testWidgets('checkbox and radio rows write their signals and keep the menu open', (tester) async {
      final notify = signal(false);
      final group = signal('a');
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(
          open: open,
          items: [
            GlazeMenuCheckboxItem(label: 'Notifications', checked: notify, onCheckedChange: writes(notify)),
            GlazeMenuRadioGroup<String>(
              value: group,
              onValueChange: writes(group),
              options: const [
                GlazeMenuRadioOption(value: 'a', label: 'Alpha'),
                GlazeMenuRadioOption(value: 'b', label: 'Beta'),
              ],
            ),
          ],
        ),
        size: _size,
      );
      await _open(tester);
      await tester.tap(_row('Notifications'));
      await tester.pumpAndSettle();
      expect(notify.value, isTrue);
      expect(open.value, isTrue);
      await tester.tap(_row('Beta'));
      await tester.pumpAndSettle();
      expect(group.value, 'b');
      expect(open.value, isTrue);
      // Keyboard: ArrowUp to Alpha, Space chooses it.
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.sendKeyEvent(LogicalKeyboardKey.space);
      await tester.pumpAndSettle();
      expect(group.value, 'a');
      // External writes are followed.
      notify.value = false;
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
    });

    testWidgets('a leading slot is centered on the icon axis, toned, and does not move the label', (tester) async {
      await pumpGlaze(
        tester,
        _menu(
          items: [
            GlazeMenuRadioGroup<String>(
              value: signal('a'),
              options: [
                GlazeMenuRadioOption(value: 'a', label: 'Acme', leading: (context, lit) => _tile('A')),
                const GlazeMenuRadioOption(value: 'b', label: 'Plain', icon: iconPlus),
              ],
            ),
          ],
        ),
        size: _size,
      );
      await _open(tester);
      final tile = tester.getRect(find.byKey(const ValueKey('tile-A')));
      // The scene draws at 2x: the tile is 20 logical, 40 on screen.
      expect(tile.size, const Size(40, 40));
      // The 16px icon slot's center: the tile overflows it evenly, and both
      // labels start where the slot ends.
      final acme = tester.getTopLeft(_row('Acme'));
      final plain = tester.getTopLeft(_row('Plain'));
      expect(acme.dx, closeTo(plain.dx, 0.01));
      expect(tile.center.dx, closeTo(acme.dx - 2 * (8 + 8), 1));
      final tone = tester.widget<DefaultTextStyle>(
        find.ancestor(of: find.byKey(const ValueKey('tile-A')), matching: find.byType(DefaultTextStyle)).first,
      );
      expect(tone.style.color, isNotNull, reason: 'the slot takes the row tone');
    });

    testWidgets('an action row after a radio group runs its callback, closes the menu, keeps the value', (
      tester,
    ) async {
      final group = signal('a');
      final open = signal(false);
      final log = <String>[];
      await pumpGlaze(
        tester,
        _menu(
          open: open,
          items: [
            GlazeMenuRadioGroup<String>(
              value: group,
              options: [
                GlazeMenuRadioOption(value: 'a', label: 'Acme', leading: (context, lit) => _tile('A')),
                GlazeMenuRadioOption(value: 'b', label: 'Fluid', leading: (context, lit) => _tile('F')),
              ],
            ),
            GlazeMenuItem(label: 'New workspace', icon: iconPlus, onSelect: () => log.add('new')),
          ],
        ),
        size: _size,
      );
      await _open(tester);
      await tester.tap(_row('New workspace'));
      await tester.pumpAndSettle();
      expect(log, ['new']);
      expect(group.value, 'a');
      expect(open.value, isFalse);
    });

    testWidgets('an icon and a leading slot together are refused', (tester) async {
      expect(
        () => GlazeMenuItem(label: 'x', icon: iconPlus, leading: (context, lit) => const SizedBox()),
        throwsAssertionError,
      );
    });
  });

  group('funnel and submenus', () {
    List<GlazeMenuEntry> share(List<String> log, {Signal<bool>? subOpen}) => [
      GlazeMenuItem(label: 'Rename', onSelect: () => log.add('rename')),
      GlazeMenuSubmenu(
        label: 'Share',
        open: subOpen,
        items: [
          GlazeMenuItem(label: 'Copy link', onSelect: () => log.add('copy')),
          GlazeMenuItem(label: 'Email', onSelect: () => log.add('email')),
        ],
      ),
      GlazeMenuItem(label: 'Delete', onSelect: () => log.add('delete')),
    ];

    testWidgets('every user change asks with its reason; a canceled Escape keeps it open', (tester) async {
      final reasons = <MenuOpenReason>[];
      var refuse = false;
      final open = signal(false);
      await pumpGlaze(
        tester,
        _menu(
          open: open,
          items: _basic([]),
          onOpenChange: (_, d) {
            reasons.add(d.reason);
            if (refuse) d.cancel();
          },
        ),
        size: _size,
      );
      await _open(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      await _open(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pumpAndSettle();
      await _open(tester);
      await tester.tapAt(const Offset(10, 290));
      await tester.pumpAndSettle();
      await _open(tester);
      await tester.tap(_row('Rename'));
      await tester.pumpAndSettle();
      expect(reasons, [
        MenuOpenReason.triggerPress,
        MenuOpenReason.escapeKey,
        MenuOpenReason.triggerPress,
        MenuOpenReason.focusOut,
        MenuOpenReason.triggerPress,
        MenuOpenReason.outsidePress,
        MenuOpenReason.triggerPress,
        MenuOpenReason.itemPress,
      ]);
      await _open(tester);
      refuse = true;
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(_row('Rename'), findsOneWidget);
    });

    testWidgets('the arrow toward a submenu opens it on its first row; the arrow back returns to its row', (
      tester,
    ) async {
      final log = <String>[];
      await pumpGlaze(tester, _menu(items: share(log)), size: _size);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(_row('Copy link'), findsOneWidget);
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'RawMenu row 0');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.pumpAndSettle();
      expect(_row('Copy link'), findsNothing);
      expect(_row('Rename'), findsOneWidget, reason: 'only the submenu closed');
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'RawMenu row 1', reason: 'back on Share');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(_row('Copy link'), findsNothing, reason: 'Escape closes one level');
      expect(_row('Rename'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(log, ['email']);
      expect(_row('Rename'), findsNothing, reason: 'a choice closes every level');
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'RawMenu trigger');
    });

    testWidgets('resting the pointer on a submenu row opens it; a press inside it is not outside', (tester) async {
      final log = <String>[];
      await pumpGlaze(tester, _menu(items: share(log)), size: _size);
      await _open(tester);
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: tester.getCenter(_row('Rename')));
      await mouse.moveTo(tester.getCenter(_row('Share')));
      await tester.pump(const Duration(milliseconds: 50));
      expect(_row('Copy link'), findsNothing, reason: 'not before the delay');
      await tester.pump(const Duration(milliseconds: 60));
      await tester.pumpAndSettle();
      expect(_row('Copy link'), findsOneWidget);
      await mouse.moveTo(tester.getCenter(_row('Copy link')));
      await tester.pumpAndSettle();
      await tester.tap(_row('Copy link'));
      await tester.pumpAndSettle();
      expect(log, ['copy']);
      expect(_row('Rename'), findsNothing);
    });
  });

  group('account menu', () {
    List<GlazeMenuEntry> account() => [
      GlazeMenuRadioGroup<String>(
        label: 'Account',
        value: signal('a'),
        options: const [
          GlazeMenuRadioOption(value: 'a', label: 'ethan@example.com'),
          GlazeMenuRadioOption(value: 'b', label: 'work@example.com'),
        ],
      ),
      const GlazeMenuSeparator(),
      GlazeMenuItem(label: 'Import', onSelect: () {}),
      GlazeMenuItem(label: 'Sign out', destructive: true, onSelect: () {}),
    ];

    Widget above(List<GlazeMenuEntry> items, {double height = 300}) => SizedBox(
      width: 320,
      height: height,
      child: Overlay(
        initialEntries: [
          OverlayEntry(
            builder: (context) => Align(
              alignment: Alignment.bottomCenter,
              child: Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: GlazeMenu(
                  side: GlazeSide.top,
                  items: items,
                  trigger: (context, t) =>
                      GlazeButton(label: 'Me', focusNode: t.focusNode, active: t.open, onPressed: t.toggle),
                ),
              ),
            ),
          ),
        ],
      ),
    );

    testWidgets('entering from below lights the row in place, not from the checked row', (tester) async {
      await pumpGlaze(tester, above(account()), size: const Size(320, 300));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: tester.getCenter(find.text('Me')));
      await mouse.down(tester.getCenter(find.text('Me')));
      await mouse.up();
      await tester.pumpAndSettle();
      // Up from the trigger: the first row reached is the last one.
      await mouse.moveTo(tester.getCenter(find.text('Sign out')));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 16));
      final fluid = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover));
      final row = fluid.rectOf(3)!;
      expect(fluid.debugHighlightRect.top, closeTo(row.top, 0.5), reason: 'no slide from the checked row above');
    });

    testWidgets('a pointer-opened menu shows no focus ring; a shortcut key does not turn it on', (tester) async {
      await pumpGlaze(tester, above(account()), size: const Size(320, 300));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: tester.getCenter(find.text('Me')));
      await mouse.down(tester.getCenter(find.text('Me')));
      await mouse.up();
      await tester.pumpAndSettle();
      await mouse.moveTo(tester.getCenter(find.text('Sign out')));
      await tester.pumpAndSettle();
      // ⌘⇧4 (a screenshot) while a row holds focus.
      await tester.sendKeyDownEvent(LogicalKeyboardKey.metaLeft);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shiftLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.digit4);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shiftLeft);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.metaLeft);
      await tester.pump();
      expect(GlazeModality.keyboard.peek(), isFalse);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
      await tester.pump();
      expect(GlazeModality.keyboard.peek(), isTrue, reason: 'a navigation key does');
    });

    Rect panelOf(WidgetTester tester) => tester.getRect(
      find.ancestor(of: find.text('Row 0', skipOffstage: false), matching: find.byType(SingleChildScrollView)).first,
    );
    final many = [for (var i = 0; i < 12; i++) GlazeMenuItem(label: 'Row $i', onSelect: () {})];

    testWidgets('a tall viewport shows every menu item at once', (tester) async {
      await pumpGlaze(tester, above(many, height: 600), size: const Size(320, 600));
      await tester.tap(find.text('Me'));
      await tester.pumpAndSettle();
      for (var i = 0; i < many.length; i++) {
        expect(_row('Row $i').hitTestable(), findsOneWidget);
      }
    });

    testWidgets('a short viewport scrolls the highlighted row into view', (tester) async {
      await pumpGlaze(tester, above(many, height: 260), size: const Size(320, 260));
      await tester.tap(find.text('Me'));
      await tester.pumpAndSettle();
      final panel = panelOf(tester);
      final trigger = tester.getRect(find.text('Me'));
      expect(panel.bottom, lessThan(trigger.top), reason: 'stays above the trigger, scrolling inside');
      expect(panel.top / 2, greaterThanOrEqualTo(8 - 0.5), reason: 'within the collision padding');
      final last = _row('Row 11').hitTestable();
      expect(last, findsNothing);
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pumpAndSettle();
      expect(last, findsOneWidget);
      expect(_row('Row 0').hitTestable(), findsNothing);
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pumpAndSettle();
      expect(_row('Row 0').hitTestable(), findsOneWidget);
    });
  });

  testWidgets('rebuild with another readable: a checkbox row follows the new checked', (tester) async {
    final a = signal(true), b = signal(false);
    final open = signal(true);
    var checked = a;
    late StateSetter rebuild;
    await pumpGlaze(
      tester,
      SizedBox(
        width: _size.width,
        height: _size.height,
        child: Overlay(
          initialEntries: [
            OverlayEntry(
              builder: (context) => StatefulBuilder(
                builder: (context, set) {
                  rebuild = set;
                  return _scene(open, [GlazeMenuCheckboxItem(label: 'Notifications', checked: checked)]);
                },
              ),
            ),
          ],
        ),
      ),
      size: _size,
      reducedMotion: true,
    );
    await settle(tester);
    final ticked = await pixelsOf(tester);
    rebuild(() => checked = b);
    await settle(tester);
    final rest = await pixelsOf(tester);
    expect(listEquals(ticked, rest), isFalse, reason: 'b is unchecked: the tick and the fill leave');
    b.value = true;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), ticked), isTrue);
    a.value = false;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), ticked), isTrue, reason: 'the old readable no longer drives the row');
    b.value = false;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), rest), isTrue);
  });
}
