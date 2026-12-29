// The state params of the overlay and list components (group B): `value` /
// `open` / `snapPoint` is the app's controlled Readable (read, never
// written), `onXChange` the only way to ask, `defaultX` the uncontrolled
// start. For each: (a) controlled with a Signal written in the callback,
// (b) controlled read-only stays put, (c) uncontrolled with a callback that
// cancels and overrides.
import 'dart:ui' show Tristate;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

typedef _Ask = void Function(bool next, ChangeDetails<bool, ChangeReason> details);

Widget _page(Widget child) => SizedBox(
  width: 480,
  height: 360,
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Align(
          alignment: Alignment.topLeft,
          child: Padding(padding: const EdgeInsets.all(16), child: child),
        ),
      ),
    ],
  ),
);

/// One component with an open state: how to build it, what taps its trigger
/// and how to tell it is open.
class _Open {
  _Open(this.name, this.build, this.trigger, this.isOpen, {this.togglesFromTrigger = true});
  final String name;
  final Widget Function(Readable<bool>? open, bool defaultOpen, _Ask? onOpenChange) build;
  final Finder trigger;
  final bool Function(WidgetTester tester) isOpen;

  /// Whether a second press on the trigger closes it (not under a modal).
  final bool togglesFromTrigger;
}

Widget _button(String label, FocusNode focus, VoidCallback onPressed) =>
    GlazeButton(label: label, focusNode: focus, onPressed: onPressed);

final _specs = <_Open>[
  _Open(
    'GlazePopover',
    (open, defaultOpen, ask) => _page(
      GlazePopover(
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        title: 'Popped',
        content: (context) => const Text('body'),
        trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
      ),
    ),
    find.text('Trigger'),
    (tester) => find.text('Popped').evaluate().isNotEmpty,
  ),
  _Open(
    'GlazeMenu',
    (open, defaultOpen, ask) => _page(
      GlazeMenu(
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
        items: [GlazeMenuItem(label: 'Rename')],
      ),
    ),
    find.text('Trigger'),
    (tester) => find.text('Rename').evaluate().isNotEmpty,
  ),
  _Open(
    'GlazeSelect open',
    (open, defaultOpen, ask) => _page(
      GlazeSelect<String>(
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        placeholder: 'Trigger',
        items: const [GlazeSelectItem(value: 'a', label: 'Alpha')],
      ),
    ),
    find.text('Trigger'),
    (tester) => find.text('Alpha').evaluate().isNotEmpty,
    togglesFromTrigger: false,
  ),
  _Open(
    'GlazeAlertDialog',
    (open, defaultOpen, ask) => _page(
      GlazeAlertDialog(
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        title: 'Sure?',
        confirmLabel: 'Yes',
        trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
      ),
    ),
    find.text('Trigger'),
    (tester) => find.text('Sure?').evaluate().isNotEmpty,
    togglesFromTrigger: false,
  ),
  _Open(
    'GlazeDrawer open',
    (open, defaultOpen, ask) => _page(
      GlazeDrawer(
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        title: 'Drawn',
        content: (context) => const Text('body'),
        trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
      ),
    ),
    find.text('Trigger'),
    (tester) => find.text('Drawn').evaluate().isNotEmpty,
    togglesFromTrigger: false,
  ),
  _Open(
    'GlazeAgentDisclosure',
    (open, defaultOpen, ask) => _page(
      GlazeAgentDisclosure(
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        title: 'Trigger',
        content: (context) => const SizedBox(height: 40, child: Text('body')),
      ),
    ),
    find.text('Trigger'),
    _expanded,
  ),
  _Open(
    'GlazeThinkingSteps',
    (open, defaultOpen, ask) => _page(
      GlazeThinkingSteps(
        steps: Readable.constant([
          GlazeThinkingStep(id: 'a', label: 'Looked', status: Readable.constant(GlazeThinkingStatus.complete)),
        ]),
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: ask,
        label: Readable.constant('Trigger'),
      ),
    ),
    find.text('Trigger').first,
    _expanded,
  ),
];

/// Whether a node named Trigger reports an expanded state.
bool _expanded(WidgetTester tester) {
  for (final e in find.bySemanticsLabel('Trigger').evaluate()) {
    final node = tester.getSemantics(find.byElementPredicate((x) => identical(x, e)));
    if (node.getSemanticsData().flagsCollection.isExpanded == Tristate.isTrue) return true;
  }
  return false;
}

Future<void> _tap(WidgetTester tester, Finder f) async {
  await tester.tap(f);
  await tester.pumpAndSettle();
}

