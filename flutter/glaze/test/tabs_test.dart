import 'dart:ui' show Tristate;

import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

final _tabs = [
  const GlazeTab(value: 'general', label: 'General'),
  const GlazeTab(value: 'sync', label: 'Sync'),
  GlazeTab(value: 'beta', label: 'Beta', disabled: Readable.constant(true)),
  const GlazeTab(value: 'about', label: 'About'),
];
const _iconTabs = [
  GlazeTab(value: 'general', label: 'General', icon: iconSettings),
  GlazeTab(value: 'sync', label: 'Sync', icon: iconRefreshCw),
  GlazeTab(value: 'about', label: 'About', icon: iconInfo),
];

Widget _panel(BuildContext context, String v) =>
    Padding(padding: const EdgeInsets.only(top: 12), child: Text('Panel $v'));

Widget _tabsOf({
  Signal<String?>? value,
  String? defaultValue,
  List<GlazeTab<String>>? items,
  GlazeTabsVariant variant = GlazeTabsVariant.subtle,
  GlazeTabsActivation? activation,
  Axis orientation = Axis.horizontal,
  GlazeChangeCallback<String?, TabsChangeReason>? onValueChange,
  Widget Function(BuildContext, String)? panel,
}) => GlazeTabs<String>(
  items: items ?? _tabs,
  value: value,
  defaultValue: defaultValue,
  variant: variant,
  activation: activation,
  orientation: orientation,
  onValueChange: (next, d) {
    onValueChange?.call(next, d);
    // The app's own write: a controlled value is never written by the tabs.
    if (!d.canceled) value?.value = next;
  },
  semanticLabel: 'Settings',
  panel: panel ?? _panel,
);

Future<void> tab(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  if (FocusManager.instance.primaryFocus == null) {
    FocusScope.of(tester.element(find.byType(Overlay).first)).nextFocus();
  }
  await tester.pump();
}

Finder at(String label) => find.text(label).last;

const _size = Size(320, 110);

