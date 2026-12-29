// The components rebuilt on the raw layer, mounted the way runApp does
// (first build synchronous and idle, rill's frame guards installed).
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_test/rill_test.dart';

import '../support/writes.dart';

Widget _app(Widget child) => Directionality(
  textDirection: TextDirection.ltr,
  child: MediaQuery(
    data: const MediaQueryData(size: Size(400, 400)),
    child: Shortcuts(
      shortcuts: WidgetsApp.defaultShortcuts,
      child: Actions(
        actions: WidgetsApp.defaultActions,
        child: FocusScope(
          autofocus: true,
          child: TapRegionSurface(
            child: GlazeTheme(
              data: GlazeThemeData(),
              child: Overlay(
                initialEntries: [
                  OverlayEntry(
                    builder: (context) => Align(alignment: Alignment.topLeft, child: child),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  ),
);

const _items = [
  GlazeListboxItem(value: 'debug', label: 'Debug'),
  GlazeListboxItem(value: 'info', label: 'Info'),
  GlazeListboxItem(value: 'error', label: 'Error'),
];

void main() {
  testWidgets('GlazeSelect mounted open lands on the chosen option', (tester) async {
    final open = signal(true);
    final value = signal<String?>('info');
    await tester.mountApp(
      _app(
        GlazeSelect<String>(
          items: _items,
          value: value,
          onValueChange: writes(value),
          open: open,
          onOpenChange: writes(open),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(FocusManager.instance.primaryFocus?.debugLabel, contains('Info'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pumpAndSettle();
    expect((value.value, open.value), ('error', false));
  });

  testWidgets('GlazeListbox mounted with a value', (tester) async {
    final value = signal<String?>('error');
    await tester.mountApp(
      _app(
        SizedBox(
          width: 200,
          child: GlazeListbox<String>(items: _items, value: value, onValueChange: writes(value)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(FocusManager.instance.primaryFocus?.debugLabel, contains('Error'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
    await tester.pump();
    expect(value.value, 'info');
  });

  testWidgets('GlazeSelect: onOpenChange can refuse a dismissal', (tester) async {
    final open = signal(true);
    final reasons = <String>[];
    await tester.mountApp(
      _app(
        GlazeSelect<String>(
          items: _items,
          open: open,
          onOpenChange: writes(open, (next, d) {
            reasons.add(d.reason.vocabulary);
            if (d.reason.isDismissal) d.cancel();
          }),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(open.value, isTrue);
    await tester.tap(find.text('Debug').last);
    await tester.pumpAndSettle();
    expect(open.value, isFalse);
    expect(reasons, ['escape-key', 'item-press']);
  });
}
