// The popup controllers without a widget: Menu (rows, highlight, choosing,
// submenus, hover delay), Popover and Alert dialog (the open funnel and the
// answers).
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

import '../support/writes.dart';

void main() {
  group('MenuLevelController', () {
    late List<String> log;
    late Signal<bool> open;
    late Signal<bool> notify;
    late Signal<String> sort;
    late List<(bool, MenuOpenReason)> opens;

    MenuLevelController make({
      GlazeChangeCallback<bool, MenuItemChangeReason>? onChecked,
      Duration delay = const Duration(milliseconds: 100),
    }) {
      log = [];
      open = signal(false);
      notify = signal(false);
      sort = signal('name');
      opens = [];
      final group = MenuRadioGroupState<String>(value: sort, onValueChange: writes(sort));
      return MenuLevelController(
        inputs: Readable.constant(
          MenuInputs(
            open: open,
            delay: delay,
            onOpenChange: writes(open, (next, d) => opens.add((next, d.reason))),
            rows: [
              MenuActionNode(label: 'Rename', onSelect: () => log.add('rename')),
              MenuActionNode(label: 'Archive', disabled: Readable.constant(true), onSelect: () => log.add('archive')),
              MenuCheckboxNode(label: 'Notify', checked: notify, onCheckedChange: writes(notify, onChecked)),
              MenuRadioNode<String>(label: 'By name', group: group, value: 'name'),
              MenuRadioNode<String>(label: 'By date', group: group, value: 'date'),
              MenuSubmenuNode(
                label: 'Share',
                rows: [
                  MenuActionNode(label: 'Copy link', onSelect: () => log.add('copy')),
                  MenuActionNode(label: 'Email', onSelect: () => log.add('email')),
                ],
              ),
            ],
          ),
        ),
      );
    }

    test('an action runs and closes with itemPress; a disabled row is reached and inert', () {
      final c = make();
      c.toggle();
      expect(opens, [(true, MenuOpenReason.triggerPress)]);
      c.move(1);
      c.move(1);
      expect(c.highlighted.peek(), 1, reason: 'Archive is reached');
      c.activate(1);
      expect(log, isEmpty);
      expect(open.peek(), isTrue);
      c.activate(0);
      expect(log, ['rename']);
      expect(open.peek(), isFalse);
      expect(opens.last, (false, MenuOpenReason.itemPress));
      expect(c.highlighted.peek(), -1, reason: 'closing clears the highlight');
    });

    test('checkbox and radio rows go through their funnels and keep the menu open', () {
      final c = make(onChecked: (next, d) => d.cancel());
      c.toggle();
      c.activate(2);
      expect(notify.peek(), isFalse, reason: 'canceled');
      c.activate(4);
      expect((sort.peek(), open.peek()), ('date', true));
    });

    test('a write from outside is not reported', () {
      final c = make();
      open.value = true;
      expect(c.open.peek(), isTrue);
      expect(opens, isEmpty);
    });

    test('typeahead and loop', () {
      final c = make();
      c.toggle();
      c.type('s');
      expect(c.highlighted.peek(), 5);
      c.move(1);
      expect(c.highlighted.peek(), 0, reason: 'loops');
    });

    test('a submenu opens by press with its first row, closes back to its row, and closes with its parent', () {
      final c = make();
      c.toggle();
      c.activate(5, source: ChangeSource.keyboard);
      final sub = c.submenu(5);
      expect((sub.open.peek(), sub.highlighted.peek(), c.openSubmenu.peek()), (true, 0, 5));
      sub.closeSubmenu();
      expect((sub.open.peek(), c.highlighted.peek()), (false, 5));
      c.activate(5);
      sub.activate(1);
      expect(log, ['email']);
      expect((sub.open.peek(), open.peek()), (false, false), reason: 'a choice closes every level');
      expect(opens.last, (false, MenuOpenReason.itemPress));
    });

    // testWidgets for its fake clock.
    testWidgets('hover opens a submenu after the delay and closes it from another row; reaching it keeps it', (
      tester,
    ) async {
      {
        final c = make();
        c.toggle();
        c.hover(5);
        expect(c.submenu(5).open.peek(), isFalse);
        await tester.pump(const Duration(milliseconds: 100));
        expect(c.submenu(5).open.peek(), isTrue);
        // Moving across another row toward the submenu, then reaching it.
        c.hover(4);
        await tester.pump(const Duration(milliseconds: 50));
        c.submenu(5).pointerEntered();
        await tester.pump(const Duration(milliseconds: 100));
        expect(c.submenu(5).open.peek(), isTrue);
        expect(c.highlighted.peek(), 5);
        // Resting on another row closes it.
        c.hover(0);
        await tester.pump(const Duration(milliseconds: 100));
        expect(c.submenu(5).open.peek(), isFalse);
      }
    });
  });

  group('PopoverController', () {
    test('every user change asks; a cancel and an override decide', () {
      // Uncontrolled: an override has something to write.
      final reasons = <PopoverOpenReason>[];
      var override = false;
      final c = PopoverController(
        inputs: Readable.constant(
          PopoverInputs(
            onOpenChange: (next, d) {
              reasons.add(d.reason);
              if (override) d.override(!next);
            },
          ),
        ),
      );
      expect(c.toggle(), ChangeOutcome.committed);
      override = true;
      expect(c.close(), ChangeOutcome.overridden);
      expect(c.open.peek(), isTrue);
      expect(reasons, [PopoverOpenReason.triggerPress, PopoverOpenReason.closePress]);
    });

    test('disabled refuses to open', () {
      final c = PopoverController(inputs: Readable.constant(PopoverInputs(disabled: Readable.constant(true))));
      expect(c.toggle(), ChangeOutcome.canceled);
      expect(c.open.peek(), isFalse);
    });
  });

  group('AlertDialogController', () {
    test('confirm closes with action; a confirm that starts work stays open; busy refuses a no', () {
      final open = signal(true);
      final busy = signal(false);
      final reasons = <AlertDialogOpenReason>[];
      var startWork = false;
      final c = AlertDialogController(
        inputs: Readable.constant(
          AlertDialogInputs(
            open: open,
            busy: busy,
            onOpenChange: writes(open, (_, d) => reasons.add(d.reason)),
            onConfirm: () {
              if (startWork) busy.value = true;
            },
          ),
        ),
      );
      expect(c.confirm(), ChangeOutcome.committed);
      expect(reasons, [AlertDialogOpenReason.action]);
      open.value = true;
      startWork = true;
      expect(c.confirm(), ChangeOutcome.unchanged);
      expect(open.peek(), isTrue);
      expect(c.cancel(reason: AlertDialogOpenReason.escapeKey), ChangeOutcome.canceled);
      busy.value = false;
      expect(c.cancel(reason: AlertDialogOpenReason.back), ChangeOutcome.committed);
      expect(reasons.last, AlertDialogOpenReason.back);
    });
  });
}
