import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../foundation/placement.dart';
import '../motion/motion.dart';
import '../tokens/tokens.g.dart';

/// An anchored popup without a look: what UI SDK's popup parts do for
/// Popover, Menu, Select and Tooltip. Its owner (a raw widget with a
/// controller) holds the open state and decides every change.
///
/// - **State**: [open] is the owner's signal; the popup only follows it and
///   never writes it.
/// - **Presence**: the content mounts on open and stays until its exit motion
///   ends (FF popup motion: opacity, a 4px slide away from the anchor and
///   scaleY 0.96 → 1 from the anchor's edge, on the [tier]'s enter spring;
///   out on its exit tween). Reduced motion keeps the fade only.
/// - **Placement**: [side], [align], offsets, flip and shift
///   ([glazePlace]).
/// - **Dismissal** (when [dismissible]): Escape and a press outside the
///   anchor and the content are asked of the owner ([onDismiss]), whose
///   change funnel decides.
/// - **Focus**: when it closes with focus inside, focus returns to the
///   anchor ([anchorFocus]).
class RawPopup extends StatefulWidget {
  const RawPopup({
    super.key,
    required this.open,
    required this.anchor,
    required this.content,
    this.side = GlazeSide.bottom,
    this.align = GlazeAlign.center,
    this.sideOffset = 4,
    this.alignOffset = 0,
    this.collisionPadding = 8,
    this.dismissible = true,
    this.tier = GlazeMotionTokens.moderate,
    this.anchorFocus,
    this.matchAnchorWidth = false,
    this.pose = RawPopupPose.unfold,
    this.modal = false,
    required this.onDismiss,
    this.groupId,
    this.onExited,
  });

  final Readable<bool> open;
  final Widget Function(BuildContext context, Readable<bool> open) anchor;
  final Widget Function(BuildContext context, Readable<bool> open) content;
  final GlazeSide side;
  final GlazeAlign align;
  final double sideOffset;
  final double alignOffset;
  final double collisionPadding;
  final bool dismissible;
  final GlazeMotionTier tier;
  final FocusNode? anchorFocus;
  final bool matchAnchorWidth;

  /// Escape or a press outside, asked instead of written: the owner's change
  /// funnel decides whether [open] becomes false.
  final ValueChanged<PopupDismissal> onDismiss;

  /// How it enters.
  final RawPopupPose pose;

  /// Puts a transparent barrier under the content: the page below takes no
  /// pointer input while it is open, and a press on it dismisses.
  final bool modal;

  /// The tap region group the anchor and the content join; a nested popup
  /// (a submenu) passes its parent's, so a press in either is not outside.
  /// Null: a group of its own.
  final Object? groupId;

  /// The content has closed and left (its exit motion ended).
  final VoidCallback? onExited;

  @override
  State<RawPopup> createState() => _RawPopupState();
}

/// How a popup was dismissed.
enum PopupDismissal { escapeKey, outsidePress }

/// The enter pose of a popup.
enum RawPopupPose {
  /// Popover, menu, select: slide 4px from the anchor, scaleY 0.96.
  unfold,

  /// Tooltip: scale 0.96 from the anchor.
  scale,
}

class _RawPopupState extends State<RawPopup> with TickerProviderStateMixin, ReactiveState<RawPopup> {
  Readable<bool> get _open => widget.open;
  final _portal = OverlayPortalController();
  late final GlazeMotion<double> _presence = motionDouble(0, name: 'popup.presence');
  final _ownGroup = Object();
  Object get _group => widget.groupId ?? _ownGroup;
  // Where the popup landed (its side after flipping, the origin it scales
  // from): measured in layout, it reaches the pose after the frame. The first
  // frame of an enter is at presence 0 (transparent), so a flip is never seen
  // with the wrong origin.
  final Signal<GlazePlacement?> _placed = signal(null, name: 'popup.placed');
  late final WidgetInput<bool> _reducedIn = input(false, name: 'popup.reduced');
  late final Computed<double> _alpha = computed(() => _presence.value.value.clamp(0.0, 1.0), name: 'popup.alpha');
  late final Computed<Matrix4> _pose = computed(() {
    final hidden = 1 - _presence.value.value;
    if (_reducedIn.readable.value) return Matrix4.identity();
    final side = _placed.value?.side ?? widget.side;
    final dy = switch (side) {
      GlazeSide.bottom => -4.0 * hidden,
      GlazeSide.top => 4.0 * hidden,
      _ => 0.0,
    };
    final s = 1 - 0.04 * hidden;
    return Matrix4.translationValues(0, dy, 0)..scaleByDouble(widget.pose == RawPopupPose.scale ? s : 1, s, 1, 1);
  }, name: 'popup.pose');
  void Function()? _stop;
  Readable<bool>? _watched;
  final _contentFocus = FocusScopeNode(debugLabel: 'GlazePopup content');

