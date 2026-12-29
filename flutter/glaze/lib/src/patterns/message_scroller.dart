import 'dart:async';

import 'package:flutter/foundation.dart' show precisionErrorTolerance;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/rendering.dart' show RenderAbstractViewport;
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';
import 'package:super_sliver_list/super_sliver_list.dart';

import '../components/button.dart';
import '../foundation/readable.dart';
import '../icons/icons.g.dart';
import '../motion/motion.dart';
import '../foundation/smooth_scroll.dart';
import '../motion/spring.dart';
import '../theme/theme.dart';

/// A request to bring one message of a [GlazeMessageScroller] into view (its
/// `reveal`). Requests are events: equal only to themselves, so writing a
/// new one with the same key reveals it again.
@immutable
class GlazeReveal {
  const GlazeReveal(this.key, {this.highlight = true, this.alignment = 0.2});

  /// The message's key (what `keyOf` returns for it).
  final Object key;

  /// Flash the message once it is in view.
  final bool highlight;

  /// Where the message's top lands in the viewport, 0 (top) to 1 (bottom).
  final double alignment;
}

/// Builds one message of a [GlazeMessageScroller]. [entering] is true for a
/// message that arrived after the scroller first showed: pass it to
/// `GlazeChatMessage.entrance` so only new messages play their entrance.
typedef GlazeMessageBuilder<T> = Widget Function(BuildContext context, T item, bool entering);

/// A chat transcript that follows its bottom while content streams in (web
/// `MessageScroller`, patterns/agents/message-scroller.tsx and its `.motion`).
///
/// A pattern: compose it or copy it.
///
/// - **Following.** At the bottom, the view stays pinned when content grows:
///   a message appended, or the last one growing as it streams. Scrolling up
///   at all (wheel, trackpad, drag, keys) stops following; content growth then
///   leaves the view where it is. Scrolling back to within [resumeThreshold]
///   of the bottom resumes it.
/// - **Jump to latest.** While not following, a button floats at the bottom;
///   pressing it scrolls smoothly to the bottom and resumes following (reduced
///   motion: it jumps).
/// - **[reveal]** scrolls to one message by its key and flashes it (a link
///   back to "that moment"); following stops, the jump button returns.
/// - **[atBottom]** is the follow state, with UI SDK's controlled /
///   uncontrolled shape: pass a readable to control it (the scroller reads it
///   and never writes it; a change the scroller makes, a scroll away, the
///   jump button, a [reveal], is asked through [onAtBottomChange], and the app
///   writes its own source; writing `true` there scrolls to the end and
///   follows, `false` stops following), or omit it and the scroller owns it,
///   starting at [defaultAtBottom].
///
/// The anchor is a custom [ScrollPosition] that corrects the offset inside
/// the layout pass that changed the extent (the same mechanism a viewport
/// uses for its own corrections), not a reverse list and not a post-frame
/// jump: no frame ever shows the content moved, so the last line keeps its
/// distance from the bottom edge. A reverse list would also pin the bottom
/// but shifts what the reader is looking at whenever the newest message grows
/// while they are scrolled up, and reverses child, tab and semantics order.
///
/// Scrolling is a plain [CustomScrollView] with clamping physics (no
/// bounce): wheel and trackpad deltas apply directly, as in any scroll view.
///
/// The list is lazy but its extents are remembered: a [SuperSliverList]
/// keeps every message's measured height and, for transcripts up to
/// 500 messages, measures the unbuilt ones in idle
/// frames. A plain `SliverList` estimates the total from whichever messages
/// are built, so the scroll extent and the scrollbar swing by hundreds of
/// pixels while scrolling through messages of different heights.
///
/// Deliberately left out: the web's message rail, and a polite live region
/// (a streamed reply would announce on every token).
class GlazeMessageScroller<T extends Object> extends StatefulWidget {
  const GlazeMessageScroller({
    super.key,
    required this.items,
    required this.itemBuilder,
    this.keyOf,
    this.atBottom,
    this.defaultAtBottom = true,
    this.onAtBottomChange,
    this.reveal,
    this.semanticLabel = 'Conversation',
    this.jumpLabel = 'Jump to latest',
    this.padding = const EdgeInsets.all(16),
    this.spacing = 16,
    this.resumeThreshold = 32,
    this.showJump = true,
  });

