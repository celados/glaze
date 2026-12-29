// GlazeDialog (free content) and GlazeAlertDialog without a trigger, with a
// disabled confirm and a third answer (G0-a).
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(720, 480);

String? _focusedLabel() =>
    FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<GlazeButton>()?.label;

/// A page with a focusable button and a host that mounts [dialog] (no
/// trigger) beside it.
Widget _host(FocusNode pageFocus, Widget dialog) => SizedBox(
  width: _size.width,
  height: _size.height,
  // The dialog shows in the nearest overlay: this one, inside the golden.
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Stack(
          children: [
            Align(
              alignment: Alignment.topLeft,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: GlazeButton(label: 'Page button', focusNode: pageFocus, onPressed: () {}),
              ),
            ),
            dialog,
          ],
        ),
      ),
    ],
  ),
);

void main() {
  setUp(GlazeModality.reset);

  for (final alert in [false, true]) {
    testWidgets('close before the portal builds its layer (alert: $alert)', (tester) async {
      final open = signal(false);
      final changes = <bool>[];
      late GlazeAlertDialogTrigger trigger;
      Widget anchor(BuildContext context, GlazeAlertDialogTrigger t) {
        trigger = t;
        return GlazeButton(label: 'Open', onPressed: t.toggle);
      }

      final change = writes<bool, AlertDialogOpenReason>(open, (next, _) => changes.add(next));
      await pumpGlaze(
        tester,
        alert
            ? GlazeAlertDialog(
                title: 'Question',
                confirmLabel: 'Yes',
                open: open,
                trigger: anchor,
                onOpenChange: change,
              )
            : GlazeDialog(
                title: 'Question',
                content: (_) => const Text('Body'),
                open: open,
                trigger: anchor,
                onOpenChange: change,
              ),
      );
      trigger.toggle();
      trigger.toggle();
      await tester.pumpAndSettle();
      expect(changes, [true, false]);
      expect(find.text('Question'), findsNothing);
      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      expect(find.text('Question'), findsOneWidget);
      expect(changes, [true, false, true]);
    });
  }

  group('GlazeAlertDialog without a trigger', () {
    testWidgets('opens from the app state in the overlay; focus returns to the opener', (tester) async {
      final open = signal(false);
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(
        tester,
        _host(
          page,
          GlazeAlertDialog(
            open: open,
            onOpenChange: writes(open),
            title: 'Remove this Mac?',
            confirmLabel: 'Remove',
            destructive: true,
          ),
        ),
        size: _size,
      );
      expect(find.text('Remove this Mac?'), findsNothing);
      page.requestFocus();
      await tester.pump();
      open.value = true;
      await tester.pumpAndSettle();
      expect(find.text('Remove this Mac?'), findsOneWidget);
      expect(_focusedLabel(), 'Cancel');
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(find.text('Remove this Mac?'), findsNothing);
      expect(page.hasPrimaryFocus, isTrue);
    });

    testWidgets('a disabled reason disables confirm, says why, and refuses it', (tester) async {
      final open = signal(true);
      final reason = signal<String?>('Connect to the internet first');
      final confirms = <int>[];
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(
        tester,
        _host(
          page,
          GlazeAlertDialog(
            open: open,
            onOpenChange: writes(open),
            title: 'Reset sync?',
            confirmLabel: 'Reset',
            confirmDisabledReason: reason,
            onConfirm: () => confirms.add(1),
          ),
        ),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(find.text('Connect to the internet first'), findsOneWidget);
      await tester.tap(find.text('Reset'));
      await tester.pumpAndSettle();
      expect(confirms, isEmpty);
      expect(open.value, isTrue);
      // The reason is in confirm's label (it stays focusable).
      expect(find.bySemanticsLabel('Reset, Connect to the internet first'), findsOneWidget);

      reason.value = null;
      await tester.pumpAndSettle();
      expect(find.text('Connect to the internet first'), findsNothing);
      await tester.tap(find.text('Reset'));
      await tester.pumpAndSettle();
      expect(confirms, [1]);
      expect(open.value, isFalse);
    });

    testWidgets('a third answer sits between Cancel and confirm and closes like confirm', (tester) async {
      final open = signal(true);
      final picked = <String>[];
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(
        tester,
        _host(
          page,
          GlazeAlertDialog(
            open: open,
            onOpenChange: writes(open),
            title: 'Sign out?',
            confirmLabel: 'Sync first',
            onConfirm: () => picked.add('sync'),
            secondaryAction: GlazeDialogAction(
              label: 'Sign out anyway',
              destructive: true,
              onPressed: () => picked.add('force'),
            ),
          ),
        ),
        size: _size,
      );
      await tester.pumpAndSettle();
      final xs = [
        for (final label in ['Cancel', 'Sign out anyway', 'Sync first']) tester.getCenter(find.text(label)).dx,
      ];
      expect(xs, orderedEquals([...xs]..sort()));
      await tester.tap(find.text('Sign out anyway'));
      await tester.pumpAndSettle();
      expect(picked, ['force']);
      expect(open.value, isFalse);
    });

    testWidgets('a third answer that starts pending work leaves the dialog open', (tester) async {
      final open = signal(true);
      final busy = signal(false);
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(
        tester,
        _host(
          page,
          GlazeAlertDialog(
            open: open,
            busy: busy,
            onOpenChange: writes(open),
            title: 'Sign out?',
            confirmLabel: 'Sign out',
            secondaryAction: GlazeDialogAction(label: 'Upload first', onPressed: () => busy.value = true),
          ),
        ),
        size: _size,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Upload first'));
      await tester.pump();
      expect(open.value, isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      expect(open.value, isTrue, reason: 'pending: Escape is refused');
    });
  });

  group('GlazeDialog', () {
    Widget dialog(Signal<bool> open, {bool dismissible = true, bool showClose = true, List<String>? log}) =>
        GlazeDialog(
          open: open,
          onOpenChange: writes(open, (v, d) => log?.add('${d.reason.name}:$v')),
          title: 'Your recovery key',
          description: 'Shown once. Store it somewhere safe.',
          showClose: showClose,
          dismissible: dismissible,
          width: 480,
          content: (context) => const Text('ABCD-EFGH-IJKL\nMNOP-QRST-UVWX'),
          footer: (context) => Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              GlazeButton(label: 'Copy', variant: GlazeButtonVariant.secondary, onPressed: () {}),
              GlazeButton(label: 'I saved it', onPressed: () => GlazeDialog.of(context).close()),
            ],
          ),
        );

    testWidgets('a modal dialog: focus moves to the first control, Tab stays inside, focus returns', (tester) async {
      final open = signal(false);
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(tester, _host(page, dialog(open)), size: _size);
      page.requestFocus();
      await tester.pump();
      open.value = true;
      await tester.pumpAndSettle();
      expect(find.text('Your recovery key'), findsOneWidget);
      expect(page.hasFocus, isFalse);
      for (var i = 0; i < 6; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await tester.pump();
        expect(page.hasFocus, isFalse, reason: 'Tab stays inside');
      }
      await tester.tap(find.text('I saved it'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(find.text('Your recovery key'), findsNothing);
      expect(page.hasPrimaryFocus, isTrue);
    });

    testWidgets('the page below takes no press while it is open', (tester) async {
      final open = signal(true);
      final page = FocusNode();
      addTearDown(page.dispose);
      var pressed = 0;
      await pumpGlaze(
        tester,
        SizedBox(
          width: _size.width,
          height: _size.height,
          child: Stack(
            children: [
              Align(
                alignment: Alignment.topLeft,
                child: GlazeButton(label: 'Page button', onPressed: () => pressed++),
              ),
              dialog(open),
            ],
          ),
        ),
        size: _size,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Page button'), warnIfMissed: false);
      await tester.pump();
      expect(pressed, 0);
      expect(open.value, isTrue, reason: 'an outside press does not close it');
    });

    testWidgets('Escape and the close glyph close it; each asks first', (tester) async {
      final open = signal(true);
      final log = <String>[];
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(tester, _host(page, dialog(open, log: log)), size: _size);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(log, ['escapeKey:false']);
      open.value = true;
      await tester.pumpAndSettle();
      await tester.tap(find.bySemanticsLabel('Close'));
      await tester.pumpAndSettle();
      expect(log, ['escapeKey:false', 'closePress:false']);
    });

    testWidgets('not dismissible: Escape does nothing; only the owner closes it', (tester) async {
      final open = signal(true);
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(tester, _host(page, dialog(open, dismissible: false, showClose: false)), size: _size);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(find.text('Your recovery key'), findsOneWidget);
      open.value = false;
      await tester.pumpAndSettle();
      expect(find.text('Your recovery key'), findsNothing);
      expect(tester.binding.hasScheduledFrame, isFalse);
    });

    testWidgets('a dialog role, named by its title', (tester) async {
      final handle = tester.ensureSemantics();
      final open = signal(true);
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(tester, _host(page, dialog(open)), size: _size);
      await tester.pumpAndSettle();
      expect(tester.getSemantics(find.bySemanticsLabel('Your recovery key').first), isNotNull);
      final node = tester.semantics.find(find.bySemanticsLabel('Your recovery key').first);
      expect(node, isNotNull);
      final roles = <SemanticsRole>[];
      SemanticsNode? n = node;
      while (n != null) {
        roles.add(n.role);
        n = n.parent;
      }
      expect(roles, contains(SemanticsRole.dialog));
      expect(roles, isNot(contains(SemanticsRole.alertDialog)));
      handle.dispose();
    });

    testWidgets('a long body scrolls inside the max height', (tester) async {
      final open = signal(true);
      final page = FocusNode();
      addTearDown(page.dispose);
      await pumpGlaze(
        tester,
        _host(
          page,
          GlazeDialog(
            open: open,
            onOpenChange: writes(open),
            title: 'Plans',
            maxHeight: 320,
            content: (context) => Column(children: [for (var i = 0; i < 40; i++) Text('Line $i')]),
          ),
        ),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.byType(Scrollable), findsWidgets);
    });

    for (final mode in modes) {
      testWidgets('golden (${mode.name})', (tester) async {
        final open = signal(true);
        final page = FocusNode();
        addTearDown(page.dispose);
        await pumpGlaze(tester, _host(page, dialog(open)), size: _size, mode: mode);
        await tester.pumpAndSettle();
        await expectGolden(tester, 'dialog/content-${mode.name}');
      });
      testWidgets('golden: alert with a reason and a third answer (${mode.name})', (tester) async {
        final open = signal(true);
        final page = FocusNode();
        addTearDown(page.dispose);
        await pumpGlaze(
          tester,
          _host(
            page,
            GlazeAlertDialog(
              open: open,
              onOpenChange: writes(open),
              title: 'Sign out?',
              description: '3 changes have not synced and would be lost.',
              confirmLabel: 'Sync first',
              confirmDisabledReason: Readable.constant('Connect to the internet first'),
              secondaryAction: GlazeDialogAction(label: 'Sign out anyway', destructive: true, onPressed: () {}),
            ),
          ),
          size: _size,
          mode: mode,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'dialog/alert-reason-${mode.name}');
      });
    }
  });
}