void main() {
  for (final s in _specs) {
    group('${s.name}: open / onOpenChange / defaultOpen', () {
      testWidgets('(a) controlled: the app writes its Signal in the callback', (tester) async {
        final handle = tester.ensureSemantics();
        final open = signal(false);
        final asked = <bool>[];
        await pumpGlaze(
          tester,
          s.build(open, false, writes<bool, ChangeReason>(open, (next, _) => asked.add(next))),
          size: const Size(480, 360),
        );
        expect(s.isOpen(tester), isFalse);
        await _tap(tester, s.trigger);
        expect((asked.join(','), open.value, s.isOpen(tester)), ('true', true, true));
        // The app's own write is followed without asking.
        open.value = false;
        await settle(tester);
        expect((asked.join(','), s.isOpen(tester)), ('true', false));
        handle.dispose();
      });

      testWidgets('(b) controlled read-only: asked, never written, follows the app\'s source', (tester) async {
        final handle = tester.ensureSemantics();
        final source = signal(false);
        final shown = computed(() => source.value);
        final asked = <bool>[];
        await pumpGlaze(tester, s.build(shown, true, (next, _) => asked.add(next)), size: const Size(480, 360));
        expect(s.isOpen(tester), isFalse, reason: 'defaultOpen is ignored when controlled');
        await _tap(tester, s.trigger);
        expect((asked.join(','), source.value, s.isOpen(tester)), ('true', false, false));
        source.value = true;
        await settle(tester);
        expect(s.isOpen(tester), isTrue);
        handle.dispose();
      });

      testWidgets('(c) uncontrolled: defaultOpen, then cancel and override decide', (tester) async {
        final handle = tester.ensureSemantics();
        var mode = 'cancel';
        final asked = <bool>[];
        await pumpGlaze(
          tester,
          s.build(null, false, (next, d) {
            asked.add(next);
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(!next);
          }),
          size: const Size(480, 360),
        );
        expect(s.isOpen(tester), isFalse);
        await _tap(tester, s.trigger);
        expect((asked.join(','), s.isOpen(tester)), ('true', false), reason: 'canceled');
        mode = 'override';
        await _tap(tester, s.trigger);
        expect((asked.join(','), s.isOpen(tester)), ('true,true', false), reason: 'overridden to closed');
        mode = 'pass';
        await _tap(tester, s.trigger);
        expect((asked.join(','), s.isOpen(tester)), ('true,true,true', true), reason: 'written by the component');
        handle.dispose();
      });

      testWidgets('defaultOpen: true starts open', (tester) async {
        final handle = tester.ensureSemantics();
        await pumpGlaze(tester, s.build(null, true, null), size: const Size(480, 360));
        await settle(tester);
        expect(s.isOpen(tester), isTrue);
        handle.dispose();
      });
    });
  }

  group('GlazeSelect and GlazeListbox: value / onValueChange / defaultValue', () {
    const items = [GlazeSelectItem(value: 'a', label: 'Alpha'), GlazeSelectItem(value: 'b', label: 'Beta')];

    testWidgets('select (a) controlled with a Signal written in the callback', (tester) async {
      final value = signal<String?>('a');
      await pumpGlaze(
        tester,
        _page(GlazeSelect<String>(items: items, value: value, onValueChange: writes(value))),
        size: const Size(480, 360),
      );
      await _tap(tester, find.text('Alpha'));
      await _tap(tester, find.text('Beta'));
      expect(value.value, 'b');
      expect(find.text('Beta'), findsOneWidget);
    });

    testWidgets('select (b) controlled read-only stays put', (tester) async {
      final value = signal<String?>('a');
      final asked = <String?>[];
      await pumpGlaze(
        tester,
        _page(GlazeSelect<String>(items: items, value: value, onValueChange: (v, _) => asked.add(v))),
        size: const Size(480, 360),
      );
      await _tap(tester, find.text('Alpha'));
      await _tap(tester, find.text('Beta'));
      expect((asked.join(','), value.value), ('b', 'a'));
      expect(find.text('Alpha'), findsOneWidget);
      expect(find.text('Beta'), findsNothing);
    });

    testWidgets('select (c) uncontrolled: defaultValue, cancel, override', (tester) async {
      var mode = 'cancel';
      await pumpGlaze(
        tester,
        _page(
          GlazeSelect<String>(
            items: [
              ...items,
              const GlazeSelectItem(value: 'c', label: 'Gamma'),
            ],
            defaultValue: 'a',
            onValueChange: (v, d) {
              if (mode == 'cancel') d.cancel();
              if (mode == 'override') d.override('c');
            },
          ),
        ),
        size: const Size(480, 360),
      );
      expect(find.text('Alpha'), findsOneWidget, reason: 'defaultValue');
      await _tap(tester, find.text('Alpha'));
      await _tap(tester, find.text('Beta'));
      expect(find.text('Alpha'), findsOneWidget, reason: 'canceled');
      mode = 'override';
      await _tap(tester, find.text('Alpha'));
      await _tap(tester, find.text('Beta'));
      expect(find.text('Gamma'), findsOneWidget, reason: 'overridden');
    });

    testWidgets('listbox (a) Signal written, (b) read-only, (c) uncontrolled', (tester) async {
      final a = signal<String?>('a');
      final b = signal<String?>('a');
      final asked = <String?>[];
      var cancel = true;
      Widget list(Widget w) => SizedBox(width: 200, child: w);
      await pumpGlaze(
        tester,
        Column(
          children: [
            list(GlazeListbox<String>(items: items, value: a, onValueChange: writes(a), semanticLabel: 'A')),
            list(GlazeListbox<String>(items: items, value: b, onValueChange: (v, _) => asked.add(v))),
            list(
              GlazeListbox<String>(
                items: items,
                defaultValue: 'a',
                onValueChange: (v, d) {
                  if (cancel) d.cancel();
                },
              ),
            ),
          ],
        ),
        size: const Size(480, 360),
      );
      final betas = find.text('Beta');
      await tester.tap(betas.at(0));
      await tester.pump();
      expect(a.value, 'b');
      await tester.tap(betas.at(1));
      await tester.pump();
      expect((asked.join(','), b.value), ('b', 'a'));
      final handle = tester.ensureSemantics();
      Tristate selected() => tester.getSemantics(betas.at(2)).flagsCollection.isSelected;
      await tester.tap(betas.at(2));
      await tester.pump();
      expect(selected(), Tristate.isFalse, reason: 'canceled');
      cancel = false;
      await tester.tap(betas.at(2));
      await tester.pump();
      expect(selected(), Tristate.isTrue, reason: 'the list owns its value');
      handle.dispose();
    });

    testWidgets('multi listbox (a) Signal written, (b) read-only, (c) uncontrolled', (tester) async {
      final a = signal<Set<String>>({'a'});
      final b = signal<Set<String>>({'a'});
      final asked = <Set<String>>[];
      await pumpGlaze(
        tester,
        Column(
          children: [
            SizedBox(
              width: 200,
              child: GlazeMultiListbox<String>(items: items, values: a, onValuesChange: writes(a)),
            ),
            SizedBox(
              width: 200,
              child: GlazeMultiListbox<String>(items: items, values: b, onValuesChange: (v, _) => asked.add(v)),
            ),
          ],
        ),
        size: const Size(480, 360),
      );
      await tester.tap(find.text('Beta').at(0));
      await tester.pump();
      expect(a.value, {'a', 'b'});
      await tester.tap(find.text('Beta').at(1));
      await tester.pump();
      expect(asked.single, {'a', 'b'});
      expect(b.value, {'a'});
    });
  });

  group('RawSheet and GlazeDrawer: snapPoint / onSnapPointChange / defaultSnapPoint', () {
    const snaps = [SnapPoint.fraction(0.4), SnapPoint.fraction(0.9)];

    Widget sheet({
      Readable<SnapPoint>? snapPoint,
      SnapPoint? defaultSnapPoint,
      GlazeChangeCallback<SnapPoint, SheetChangeReason>? onSnapPointChange,
      required void Function(RawSheetScope) grab,
    }) => RawSheet(
      edge: SheetEdge.bottom,
      defaultOpen: true,
      snapPoint: snapPoint,
      defaultSnapPoint: defaultSnapPoint,
      snapPoints: snaps,
      onSnapPointChange: onSnapPointChange,
      semanticLabel: 'Sheet',
      builder: (context, scope) {
        grab(scope);
        return const SizedBox.expand();
      },
    );

    SnapPoint at(RawSheetScope s) => s.controller.snapPoint.peek();

    testWidgets('(a) controlled with a Signal written in the callback', (tester) async {
      final snap = signal<SnapPoint>(snaps.first);
      late RawSheetScope scope;
      await pumpGlaze(
        tester,
        sheet(snapPoint: snap, onSnapPointChange: writes(snap), grab: (s) => scope = s),
        size: const Size(480, 360),
      );
      scope.controller.requestSnapPoint(snaps.last, reason: SheetChangeReason.drag, source: ChangeSource.touch);
      await settle(tester);
      expect((snap.value, at(scope)), (snaps.last, snaps.last));
    });

    testWidgets('(b) controlled read-only stays put', (tester) async {
      final snap = signal<SnapPoint>(snaps.first);
      final asked = <SnapPoint>[];
      late RawSheetScope scope;
      await pumpGlaze(
        tester,
        sheet(snapPoint: snap, onSnapPointChange: (p, _) => asked.add(p), grab: (s) => scope = s),
        size: const Size(480, 360),
      );
      scope.controller.requestSnapPoint(snaps.last, reason: SheetChangeReason.drag, source: ChangeSource.touch);
      await settle(tester);
      expect(asked, [snaps.last]);
      expect((snap.value, at(scope)), (snaps.first, snaps.first));
      snap.value = snaps.last;
      await settle(tester);
      expect(at(scope), snaps.last);
    });

    testWidgets('(c) uncontrolled: defaultSnapPoint, cancel, override', (tester) async {
      var mode = 'cancel';
      late RawSheetScope scope;
      await pumpGlaze(
        tester,
        sheet(
          defaultSnapPoint: snaps.last,
          onSnapPointChange: (p, d) {
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(snaps.first);
          },
          grab: (s) => scope = s,
        ),
        size: const Size(480, 360),
      );
      expect(at(scope), snaps.last, reason: 'defaultSnapPoint');
      final c = scope.controller;
      c.requestSnapPoint(snaps.first, reason: SheetChangeReason.drag, source: ChangeSource.touch);
      await settle(tester);
      expect(at(scope), snaps.last, reason: 'canceled');
      mode = 'override';
      c.requestSnapPoint(snaps.first, reason: SheetChangeReason.drag, source: ChangeSource.touch);
      await settle(tester);
      expect(at(scope), snaps.first);
      mode = 'pass';
      c.requestSnapPoint(snaps.last, reason: SheetChangeReason.drag, source: ChangeSource.touch);
      await settle(tester);
      expect(at(scope), snaps.last);
    });
  });

  group('GlazeMenu submenu and rows: controlled only, uncontrolled submenu', () {
    testWidgets('a checkbox row and a radio group are asked and the app writes its Signal', (tester) async {
      final notify = signal(false);
      final group = signal('a');
      await pumpGlaze(
        tester,
        _page(
          GlazeMenu(
            defaultOpen: true,
            trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
            items: [
              GlazeMenuCheckboxItem(label: 'Notify', checked: notify, onCheckedChange: writes(notify)),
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
        ),
        size: const Size(480, 360),
      );
      await settle(tester);
      await _tap(tester, find.text('Notify'));
      await _tap(tester, find.text('Beta'));
      expect((notify.value, group.value), (true, 'b'));
    });

    testWidgets('a read-only checkbox row and radio group ask and stay put', (tester) async {
      final notify = signal(false);
      final group = signal('a');
      final asked = <Object>[];
      await pumpGlaze(
        tester,
        _page(
          GlazeMenu(
            defaultOpen: true,
            trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
            items: [
              GlazeMenuCheckboxItem(label: 'Notify', checked: notify, onCheckedChange: (v, _) => asked.add(v)),
              GlazeMenuRadioGroup<String>(
                value: group,
                onValueChange: (v, _) => asked.add(v),
                options: const [
                  GlazeMenuRadioOption(value: 'a', label: 'Alpha'),
                  GlazeMenuRadioOption(value: 'b', label: 'Beta'),
                ],
              ),
            ],
          ),
        ),
        size: const Size(480, 360),
      );
      await settle(tester);
      await _tap(tester, find.text('Notify'));
      await _tap(tester, find.text('Beta'));
      expect(asked, [true, 'b']);
      expect((notify.value, group.value), (false, 'a'));
    });

    testWidgets('a submenu: controlled Signal written, read-only, and uncontrolled defaultOpen', (tester) async {
      final written = signal(false);
      final fixed = signal(false);
      final asked = <bool>[];
      await pumpGlaze(
        tester,
        _page(
          GlazeMenu(
            defaultOpen: true,
            trigger: (context, t) => _button('Trigger', t.focusNode, t.toggle),
            items: [
              GlazeMenuSubmenu(
                label: 'Written',
                open: written,
                onOpenChange: writes(written),
                items: [GlazeMenuItem(label: 'One')],
              ),
              GlazeMenuSubmenu(
                label: 'Fixed',
                open: fixed,
                onOpenChange: (v, _) => asked.add(v),
                items: [GlazeMenuItem(label: 'Two')],
              ),
              GlazeMenuSubmenu(
                label: 'Own',
                defaultOpen: true,
                items: [GlazeMenuItem(label: 'Three')],
              ),
            ],
          ),
        ),
        size: const Size(480, 360),
      );
      await settle(tester);
      expect(find.text('Three'), findsOneWidget, reason: 'defaultOpen');
      await _tap(tester, find.text('Written'));
      expect((written.value, find.text('One').evaluate().isNotEmpty), (true, true));
      await _tap(tester, find.text('Fixed'));
      expect(asked, [true]);
      expect((fixed.value, find.text('Two').evaluate().isNotEmpty), (false, false));
    });
  });
}