  /// A fixed list of message widgets. Give each a [Key]: it is the message's
  /// identity across rebuilds.
  static GlazeMessageScroller<Widget> children({
    Key? key,
    required Readable<List<Widget>> children,
    Readable<bool>? atBottom,
    bool defaultAtBottom = true,
    ValueChanged<bool>? onAtBottomChange,
    Readable<GlazeReveal?>? reveal,
    String semanticLabel = 'Conversation',
    String jumpLabel = 'Jump to latest',
    EdgeInsetsGeometry padding = const EdgeInsets.all(16),
    double spacing = 16,
    double resumeThreshold = 32,
    bool showJump = true,
  }) => GlazeMessageScroller<Widget>(
    key: key,
    items: children,
    itemBuilder: (context, child, _) => child,
    keyOf: (child) => child.key ?? child,
    atBottom: atBottom,
    defaultAtBottom: defaultAtBottom,
    onAtBottomChange: onAtBottomChange,
    reveal: reveal,
    semanticLabel: semanticLabel,
    jumpLabel: jumpLabel,
    padding: padding,
    spacing: spacing,
    resumeThreshold: resumeThreshold,
    showJump: showJump,
  );

  /// The transcript, oldest first.
  final Readable<List<T>> items;
  final GlazeMessageBuilder<T> itemBuilder;

  /// A message's identity (an id); defaults to the item itself.
  final Object Function(T item)? keyOf;

  /// Whether the view is at the bottom and following. Controlled: read, never
  /// written. Null: the scroller owns it, starting at [defaultAtBottom].
  final Readable<bool>? atBottom;

  /// The initial state when [atBottom] is omitted.
  final bool defaultAtBottom;

  /// The scroller asks for a change of [atBottom] (the reader scrolled away
  /// or back, the jump button, a [reveal]); the new state. Not called for the
  /// app's own writes to its source.
  final ValueChanged<bool>? onAtBottomChange;

  /// Scroll-to-a-message requests: each new [GlazeReveal] written here
  /// scrolls its message into view (smoothly when it is built, else in one
  /// jump), stops following (the jump button shows) and, with
  /// [GlazeReveal.highlight], flashes the message. A key not in [items] is
  /// ignored. Write a new request object to reveal the same key again.
  final Readable<GlazeReveal?>? reveal;
  final String semanticLabel;

  /// The jump button's accessible name.
  final String jumpLabel;
  final EdgeInsetsGeometry padding;
  final double spacing;

  /// How close to the bottom (px) a scroll toward it counts as arriving.
  final double resumeThreshold;

  /// Whether the scroller builds its own jump button. False when the app
  /// draws its own (e.g. above a composer floating over the end): the built-in
  /// one is then not built at all, so it is never a focus stop or a semantic node.
  final bool showJump;

  @override
  State<GlazeMessageScroller<T>> createState() => _GlazeMessageScrollerState<T>();
}

/// The controller of a following scroll view: owns the follow flag and builds
/// the pinning [ScrollPosition].
class _FollowController extends ScrollController {
  _FollowController({required this.follow, required this.threshold}) : super(keepScrollOffset: false);

  /// Pinned to the bottom: layout keeps the offset at the end.
  bool follow;
  double threshold;

  /// Called when a user scroll changes [follow].
  void Function(bool follow)? onFollowChange;

  @override
  ScrollPosition createScrollPosition(ScrollPhysics physics, ScrollContext context, ScrollPosition? oldPosition) =>
      _FollowPosition(this, physics: physics, context: context, oldPosition: oldPosition);

  void _user(bool value) {
    if (follow == value) return;
    follow = value;
    onFollowChange?.call(value);
  }
}

class _FollowPosition extends ScrollPositionWithSingleContext {
  _FollowPosition(this._owner, {required super.physics, required super.context, super.oldPosition});

  final _FollowController _owner;
  bool _programmatic = false;
  int _run = 0;

  // A scroll up shorter than this while pinned is not a decision to leave.
  static const _slop = 4.0;

  @override
  bool applyContentDimensions(double minScrollExtent, double maxScrollExtent) {
    final settled = super.applyContentDimensions(minScrollExtent, maxScrollExtent);
    if (_owner.follow && !_programmatic && hasPixels && maxScrollExtent >= minScrollExtent) {
      if ((pixels - maxScrollExtent).abs() > precisionErrorTolerance) {
        // The extent changed under a pinned view: re-pin inside this layout,
        // and lay out again with the corrected offset.
        correctPixels(maxScrollExtent);
        return false;
      }
    }
    return settled;
  }