  @override
  void initState() {
    super.initState();
    _watch();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reducedIn.sync(glazeReducedMotion(context));
  }

  @override
  void didUpdateWidget(RawPopup old) {
    super.didUpdateWidget(old);
    if (!identical(_open, _watched)) {
      _stop?.call();
      _watch();
    }
  }

  void _watch() {
    _watched = _open;
    // The first apply (previous == null) runs after the frame: it shows a
    // popup that mounts open; later ones follow a write to the open signal.
    _stop = watch(() => _open.value, (open, previous, _) {
      final first = previous == null;
      if (open) {
        _show();
      } else if (!first) {
        _hide();
      }
    });
  }

  void _show() {
    if (!mounted || !_open.peek()) return;
    _portal.show();
    _presence.animateTo(1, GlazeTransition.spring(widget.tier), reduced: false);
  }

  void _hide() {
    if (!mounted) return;
    final hadFocus = _contentFocus.hasFocus;
    _presence.animateTo(
      0,
      GlazeTransition.exit(widget.tier),
      onEnd: () {
        if (mounted && !_open.peek()) {
          _portal.hide();
          widget.onExited?.call();
        }
      },
    );
    if (hadFocus) widget.anchorFocus?.requestFocus();
  }

  void _onPlaced(GlazePlacement p) {
    final was = _placed.peek();
    if (was != null && was.side == p.side && was.origin == p.origin) return;
    SchedulerBinding.instance.addPostFrameCallback((_) {
      if (mounted) _placed.value = p;
    });
  }

  @override
  void dispose() {
    _stop?.call();
    _presence.dispose();
    _contentFocus.dispose();
    super.dispose();
  }

  void _dismiss(PopupDismissal how) {
    if (!widget.dismissible || !_open.peek()) return;
    widget.onDismiss(how);
  }

  @override
  Widget build(BuildContext context) {
    final direction = Directionality.of(context);
    return OverlayPortal.overlayChildLayoutBuilder(
      controller: _portal,
      overlayChildBuilder: (context, info) {
        final anchor = MatrixUtils.transformRect(info.childPaintTransform, Offset.zero & info.childSize);
        final layout = CustomSingleChildLayout(
          delegate: GlazePopupLayout(
            anchor: anchor,
            side: widget.side,
            align: widget.align,
            sideOffset: widget.sideOffset,
            alignOffset: widget.alignOffset,
            collisionPadding: widget.collisionPadding,
            direction: direction,
            matchAnchorWidth: widget.matchAnchorWidth,
            onPlaced: _onPlaced,
          ),
          child: TapRegion(
            groupId: _group,
            onTapOutside: (_) => _dismiss(PopupDismissal.outsidePress),
            child: Shortcuts(
              shortcuts: const {SingleActivator(LogicalKeyboardKey.escape): DismissIntent()},
              child: Actions(
                actions: {
                  DismissIntent: CallbackAction<DismissIntent>(
                    onInvoke: (_) {
                      _dismiss(PopupDismissal.escapeKey);
                      return null;
                    },
                  ),
                },
                child: FocusScope(
                  node: _contentFocus,
                  // The FF popup pose on the composite layer: no rebuild per
                  // frame; the origin is rebuilt only when the side flips.
                  child: Reactive(
                    builder: (context) => ReactiveTransform(
                      alignment: _placed.value?.origin ?? const Alignment(0, -1),
                      transform: _pose,
                      child: ReactiveOpacity(
                        opacity: _alpha,
                        child: Reactive(
                          // Inert while leaving: the closed content takes no input.
                          builder: (context) =>
                              IgnorePointer(ignoring: !_open.value, child: widget.content(context, _open)),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
        if (!widget.modal) return layout;
        return Stack(
          fit: StackFit.expand,
          children: [
            const Listener(behavior: HitTestBehavior.opaque, child: SizedBox.expand()),
            layout,
          ],
        );
      },
      child: TapRegion(groupId: _group, child: widget.anchor(context, _open)),
    );
  }
}
