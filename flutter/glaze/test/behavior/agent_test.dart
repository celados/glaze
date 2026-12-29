// The agent registry: raw widgets register their controllers only while an
// eval session is on; actions run through the funnels with source agent, and
// argument-less ones become screen reader actions with source accessibility.
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';

import '../golden.dart';
import '../support/writes.dart';

Widget _page({
  required Signal<bool> menuOpen,
  required List<String> log,
  GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange,
}) => SizedBox(
  width: 480,
  height: 320,
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Align(
          alignment: Alignment.topLeft,
          child: GlazeMenu(
            open: menuOpen,
            onOpenChange: writes(menuOpen, onOpenChange),
            trigger: (context, t) => GlazeButton(label: 'File', focusNode: t.focusNode, onPressed: t.toggle),
            items: [
              GlazeMenuItem(label: 'Rename', onSelect: () => log.add('rename')),
              GlazeMenuSubmenu(
                label: 'Share',
                items: [GlazeMenuItem(label: 'Email', onSelect: () => log.add('email'))],
              ),
            ],
          ),
        ),
      ),
    ],
  ),
);

void main() {
  tearDown(() {
    AgentRegistry.enabled = false;
    AgentRegistry.reset();
  });

  testWidgets('off: nothing registers', (tester) async {
    await pumpGlaze(
      tester,
      _page(menuOpen: signal(false), log: []),
      size: const Size(480, 320),
    );
    expect(AgentRegistry.targets, isEmpty);
  });

  testWidgets('on: an agent lists the menu and chooses through submenus, through the funnel', (tester) async {
    AgentRegistry.enabled = true;
    final log = <String>[];
    final sources = <ChangeSource>[];
    final open = signal(false);
    await pumpGlaze(
      tester,
      _page(menuOpen: open, log: log, onOpenChange: (_, d) => sources.add(d.source)),
      size: const Size(480, 320),
    );
    final menu = AgentRegistry.find('menu').single;
    expect([for (final a in menu.actions) (a.id, a.enabled)], [('open', true), ('close', false), ('choose', false)]);
    expect(() => menu.call('choose', {'label': 'Rename'}), throwsA(isA<AgentCallError>()));
    menu.call('open');
    await tester.pumpAndSettle();
    expect(find.text('Rename'), findsOneWidget);
    menu.call('choose', {'label': 'Share/Email'});
    await tester.pumpAndSettle();
    expect(log, ['email']);
    expect(open.value, isFalse);
    expect(sources, everyElement(ChangeSource.agent));
    await tester.pumpWidget(const SizedBox());
    expect(AgentRegistry.targets, isEmpty, reason: 'unmounted targets leave');
  });

  testWidgets('argument-less actions as screen reader actions report accessibility', (tester) async {
    AgentRegistry.enabled = true;
    final sources = <ChangeSource>[];
    await pumpGlaze(
      tester,
      _page(menuOpen: signal(false), log: [], onOpenChange: (_, d) => sources.add(d.source)),
      size: const Size(480, 320),
    );
    final actions = agentSemanticsActions(AgentRegistry.find('menu').single, labels: {'open': 'Öffnen'});
    expect([for (final a in actions.keys) a.label], ['Öffnen']);
    actions.values.single();
    expect(sources, [ChangeSource.accessibility]);
  });
}