  @override
  void didUpdateScrollPositionBy(double delta) {
    super.didUpdateScrollPositionBy(delta);
    if (_programmatic) return;
    final distance = maxScrollExtent - pixels;
    if (delta < 0 && _owner.follow && distance > _slop) {
      _owner._user(false);
    } else if (delta > 0 && !_owner.follow && distance <= _owner.threshold) {
      _owner._user(true);
    }
  }

  /// Scrolls to [target] without being read as a user scroll (a reveal: the
  /// caller has stopped following). [onEnd] runs when it lands.
  void revealTo(double target, {required bool smooth, VoidCallback? onEnd}) {
    final run = ++_run;
    final to = target.clamp(minScrollExtent, maxScrollExtent);
    if (!smooth || (to - pixels).abs() < 1) {
      _programmatic = true;
      jumpTo(to);
      _programmatic = false;
      onEnd?.call();
      return;
    }
    _programmatic = true;
    unawaited(
      animateTo(to, duration: const Duration(milliseconds: 320), curve: glazeEaseOut).whenComplete(() {
        if (run != _run) return;
        _programmatic = false;
        onEnd?.call();
      }),
    );
  }

  /// Runs [move] (a jump) without it being read as a user scroll.
  void withoutFollow(VoidCallback move) {
    ++_run;
    _programmatic = true;
    try {
      move();
    } finally {
      _programmatic = false;
    }
  }

  /// Scrolls to the end. The caller has already set the follow flag.
  void scrollToEnd({required bool smooth}) {
    final run = ++_run;
    final target = maxScrollExtent;
    if (!smooth || (target - pixels).abs() < 1) {
      _programmatic = false;
      if (pixels != target) jumpTo(target);
      return;
    }
    _programmatic = true;
    unawaited(
      animateTo(target, duration: const Duration(milliseconds: 320), curve: glazeEaseOut).whenComplete(() {
        if (run != _run) return;
        _programmatic = false;
        // Landed (or the user took over): content that grew on the way is
        // caught up, a reader who left stays where they are.
        final distance = maxScrollExtent - pixels;
        if (_owner.follow && distance > 0) jumpTo(maxScrollExtent);
        if (distance > _owner.threshold) _owner._user(false);
      }),
    );
  }
}

final Readable<GlazeReveal?> _noReveal = Readable<GlazeReveal?>.constant(null, name: 'scroller.noReveal');

