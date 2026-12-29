import 'package:flutter/gestures.dart';
import 'package:flutter/semantics.dart' show SemanticsNode;
import 'package:flutter/services.dart' show LogicalKeyboardKey;
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

class _Msg {
  const _Msg(this.id, this.role, this.text);
  final int id;
  final GlazeChatRole role;
  final String text;
}

const _viewport = Size(320, 300);
final _lastLine = GlobalKey();

List<_Msg> _history(int n) => [
  for (var i = 0; i < n; i++)
    _Msg(
      i,
      i.isEven ? GlazeChatRole.user : GlazeChatRole.assistant,
      i.isEven ? 'Question number $i about the tunnel' : 'Answer number $i: the keepalive is longer than the timeout.',
    ),
];

// The last message's body reads [stream], so it grows without a rebuild above.
Widget _scroller(
  Signal<List<_Msg>> items, {
  Signal<bool>? atBottom,
  Readable<bool>? readOnlyAtBottom,
  ValueChanged<bool>? onAtBottomChange,
  Signal<String>? stream,
  bool entrance = false,
  Readable<GlazeReveal?>? reveal,
  bool showJump = true,
}) => SizedBox.fromSize(
  size: _viewport,
  child: GlazeMessageScroller<_Msg>(
    items: items,
    keyOf: (m) => m.id,
    atBottom: readOnlyAtBottom ?? atBottom,
    // A Signal given here is the app's own source: it writes it as asked.
    onAtBottomChange: onAtBottomChange ?? (atBottom == null ? null : (v) => atBottom.value = v),
    reveal: reveal,
    showJump: showJump,
    itemBuilder: (context, m, entering) {
      final last = m.id == items.peek().last.id;
      return GlazeChatMessage(
        role: m.role,
        entrance: entrance && entering,
        body: last && stream != null
            ? Reactive(builder: (context) => Text(stream.value, key: _lastLine))
            : Text(m.text),
      );
    },
  ),
);

ScrollPosition _position(WidgetTester tester) => tester.state<ScrollableState>(find.byType(Scrollable)).position;

double _distanceFromBottom(WidgetTester tester) =>
    _viewportBottom(tester) - tester.getBottomLeft(find.byKey(_lastLine)).dy;

double _viewportBottom(WidgetTester tester) => tester.getBottomLeft(find.byType(CustomScrollView)).dy;

Future<void> _pumpScroller(WidgetTester tester, Widget scroller, {bool reducedMotion = false}) async {
  await pumpGlaze(tester, scroller, size: _viewport, reducedMotion: reducedMotion);
  // The list measures the unbuilt messages over the first frames.
  await tester.pumpAndSettle();
}

void _t(String description, WidgetTesterCallback body) => testWidgets(description, (tester) async {
  // Semantics on: the button's exclusion while hidden shows in the tree.
  final handle = tester.ensureSemantics();
  try {
    await body(tester);
  } finally {
    handle.dispose();
  }
}, variant: TargetPlatformVariant.only(TargetPlatform.macOS));

// One wheel tick; the tick glides, so the next pump moves it a little.
Future<void> _tick(WidgetTester tester, double dy, {PointerDeviceKind kind = PointerDeviceKind.mouse}) async {
  final pointer = TestPointer(1, kind);
  await tester.sendEventToBinding(pointer.hover(tester.getCenter(find.byType(CustomScrollView))));
  await tester.sendEventToBinding(pointer.scroll(Offset(0, dy)));
}

// A wheel tick and the glide it starts, run to its end.
Future<void> _wheel(WidgetTester tester, double dy) async {
  await _tick(tester, dy);
  await tester.pumpAndSettle();
}

FinderBase<SemanticsNode> get _jump => find.semantics.byLabel('Jump to latest');