void main() {
  for (final mode in modes) {
    for (final variant in GlazeTabsVariant.values) {
      final v = variant.name;
      testWidgets('rest and selected, $v (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          _tabsOf(defaultValue: 'sync', variant: variant),
          mode: mode,
          size: _size,
        );
        await tester.pump(const Duration(milliseconds: 50));
        await expectGolden(tester, 'tabs/$v-selected-${mode.name}');
      });

      testWidgets('hover on an unselected tab, $v (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          _tabsOf(defaultValue: 'general', variant: variant),
          mode: mode,
          size: _size,
        );
        final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        await mouse.addPointer(location: tester.getCenter(at('Sync')));
        addTearDown(mouse.removePointer);
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 400));
        await expectGolden(tester, 'tabs/$v-hover-${mode.name}');
      });

      testWidgets('keyboard focus, $v (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          _tabsOf(defaultValue: 'sync', variant: variant),
          mode: mode,
          size: _size,
        );
        GlazeModality.reset();
        await tab(tester);
        await tester.pump(const Duration(milliseconds: 300));
        await expectGolden(tester, 'tabs/$v-focus-${mode.name}');
      });

      testWidgets('with icons and a disabled tab, $v (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          _tabsOf(
            defaultValue: 'general',
            variant: variant,
            items: [
              ..._iconTabs.take(2),
              GlazeTab(value: 'about', label: 'About', icon: iconInfo, disabled: Readable.constant(true)),
            ],
          ),
          mode: mode,
          size: _size,
        );
        await tester.pump(const Duration(milliseconds: 50));
        await expectGolden(tester, 'tabs/$v-icons-disabled-${mode.name}');
      });
    }

    testWidgets('vertical (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        _tabsOf(defaultValue: 'sync', orientation: Axis.vertical),
        mode: mode,
        size: const Size(260, 150),
      );
      await tester.pump(const Duration(milliseconds: 50));
      await expectGolden(tester, 'tabs/vertical-${mode.name}');
    });

    testWidgets('vertical underline (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        _tabsOf(defaultValue: 'sync', orientation: Axis.vertical, variant: GlazeTabsVariant.underline),
        mode: mode,
        size: const Size(260, 150),
      );
      await tester.pump(const Duration(milliseconds: 50));
      await expectGolden(tester, 'tabs/vertical-underline-${mode.name}');
    });
  }

  testWidgets('click selects, notifies once, skips disabled; internal signal when null', (tester) async {
    final changes = <String>[];
    await pumpGlaze(
      tester,
      _tabsOf(defaultValue: 'general', onValueChange: (next, _) => changes.add(next!)),
      size: _size,
    );
    expect(find.text('Panel general'), findsOneWidget);
    await tester.tap(at('Sync'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(changes, ['sync']);
    expect(find.text('Panel sync'), findsOneWidget);
    await tester.tap(at('Sync'));
    expect(changes, ['sync']);
    await tester.tap(at('Beta'), warnIfMissed: false);
    expect(changes, ['sync']);
    expect(find.text('Panel beta'), findsNothing);
  });

  testWidgets('only the selected panel is built', (tester) async {
    final built = <String>[];
    final value = signal<String?>('general');
    await pumpGlaze(
      tester,
      _tabsOf(
        value: value,
        panel: (c, v) {
          built.add(v);
          return Text('P $v');
        },
      ),
      size: _size,
    );
    expect(built.toSet(), {'general'});
    value.value = 'about';
    await tester.pump();
    expect(built.toSet(), {'general', 'about'});
    expect(find.text('P general'), findsNothing);
    expect(find.text('P about'), findsOneWidget);
  });

  testWidgets('an external write selects; onChange stays quiet', (tester) async {
    final value = signal<String?>('general');
    final changes = <String>[];
    await pumpGlaze(
      tester,
      _tabsOf(value: value, onValueChange: (next, _) => changes.add(next!)),
      size: _size,
    );
    value.value = 'about';
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(changes, isEmpty);
    expect(find.text('Panel about'), findsOneWidget);
    await tester.tap(at('Sync'));
    expect(value.value, 'sync');
  });

  testWidgets('automatic: arrows select, skip disabled, wrap; Home / End', (tester) async {
    final value = signal<String?>('general');
    await pumpGlaze(
      tester,
      _tabsOf(value: value, activation: GlazeTabsActivation.automatic),
      size: _size,
    );
    await tester.tap(at('General'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'sync');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'about', reason: 'Beta is skipped');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'general', reason: 'wraps');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    expect(value.value, 'about');
    await tester.sendKeyEvent(LogicalKeyboardKey.home);
    expect(value.value, 'general');
    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    expect(value.value, 'about');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    expect(value.value, 'about', reason: 'horizontal tabs ignore the vertical arrows');
  });

  testWidgets('manual (the subtle default): arrows only move focus, Enter and Space select', (tester) async {
    final value = signal<String?>('general');
    await pumpGlaze(tester, _tabsOf(value: value), size: _size);
    await tester.tap(at('General'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'general');
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    expect(value.value, 'sync');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    expect(value.value, 'about', reason: 'Space selects on key up');
  });

  testWidgets('the underline variant selects on the arrows by default', (tester) async {
    final value = signal<String?>('general');
    await pumpGlaze(
      tester,
      _tabsOf(value: value, variant: GlazeTabsVariant.underline),
      size: _size,
    );
    await tester.tap(at('General'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'sync');
  });

  testWidgets('vertical tabs take the vertical arrows', (tester) async {
    final value = signal<String?>('general');
    await pumpGlaze(
      tester,
      _tabsOf(value: value, orientation: Axis.vertical, activation: GlazeTabsActivation.automatic),
      size: const Size(260, 150),
    );
    await tester.tap(at('General'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'general');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    expect(value.value, 'sync');
  });

  testWidgets('one tab stop: the selected tab; Tab leaves the list', (tester) async {
    final value = signal<String?>('sync');
    await pumpGlaze(
      tester,
      Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: 300,
            child: _tabsOf(value: value, activation: GlazeTabsActivation.automatic),
          ),
          GlazeButton(label: 'After', onPressed: () {}),
        ],
      ),
      size: const Size(320, 140),
    );
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'about', reason: 'Tab entered on the selected tab and the arrow moved from it');
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    expect(value.value, 'about', reason: 'Tab went to the next widget, not the next tab');
  });

  testWidgets('nothing selected: Tab enters on the first enabled tab', (tester) async {
    final value = signal<String?>(null);
    await pumpGlaze(tester, _tabsOf(value: value), size: _size);
    expect(find.textContaining('Panel'), findsNothing);
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    expect(value.value, 'general');
  });

  testWidgets('semantics: tablist, selected tab, labelled tabpanel', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, _tabsOf(defaultValue: 'sync'), size: _size);
    final sync = tester.getSemantics(find.bySemanticsLabel('Sync'));
    expect(sync.flagsCollection.isSelected, Tristate.isTrue);
    expect(sync.flagsCollection.isEnabled, Tristate.isTrue);
    expect(sync.getSemanticsData().role, SemanticsRole.tab);
    expect(tester.getSemantics(find.bySemanticsLabel('General')).flagsCollection.isSelected, Tristate.isFalse);
    final beta = tester.getSemantics(find.bySemanticsLabel('Beta'));
    expect(beta.flagsCollection.isEnabled, Tristate.isFalse);
    expect(tester.getSemantics(find.bySemanticsLabel('Settings')).getSemanticsData().role, SemanticsRole.tabBar);
    // The panel is labelled with its tab's label.
    final panel = tester.getSemantics(find.bySemanticsLabel(RegExp('Panel sync')));
    expect(panel.getSemanticsData().role, SemanticsRole.tabPanel);
    expect(panel.label, startsWith('Sync'));
    handle.dispose();
  });

  testWidgets('value and items changing in the same frame throws nothing', (tester) async {
    final value = signal<String?>('general');
    final items = signal<List<GlazeTab<String>>>(_tabs);
    await pumpGlaze(
      tester,
      Reactive(
        builder: (c) => _tabsOf(value: value, items: items.value),
      ),
      size: _size,
    );
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: tester.getCenter(at('Sync')));
    addTearDown(mouse.removePointer);
    await tester.pump();
    batch(() {
      value.value = 'about';
      items.value = [
        const GlazeTab(value: 'about', label: 'About'),
        const GlazeTab(value: 'x', label: 'Extra'),
        ..._tabs,
      ];
    });
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    batch(() {
      value.value = 'sync';
      items.value = _tabs.take(2).toList();
    });
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(tester.takeException(), isNull);
    expect(find.text('Panel sync'), findsOneWidget);
  });

  testWidgets('a selected value no tab carries shows no panel and no indicator', (tester) async {
    final value = signal<String?>('gone');
    await pumpGlaze(tester, _tabsOf(value: value), size: _size);
    expect(find.textContaining('Panel'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('a settings bar: icons, underline, a long bar scrolls', (tester) async {
    final value = signal<String?>('general');
    await pumpGlaze(
      tester,
      SizedBox(
        width: 200,
        child: GlazeTabs<String>(
          items: [
            for (final n in ['General', 'Sync', 'Subscriptions', 'Shortcuts', 'Advanced', 'About'])
              GlazeTab(value: n, label: n),
          ],
          variant: GlazeTabsVariant.underline,
          value: value,
          onValueChange: (next, _) => value.value = next,
          panel: (c, v) => Text(v),
        ),
      ),
      size: const Size(240, 100),
    );
    await tester.tap(at('General'));
    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    await tester.pump(const Duration(milliseconds: 400));
    expect(value.value, 'About');
    expect(tester.takeException(), isNull);
  });

  testWidgets('focusing a tab in view never scrolls the page; one out of the bar scrolls in (keepInView)', (
    tester,
  ) async {
    final page = ScrollController(initialScrollOffset: 300);
    addTearDown(page.dispose);
    final value = signal<String?>('general');
    await pumpGlaze(
      tester,
      SingleChildScrollView(
        controller: page,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 600),
            SizedBox(
              width: 200,
              child: GlazeTabs<String>(
                items: [
                  for (final n in ['General', 'Sync', 'Subscriptions', 'Shortcuts', 'Advanced', 'About'])
                    GlazeTab(value: n.toLowerCase(), label: n),
                ],
                value: value,
                onValueChange: (next, _) => value.value = next,
                panel: (c, v) => Text(v),
              ),
            ),
            const SizedBox(height: 600),
          ],
        ),
      ),
      size: const Size(240, 600),
    );
    await tester.tap(at('Sync'));
    await tester.pump(const Duration(milliseconds: 400));
    expect(value.value, 'sync');
    expect(page.offset, 300, reason: 'the tab was in view: the page stays put');
    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump(const Duration(milliseconds: 400));
    expect(value.value, 'about');
    expect(page.offset, 300, reason: 'only the bar scrolls');
    final focused = FocusManager.instance.primaryFocus!.rect;
    final bar = tester.getRect(
      find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.right),
    );
    expect(
      bar.contains(focused.center) && focused.right <= bar.right + 0.5,
      isTrue,
      reason: 'the focused tab is scrolled into the bar',
    );
  });

  for (final reduced in [false, true]) {
    testWidgets('the indicator ${reduced ? 'lands at once under reduced motion' : 'travels on the spring'}', (
      tester,
    ) async {
      final value = signal<String?>('general');
      await pumpGlaze(
        tester,
        _tabsOf(value: value),
        size: _size,
        reducedMotion: reduced,
      );
      await tester.pump(const Duration(milliseconds: 50));
      value.value = 'about';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100)); // past the 80ms label fades
      expect(tester.hasRunningAnimations, !reduced);
      await tester.pump(const Duration(seconds: 2));
      expect(tester.hasRunningAnimations, isFalse);
    });
  }

  for (final vertical in [false, true]) {
    testWidgets(
      'expand: the panel fills a bounded parent and scrolls under a pinned bar (${vertical ? 'vertical' : 'horizontal'})',
      (tester) async {
        await pumpGlaze(
          tester,
          SizedBox(
            width: 360,
            height: 300,
            child: GlazeTabs<String>(
              items: const [
                GlazeTab(value: 'a', label: 'Profile'),
                GlazeTab(value: 'b', label: 'Rules'),
              ],
              value: signal<String?>('a'),
              orientation: vertical ? Axis.vertical : Axis.horizontal,
              expand: true,
              panel: (context, v) => SingleChildScrollView(
                key: const Key('scroller'),
                child: Column(children: [for (var i = 0; i < 40; i++) SizedBox(height: 24, child: Text('Row $i'))]),
              ),
            ),
          ),
          size: const Size(380, 320),
        );
        expect(tester.takeException(), isNull);
        final box = tester.getRect(find.byType(GlazeTabs<String>));
        final scroller = tester.getRect(find.byKey(const Key('scroller')));
        expect(scroller.bottom, closeTo(box.bottom, 0.5));
        if (vertical) {
          expect(scroller.top, closeTo(box.top, 0.5));
        } else {
          expect(scroller.top, greaterThan(box.top));
        }
        final bar = tester.getRect(find.text('Profile').first);
        await tester.drag(find.byKey(const Key('scroller')), const Offset(0, -200));
        await tester.pump();
        expect(tester.getRect(find.text('Profile').first), bar);
        expect(tester.getRect(find.text('Row 0')).bottom, lessThan(scroller.top));
      },
    );
  }

  testWidgets('a selection change rebuilds only the two tabs it leaves and lands on', (tester) async {
    final value = signal<String?>('general');
    await pumpGlaze(tester, _tabsOf(value: value), size: _size);
    final rebuilt = <String>[];
    debugOnRebuildDirtyWidget = (e, _) => rebuilt.add(e.widget.runtimeType.toString());
    addTearDown(() => debugOnRebuildDirtyWidget = null);
    value.value = 'sync';
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    debugOnRebuildDirtyWidget = null;
    // Four tabs (one disabled): the tab stop moves from General to Sync.
    expect(rebuilt.where((n) => n.contains('TabBody')).length, lessThanOrEqualTo(2), reason: '$rebuilt');
  });

  testWidgets('without a panel it is the tab list alone, driven by value', (tester) async {
    final value = signal<String?>('sync');
    await pumpGlaze(
      tester,
      GlazeTabs<String>(
        items: _tabs,
        value: value,
        onValueChange: (next, d) => value.value = next,
        semanticLabel: 'Settings',
      ),
      size: const Size(400, 80),
    );
    expect(find.text('Panel sync'), findsNothing);
    expect(find.text('Sync'), findsWidgets);
    await tester.tap(find.text('General').last);
    await tester.pump();
    expect(value.peek(), 'general');
  });
}