class _GlazeMessageScrollerState<T extends Object> extends State<GlazeMessageScroller<T>>
    with TickerProviderStateMixin, ReactiveState<GlazeMessageScroller<T>> {
  late final Signal<bool> _own = signal(widget.defaultAtBottom, name: 'scroller.atBottom');
  Readable<bool> get _atBottom => widget.atBottom ?? _own;

  // Asks for [value]: the callback first, then the scroller's own state when
  // it owns it. A controlled state is the app's to write.
  void _setAtBottom(bool value) {
    if (_atBottom.peek() == value) return;
    widget.onAtBottomChange?.call(value);
    if (widget.atBottom == null) _own.value = value;
  }

  // The watchers follow whichever `atBottom` / `reveal` the scroller was last given.
  late final WidgetInput<Readable<bool>> _atBottomIn = input(_atBottom, name: 'scroller.atBottomIn');
  late final WidgetInput<Readable<GlazeReveal?>> _revealIn = input(
    widget.reveal ?? _noReveal,
    name: 'scroller.revealIn',
  );

  late final _FollowController _controller = _FollowController(
    follow: _atBottom.peek(),
    threshold: widget.resumeThreshold,
  );
  late final GlazeMotion<double> _button = motionDouble(_atBottom.peek() ? 0 : 1, name: 'scroller.button');
  late final Set<Object> _initial = {for (final item in widget.items.peek()) _key(item)};
  late final void Function() _stop;
  bool _reduced = false;

  // The messages the lazy list has built, by key (a reveal measures them).
  final _hosts = <Object, _MessageHostState>{};
  final _list = ListController();
  // The keys the list was last built with: a change that is not an append
  // drops the remembered extents (they are by index).
  List<Object> _keys = const [];
  int _revealRun = 0;

  Object _key(T item) => (widget.keyOf ?? (T i) => i)(item);

  @override
  void initState() {
    super.initState();
    _controller.onFollowChange = _setAtBottom;
    _stop = watch(() => _atBottomIn.now, (bottom, _, _) {
      _button.animateTo(
        bottom ? 0 : 1,
        const GlazeTransition.tween(Duration(milliseconds: 150), glazeTailwindEase),
        reduced: false,
      );
      if (bottom == _controller.follow) return;
      _controller.follow = bottom;
      if (bottom && _controller.hasClients) {
        (_controller.position as _FollowPosition).scrollToEnd(smooth: !_reduced);
      }
    });
    watch(() => _revealIn.now, (request, _, _) {
      if (request != null) _reveal(request);
    });
  }

  void _reveal(GlazeReveal request) {
    final index = [for (final item in widget.items.peek()) _key(item)].indexOf(request.key);
    if (index < 0 || !_controller.hasClients || !_list.isAttached) return;
    final run = ++_revealRun;
    // A reveal is a decision to read: stop following, the jump button shows.
    _controller.follow = false;
    _setAtBottom(false);
    final position = _controller.position as _FollowPosition;
    void flash() {
      if (mounted && run == _revealRun && request.highlight) {
        _hosts[request.key]?.flash();
      }
    }

    final box = _hosts[request.key]?.context.findRenderObject() as RenderBox?;
    if (box != null && box.attached && box.hasSize) {
      // Built: its place is measured; glide there.
      final target = RenderAbstractViewport.of(box).getOffsetToReveal(box, request.alignment).offset;
      position.revealTo(target, smooth: !_reduced, onEnd: flash);
      return;
    }
    // Not built: one jump to the list's offset for it (exact once laid out:
    // the list corrects in the layout the jump causes), then the flash.
    position.withoutFollow(
      () => _list.jumpToItem(index: index * 2, scrollController: _controller, alignment: request.alignment),
    );
    WidgetsBinding.instance.addPostFrameCallback((_) => flash());
    WidgetsBinding.instance.ensureVisualUpdate();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void didUpdateWidget(GlazeMessageScroller<T> old) {
    super.didUpdateWidget(old);
    assert(
      (old.atBottom == null) == (widget.atBottom == null),
      'GlazeMessageScroller switched between controlled (atBottom given) and uncontrolled after mount.',
    );
    _controller.threshold = widget.resumeThreshold;
    _atBottomIn.sync(_atBottom);
    _revealIn.sync(widget.reveal ?? _noReveal);
  }

  @override
  void dispose() {
    _stop();
    _button.dispose();
    _list.dispose();
    _controller.dispose();
    super.dispose();
  }

  Widget _jump(GlazeThemeData t) {
    return Reactive(
      builder: (context) {
        final p = _button.value.value;
        return IgnorePointer(
          ignoring: _atBottom.value,
          // Hidden at the bottom: not a Tab stop either.
          child: ExcludeFocus(
            excluding: _atBottom.value,
            child: ExcludeSemantics(
              excluding: p == 0,
              child: Opacity(
                opacity: p,
                child: Transform.translate(
                  offset: Offset(0, _reduced ? 0 : 8 * (1 - p)),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: t.colors.background,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: t.colors.border),
                      boxShadow: [BoxShadow(color: t.shadows.drop, blurRadius: 8, offset: const Offset(0, 2))],
                    ),
                    child: GlazeButton.icon(
                      icon: iconArrowDown,
                      semanticLabel: widget.jumpLabel,
                      variant: GlazeButtonVariant.ghost,
                      onPressed: () => _setAtBottom(true),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  // The list remembers extents by index: an append keeps them, anything else
  // (a search narrowing the transcript, an edit in the middle) makes them
  // estimates again, measured anew.
  void _keysChanged(List<Object> keys) {
    final old = _keys;
    _keys = keys;
    if (!_list.isAttached || old.isEmpty) return;
    final append = keys.length >= old.length && Iterable<int>.generate(old.length).every((i) => keys[i] == old[i]);
    if (!append) _list.invalidateAllExtents();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.semanticLabel,
      child: Stack(
        children: [
          Positioned.fill(
            child: RawScrollbar(
              controller: _controller,
              thickness: 6,
              radius: const Radius.circular(3),
              thumbColor: t.colors.mutedForeground.withValues(alpha: 0.5),
              // overscroll: false skips the behavior's chrome hook, so the wheel
              // glide is added here, on this scroller's own controller.
              child: GlazeSmoothWheel(
                controller: _controller,
                axisDirection: AxisDirection.down,
                child: ScrollConfiguration(
                  behavior: ScrollConfiguration.of(context).copyWith(
                    scrollbars: false,
                    overscroll: false,
                    physics: const ClampingScrollPhysics(),
                    dragDevices: {PointerDeviceKind.touch, PointerDeviceKind.trackpad, PointerDeviceKind.stylus},
                  ),
                  child: CustomScrollView(
                    controller: _controller,
                    slivers: [
                      SliverPadding(
                        padding: widget.padding,
                        sliver: Reactive(
                          builder: (context) {
                            final list = widget.items.value;
                            final keys = [for (final item in list) _key(item)];
                            _keysChanged(keys);
                            final index = {for (var i = 0; i < keys.length; i++) keys[i]: i};
                            // Separators sit between messages: message i is child 2i.
                            return SuperSliverList.separated(
                              listController: _list,
                              extentPrecalculationPolicy: _precalculate,
                              itemCount: list.length,
                              findChildIndexCallback: (key) {
                                final i = key is ValueKey<Object> ? index[key.value] : null;
                                return i == null ? null : i * 2;
                              },
                              separatorBuilder: (context, _) => SizedBox(height: widget.spacing),
                              itemBuilder: (context, i) => _MessageHost(
                                key: ValueKey<Object>(keys[i]),
                                id: keys[i],
                                hosts: _hosts,
                                child: widget.itemBuilder(context, list[i], !_initial.contains(keys[i])),
                              ),
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          if (widget.showJump) Positioned(left: 0, right: 0, bottom: 16, child: Center(child: _jump(t))),
        ],
      ),
    );
  }
}

/// Measure every message of a transcript up to 500 messages in idle frames,
/// so the scroll extent is exact. Beyond that one message's error barely
/// moves the scrollbar, and measuring all would cost more than it saves.
final class _Precalculate extends ExtentPrecalculationPolicy {
  @override
  bool shouldPrecalculateExtents(ExtentPrecalculationContext context) =>
      // Children: messages and the separators between them.
      context.numberOfItems <= 999;
}

final _precalculate = _Precalculate();

/// One message in the list: registers itself (by key) while built, and
/// paints a reveal's flash behind the message.
class _MessageHost extends StatefulWidget {
  const _MessageHost({super.key, required this.id, required this.hosts, required this.child});
  final Object id;
  final Map<Object, _MessageHostState> hosts;
  final Widget child;
  @override
  State<_MessageHost> createState() => _MessageHostState();
}

class _MessageHostState extends State<_MessageHost> with TickerProviderStateMixin {
  late final GlazeMotion<double> _flash = motionDouble(0, name: 'scroller.reveal.flash');

  @override
  void initState() {
    super.initState();
    widget.hosts[widget.id] = this;
  }

  @override
  void didUpdateWidget(_MessageHost old) {
    super.didUpdateWidget(old);
    if (old.id != widget.id && identical(old.hosts[old.id], this)) {
      old.hosts.remove(old.id);
    }
    widget.hosts[widget.id] = this;
  }

  @override
  void dispose() {
    if (identical(widget.hosts[widget.id], this)) {
      widget.hosts.remove(widget.id);
    }
    _flash.dispose();
    super.dispose();
  }

  /// Lights the message, then fades it out (a fade: reduced motion keeps it).
  void flash() {
    if (!mounted) return;
    _flash.jumpTo(1);
    _flash.animateTo(0, const GlazeTransition.tween(Duration(milliseconds: 1400), Curves.easeOut));
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return ReactivePaint(painter: _FlashPainter(_flash.value, t.brand.soft, t.shape.bg), child: widget.child);
  }
}

class _FlashPainter extends ReactivePainter {
  _FlashPainter(this.amount, this.color, this.radius);
  final Readable<double> amount;
  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    final a = amount.value;
    if (a <= 0) return;
    final rect = (Offset.zero & size).inflate(6);
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect, Radius.circular(radius)),
      Paint()..color = color.withValues(alpha: color.a * a),
    );
  }
}