void main() {
  // The jump button is a Tab stop only while it shows.
  Future<bool> tabReachesScroller(WidgetTester tester) async {
    for (var i = 0; i < 3; i++) {
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
    }
    return FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<GlazeMessageScroller<_Msg>>() !=
        null;
  }

  _t('hidden at the bottom, the jump button is not a Tab stop', (tester) async {
    final items = signal(_history(14));
    await _pumpScroller(tester, _scroller(items));
    expect(await tabReachesScroller(tester), isFalse);
  });

  _t('scrolled away, the jump button is a Tab stop (control)', (tester) async {
    final items = signal(_history(14));
    await _pumpScroller(tester, _scroller(items));
    await _wheel(tester, -120);
    await tester.pump(const Duration(milliseconds: 300));
    expect(await tabReachesScroller(tester), isTrue);
  });

  _t('showJump: false builds no jump button, scrolled away or not', (tester) async {
    final items = signal(_history(14));
    await _pumpScroller(tester, _scroller(items, showJump: false));
    await _wheel(tester, -120);
    await tester.pump(const Duration(milliseconds: 300));
    expect(_jump, findsNothing);
    expect(
      find.descendant(of: find.byType(GlazeMessageScroller<_Msg>), matching: find.byType(GlazeButton)),
      findsNothing,
    );
    expect(await tabReachesScroller(tester), isFalse);
  });

  for (final mode in modes) {
    _t('scrolled up with the jump button (${mode.name})', (tester) async {
      final items = signal(_history(14));
      await pumpGlaze(tester, _scroller(items), mode: mode, size: _viewport);
      await tester.drag(find.byType(CustomScrollView), const Offset(0, 160));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await expectGolden(tester, 'message_scroller/jump-${mode.name}');
    });
  }

  _t('opens at the bottom', (tester) async {
    await _pumpScroller(tester, _scroller(signal(_history(14))));
    final p = _position(tester);
    expect(p.maxScrollExtent, greaterThan(0));
    expect(p.pixels, p.maxScrollExtent);
    expect(_jump, findsNothing);
  });

  _t('at the bottom, appended messages keep it at the bottom', (tester) async {
    final items = signal(_history(14));
    await _pumpScroller(tester, _scroller(items));
    for (var i = 14; i < 18; i++) {
      items.value = [...items.peek(), _Msg(i, GlazeChatRole.assistant, 'Another answer $i\nwith two lines')];
      await tester.pump();
      final p = _position(tester);
      expect(p.pixels, p.maxScrollExtent);
    }
    expect(find.text('Another answer 17\nwith two lines'), findsOneWidget);
  });

  _t('a message growing as it streams keeps its last line where it was', (tester) async {
    final items = signal(_history(6));
    final stream = signal('Writing');
    await _pumpScroller(tester, _scroller(items, stream: stream));
    final rest = _distanceFromBottom(tester);
    var text = 'Writing';
    for (var i = 0; i < 40; i++) {
      text += ' and then another token';
      stream.value = text;
      await tester.pump();
      expect(_distanceFromBottom(tester), closeTo(rest, 0.01), reason: 'growth $i');
      final p = _position(tester);
      expect(p.pixels, p.maxScrollExtent);
    }
    expect(_position(tester).maxScrollExtent, greaterThan(300));
  });

  _t('a wheel scroll up stops following and shows the button; growth then leaves the view', (tester) async {
    final items = signal(_history(14));
    final stream = signal('Writing');
    await _pumpScroller(tester, _scroller(items, stream: stream));
    await _wheel(tester, -120);
    final p = _position(tester);
    final stopped = p.pixels;
    expect(stopped, lessThan(p.maxScrollExtent));
    await tester.pump(const Duration(milliseconds: 300));
    expect(_jump, findsOneWidget);
    stream.value = 'Writing\nmore\nand more\nand more';
    await tester.pump();
    items.value = [...items.peek(), const _Msg(99, GlazeChatRole.user, 'Later')];
    await tester.pump();
    expect(_position(tester).pixels, stopped);
    expect(_position(tester).maxScrollExtent, greaterThan(p.maxScrollExtent - 1));
  });

  _t('wheel ticks glide and accumulate; up stops following, back down resumes it', (tester) async {
    final items = signal(_history(20));
    final atBottom = signal(true);
    await _pumpScroller(tester, _scroller(items, atBottom: atBottom));
    final p = _position(tester);
    final end = p.maxScrollExtent;
    await _tick(tester, -100);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    expect(p.pixels, inExclusiveRange(end - 100, end), reason: 'gliding, not stepped');
    await _tick(tester, -100);
    await tester.pump(const Duration(milliseconds: 16));
    await _tick(tester, -100);
    await tester.pumpAndSettle();
    expect(p.pixels, closeTo(end - 300, 0.01), reason: 'one glide to the summed target');
    expect(atBottom.value, isFalse);
    expect(_jump, findsOneWidget);
    // Growth while scrolled up leaves the view where the glide ended.
    items.value = [...items.peek(), const _Msg(99, GlazeChatRole.user, 'Later')];
    await tester.pump();
    expect(p.pixels, closeTo(end - 300, 0.01));
    await _tick(tester, 1000);
    await tester.pumpAndSettle();
    expect(p.pixels, p.maxScrollExtent);
    expect(atBottom.value, isTrue);
    expect(_jump, findsNothing);
    // Following again: growth keeps the bottom.
    items.value = [...items.peek(), const _Msg(100, GlazeChatRole.user, 'Even later\nand longer')];
    await tester.pump();
    expect(p.pixels, p.maxScrollExtent);
  });

  _t('reduced motion: a wheel tick scrolls at once and still stops following', (tester) async {
    final atBottom = signal(true);
    await _pumpScroller(tester, _scroller(signal(_history(20)), atBottom: atBottom), reducedMotion: true);
    final end = _position(tester).maxScrollExtent;
    await _tick(tester, -100);
    await tester.pump();
    expect(_position(tester).pixels, end - 100);
    expect(atBottom.value, isFalse);
  });

  _t('a drag up stops following; dragging back to the bottom resumes it', (tester) async {
    final items = signal(_history(14));
    final atBottom = signal(true);
    await _pumpScroller(tester, _scroller(items, atBottom: atBottom));
    await tester.drag(find.byType(CustomScrollView), const Offset(0, 200));
    await tester.pump();
    expect(atBottom.value, isFalse);
    await tester.drag(find.byType(CustomScrollView), const Offset(0, -400));
    await tester.pump();
    expect(_position(tester).pixels, _position(tester).maxScrollExtent);
    expect(atBottom.value, isTrue);
    items.value = [...items.peek(), const _Msg(99, GlazeChatRole.user, 'Later')];
    await tester.pump();
    expect(_position(tester).pixels, _position(tester).maxScrollExtent);
  });

  _t('the button scrolls smoothly to the bottom, resumes following and hides', (tester) async {
    final items = signal(_history(20));
    final atBottom = signal(true);
    await _pumpScroller(tester, _scroller(items, atBottom: atBottom));
    await _wheel(tester, -600);
    await tester.pump(const Duration(milliseconds: 300));
    expect(atBottom.value, isFalse);
    await tester.tap(find.byType(GlazeButton));
    await tester.pump();
    expect(atBottom.value, isTrue);
    await tester.pump(const Duration(milliseconds: 100));
    final p = _position(tester);
    expect(p.pixels, inExclusiveRange(0, p.maxScrollExtent), reason: 'travelling, not jumped');
    await tester.pump(const Duration(milliseconds: 500));
    expect(p.pixels, p.maxScrollExtent);
    expect(_jump, findsNothing);
    items.value = [...items.peek(), const _Msg(99, GlazeChatRole.assistant, 'Following again')];
    await tester.pump();
    expect(p.pixels, p.maxScrollExtent);
  });

  _t('reduced motion: the button jumps', (tester) async {
    final items = signal(_history(20));
    await _pumpScroller(tester, _scroller(items), reducedMotion: true);
    await _wheel(tester, -600);
    await tester.pump(const Duration(milliseconds: 300));
    await tester.tap(find.byType(GlazeButton));
    await tester.pump();
    expect(_position(tester).pixels, _position(tester).maxScrollExtent);
  });

  _t('atBottom controlled by a signal the app writes in onAtBottomChange', (tester) async {
    final items = signal(_history(20));
    final atBottom = signal(true);
    await _pumpScroller(tester, _scroller(items, atBottom: atBottom));
    expect(atBottom.value, isTrue);
    // The app turns following off: nothing moves, the button shows.
    atBottom.value = false;
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    items.value = [...items.peek(), const _Msg(99, GlazeChatRole.user, 'Not followed')];
    await tester.pump();
    final p = _position(tester);
    expect(p.pixels, lessThan(p.maxScrollExtent));
    expect(_jump, findsOneWidget);
    // The app turns it on: it scrolls to the end.
    atBottom.value = true;
    await tester.pumpAndSettle();
    expect(p.pixels, p.maxScrollExtent);
    expect(_jump, findsNothing);
  });

  _t('rebuild with another readable: atBottom follows the new one', (tester) async {
    final items = signal(_history(20));
    final a = signal(true), b = signal(false);
    final swap = await pumpGlazeSwap<Signal<bool>>(
      tester,
      a,
      (atBottom) => _scroller(items, atBottom: atBottom),
      size: _viewport,
    );
    await tester.pumpAndSettle();
    expect(_jump, findsNothing);
    await swap(b);
    await tester.pumpAndSettle();
    expect(_jump, findsOneWidget, reason: 'b says not at the bottom: following stops, the button shows');
    b.value = true;
    await tester.pumpAndSettle();
    expect(_jump, findsNothing);
    expect(_position(tester).pixels, _position(tester).maxScrollExtent);
    a.value = false;
    await tester.pumpAndSettle();
    expect(_jump, findsNothing, reason: 'the old signal no longer drives the view');
    b.value = false;
    await tester.pumpAndSettle();
    expect(_jump, findsOneWidget);
  });

  _t('a read-only atBottom is asked and stays put', (tester) async {
    final items = signal(_history(20));
    final shown = computed(() => true);
    final asked = <bool>[];
    await _pumpScroller(tester, _scroller(items, readOnlyAtBottom: shown, onAtBottomChange: asked.add));
    await _wheel(tester, -300);
    await tester.pump(const Duration(milliseconds: 300));
    expect(asked, [false]);
    expect(shown.peek(), isTrue);
    expect(_jump, findsNothing, reason: 'the app has not followed: the button waits for its source');
  });

  _t('uncontrolled: defaultAtBottom starts it and onAtBottomChange hears the changes', (tester) async {
    final items = signal(_history(20));
    final asked = <bool>[];
    await _pumpScroller(
      tester,
      SizedBox.fromSize(
        size: _viewport,
        child: GlazeMessageScroller<_Msg>(
          items: items,
          keyOf: (m) => m.id,
          defaultAtBottom: true,
          onAtBottomChange: asked.add,
          itemBuilder: (context, m, entering) => GlazeChatMessage(role: m.role, body: Text(m.text)),
        ),
      ),
    );
    expect(_jump, findsNothing);
    await _wheel(tester, -300);
    await tester.pump(const Duration(milliseconds: 300));
    expect(asked, [false]);
    expect(_jump, findsOneWidget, reason: 'owned: the scroller wrote its own state');
    await tester.tap(find.byType(GlazeButton));
    await tester.pumpAndSettle();
    expect(asked, [false, true]);
    expect(_jump, findsNothing);
  });

  _t('an internal atBottom works without one passed', (tester) async {
    await _pumpScroller(tester, _scroller(signal(_history(20))));
    await _wheel(tester, -300);
    await tester.pump(const Duration(milliseconds: 300));
    expect(_jump, findsOneWidget);
  });

  _t('messages entering after the first build animate; scrolling back does not replay them', (tester) async {
    final items = signal(_history(14));
    await _pumpScroller(tester, _scroller(items, entrance: true));
    final first = find.text('Question number 12 about the tunnel');
    expect(_opacity(tester, first), 1, reason: 'initial messages skip the entrance');
    items.value = [...items.peek(), const _Msg(99, GlazeChatRole.user, 'Brand new')];
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 30));
    expect(_opacity(tester, find.text('Brand new')), inExclusiveRange(0, 1));
    await tester.pump(const Duration(seconds: 1));
    // Out of view and back: the same state, no entrance.
    _position(tester).jumpTo(0);
    await tester.pump();
    _position(tester).jumpTo(_position(tester).maxScrollExtent);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 30));
    expect(_opacity(tester, find.text('Brand new')), 1);
  });

  _t('the transcript and the jump button are labelled', (tester) async {
    await _pumpScroller(tester, _scroller(signal(_history(20))));
    expect(find.bySemanticsLabel('Conversation'), findsOneWidget);
    expect(find.bySemanticsLabel('Assistant'), findsWidgets);
    expect(find.bySemanticsLabel('You'), findsWidgets);
    await _wheel(tester, -300);
    await tester.pump(const Duration(milliseconds: 300));
    expect(_jump, findsOneWidget);
  });

  _t('the children constructor takes widgets', (tester) async {
    final children = signal<List<Widget>>([
      for (var i = 0; i < 12; i++)
        GlazeChatMessage(key: ValueKey(i), role: GlazeChatRole.assistant, entrance: false, body: Text('Line $i')),
    ]);
    await _pumpScroller(
      tester,
      SizedBox.fromSize(
        size: _viewport,
        child: GlazeMessageScroller.children(children: children),
      ),
    );
    expect(_position(tester).pixels, _position(tester).maxScrollExtent);
    expect(find.text('Line 11'), findsOneWidget);
  });

  _t('the scroll extent holds while scrolling through messages of different heights', (tester) async {
    // 1 to 6 lines each: a list estimating from what is built swings its total.
    final items = signal([
      for (var i = 0; i < 80; i++)
        _Msg(
          i,
          i.isEven ? GlazeChatRole.user : GlazeChatRole.assistant,
          List.filled(1 + i * 7 % 6, 'Line $i').join('\n'),
        ),
    ]);
    await _pumpScroller(tester, _scroller(items));
    final p = _position(tester);
    final extent = p.maxScrollExtent;
    final seen = <double>{};
    for (var i = 0; i < 30; i++) {
      await _tick(tester, -240);
      for (var f = 0; f < 30; f++) {
        await tester.pump(const Duration(milliseconds: 16));
        seen.add(p.maxScrollExtent);
      }
    }
    expect(p.pixels, lessThan(extent / 2), reason: 'scrolled through most of it');
    expect(seen, everyElement(closeTo(extent, 0.5)));

    // A search narrows it (not an append): measured anew, it holds again.
    items.value = [
      for (final m in items.peek())
        if (m.id % 3 == 0) m,
    ];
    await tester.pumpAndSettle();
    final narrowed = p.maxScrollExtent;
    seen.clear();
    for (var i = 0; i < 10; i++) {
      await _tick(tester, 240);
      for (var f = 0; f < 30; f++) {
        await tester.pump(const Duration(milliseconds: 16));
        seen.add(p.maxScrollExtent);
      }
    }
    expect(seen, everyElement(closeTo(narrowed, 0.5)));
  });

  group('reveal', () {
    _t('scrolls an unbuilt message into view, stops following and flashes it', (tester) async {
      final items = signal(_history(200));
      final atBottom = signal(true);
      final reveal = signal<GlazeReveal?>(null);
      await _pumpScroller(tester, _scroller(items, atBottom: atBottom, reveal: reveal));
      await tester.pumpAndSettle();
      expect(find.text('Question number 4 about the tunnel'), findsNothing);

      reveal.value = const GlazeReveal(4);
      await tester.pumpAndSettle();
      final message = find.text('Question number 4 about the tunnel');
      expect(message, findsOneWidget);
      final box = tester.getRect(find.byType(CustomScrollView));
      final top = tester.getRect(message).top;
      expect(top, greaterThan(box.top));
      expect(top, lessThan(box.top + box.height * 0.5));
      expect(atBottom.value, isFalse);
      expect(_jump, findsOne);

      // Following stopped: an appended message leaves the view where it is.
      final before = _position(tester).pixels;
      items.value = [...items.peek(), const _Msg(999, GlazeChatRole.user, 'new')];
      await tester.pumpAndSettle();
      expect(_position(tester).pixels, before);
    });

    _t('rebuild with another readable: reveal follows the new one', (tester) async {
      final items = signal(_history(200));
      final a = signal<GlazeReveal?>(null), b = signal<GlazeReveal?>(null);
      final swap = await pumpGlazeSwap<Readable<GlazeReveal?>>(
        tester,
        a,
        (reveal) => _scroller(items, reveal: reveal),
        size: _viewport,
      );
      await tester.pumpAndSettle();
      await swap(b);
      await tester.pumpAndSettle();
      a.value = const GlazeReveal(4);
      await tester.pumpAndSettle();
      expect(find.text('Question number 4 about the tunnel'), findsNothing, reason: 'the old readable is not followed');
      b.value = const GlazeReveal(4);
      await tester.pumpAndSettle();
      expect(find.text('Question number 4 about the tunnel'), findsOneWidget);
      expect(_jump, findsOne);
    });

    _t('a built message scrolls smoothly; a new request with the same key reveals again', (tester) async {
      final items = signal(_history(12));
      final reveal = signal<GlazeReveal?>(null);
      await _pumpScroller(tester, _scroller(items, reveal: reveal));
      await tester.pumpAndSettle();
      reveal.value = const GlazeReveal(6, alignment: 0);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));
      final mid = _position(tester).pixels;
      await tester.pumpAndSettle();
      final landed = _position(tester).pixels;
      expect(mid, isNot(landed));
      expect(
        tester.getRect(find.textContaining('Question number 6')).top,
        greaterThan(tester.getRect(find.byType(CustomScrollView)).top - 1),
      );
      await _wheel(tester, -200);
      await tester.pumpAndSettle();
      expect(_position(tester).pixels, isNot(landed));
      reveal.value = GlazeReveal(6, alignment: 0);
      await tester.pumpAndSettle();
      expect(_position(tester).pixels, closeTo(landed, 0.5));
    });

    for (final mode in modes) {
      testWidgets('golden: the revealed message flashes (${mode.name})', (tester) async {
        final items = signal(_history(40));
        final reveal = signal<GlazeReveal?>(null);
        await pumpGlaze(
          tester,
          _scroller(items, reveal: reveal),
          mode: mode,
          size: _viewport,
          reducedMotion: true,
        );
        await tester.pumpAndSettle();
        reveal.value = const GlazeReveal(10);
        // Reduced motion: the reveal jumps (one layout per search step), then
        // the flash fades over 1.4s; capture it early in the fade.
        for (var i = 0; i < 6; i++) {
          await tester.pump();
        }
        await tester.pump(const Duration(milliseconds: 150));
        await expectGolden(tester, 'message_scroller/reveal-${mode.name}');
        await tester.pumpAndSettle();
      });
    }

    _t('an unknown key does nothing', (tester) async {
      final items = signal(_history(40));
      final atBottom = signal(true);
      final reveal = signal<GlazeReveal?>(null);
      await _pumpScroller(tester, _scroller(items, atBottom: atBottom, reveal: reveal));
      await tester.pumpAndSettle();
      final at = _position(tester).pixels;
      reveal.value = const GlazeReveal(12345);
      await tester.pumpAndSettle();
      expect(_position(tester).pixels, at);
      expect(atBottom.value, isTrue);
    });
  });
}

double _opacity(WidgetTester tester, Finder of) => tester
    .widgetList<Opacity>(find.ancestor(of: of, matching: find.byType(Opacity)))
    .fold(1.0, (a, o) => a * o.opacity);
