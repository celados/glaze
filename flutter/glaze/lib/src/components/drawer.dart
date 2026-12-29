import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/sheet_controller.dart';
import '../behavior/snap_points.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/sheet.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'button.dart';

/// The edge a [GlazeDrawer] comes from.
enum GlazeDrawerSide {
  /// The bottom edge (the web default); has a handle.
  bottom,

  /// The top edge; has a handle.
  top,

  /// The left edge.
  left,

  /// The right edge.
  right,

  /// The leading edge: left in left-to-right text, right in right-to-left.
  start,

  /// The trailing edge: right in left-to-right text, left in right-to-left.
  end,
}

SheetEdge _resolve(GlazeDrawerSide side, TextDirection direction) {
  final ltr = direction == TextDirection.ltr;
  return switch (side) {
    GlazeDrawerSide.bottom => SheetEdge.bottom,
    GlazeDrawerSide.top => SheetEdge.top,
    GlazeDrawerSide.left => SheetEdge.left,
    GlazeDrawerSide.right => SheetEdge.right,
    GlazeDrawerSide.start => ltr ? SheetEdge.left : SheetEdge.right,
    GlazeDrawerSide.end => ltr ? SheetEdge.right : SheetEdge.left,
  };
}

/// What a [GlazeDrawer] hands its trigger builder (the same contract as
/// `GlazePopoverTrigger`).
class GlazeDrawerTrigger {
  GlazeDrawerTrigger._(this._trigger);
  final RawSheetTrigger _trigger;

  /// The drawer's open state (reactive).
  Readable<bool> get open => _trigger.open;

  /// Give it to the trigger button's `focusNode`: focus returns to it when the
  /// drawer closes.
  FocusNode get focusNode => _trigger.focusNode;

  /// Asks to open or close the drawer (through `onOpenChange`, reason
  /// `triggerPress`): the trigger's `onPressed`.
  void toggle() => _trigger.toggle();
}

/// The open drawer, from inside its content ([GlazeDrawer.of]).
class GlazeDrawerHandle {
  GlazeDrawerHandle._(this._scope);
  final RawSheetScope _scope;

  /// The drawer's open state (reactive).
  Readable<bool> get open => _scope.controller.open;

  /// The drawer's snap point (reactive).
  Readable<SnapPoint> get snapPoint => _scope.controller.snapPoint;

  /// Give it to the one list directly inside the drawer: dragging it moves
  /// the sheet first, then scrolls, in one gesture.
  ScrollController get scrollController => _scope.scrollController;

  /// Closes the drawer (a close part: through `onOpenChange`).
  void close() => _scope.close();
}

class _DrawerScope extends InheritedWidget {
  const _DrawerScope({required this.handle, required super.child});
  final GlazeDrawerHandle handle;

  @override
  bool updateShouldNotify(_DrawerScope old) => !identical(old.handle, handle);
}

/// The Fluid drawer (web `src/components/drawer.tsx` over UI SDK's Drawer, docs
/// `components/drawer.md`): a sheet from an edge of the screen, on [RawSheet].
///
/// **Look** (`src/stylex/drawer.ts`, `src/styles/drawer.stylex.ts`): a scrim
/// over the whole window (modal only) and a sheet raised four levels above
/// where it opens (level-4 shadow), 24px padded, children in a column at 16px
/// gaps. The edge away from the screen's is rounded (`shape.sheet`). A side
/// sheet is [size] wide (`size.dialogSm`, at most the window less 48px) and
/// full height; a bottom or top sheet spans the width and is as tall as its
/// content (or its largest snap point), at most [size] (the window less 48px).
/// Bottom and top sheets carry a handle: a 36x4 grip in a 48x24 target. The
/// [title] is `size.title`, semibold, the [description] `size.text` in
/// `mutedForeground`.
///
/// **Motion**: the sheet travels in from its edge on the `slow` enter spring
/// and out on the exit tween; a released drag settles on UI SDK's velocity
/// spring (iOS sheet physics) from the finger's speed. The scrim dims with the
/// sheet's travel. Reduced motion keeps a fade and drops the travel. The sheet
/// moves by a composited transform, never a rebuild.
///
/// **Behavior** (UI SDK, through [RawSheet]): modal by default, the page below
/// takes no input, focus moves to the first control inside, Tab stays inside,
/// Escape, an outside press ([closeOnOutsidePress]) and the system back close
/// it, and focus returns to the trigger. The sheet follows a drag toward and
/// away from its edge (rubber band past the largest snap point); the release
/// projects the fling onto [snapPoints] or closes. [dismissible] false refuses
/// the drag, Escape, back and outside press with a nudge (the close parts still
/// work). Every user close and snap point change goes through [onOpenChange] /
/// [onSnapPointChange], which can cancel or override it. A list given
/// [GlazeDrawerHandle.scrollController] hands its drags off to the sheet. The
/// sheet is a dialog named by [title], with Expand / Collapse / Close screen
/// reader actions.
///
/// **Without a [trigger]** the drawer is mounted in place: it fills its parent
/// (a `Stack` over the region it belongs to) and the sheet comes from that
/// box's edge, clipped to it; the app owns [open] and builds nothing else.
/// Closed, it builds nothing. This is the shape of a non-modal inspector
/// beside a list ([modal] false, [closeOnOutsidePress] false,
/// [initialFocus] [SheetInitialFocus.none], [returnFocus] the list's row):
/// the page stays live, pressing another row swaps the content (give it a
/// [contentKey] to cross-fade), and [size] can change while it is open
/// (the `slow` spring, the sheet flush with its edge throughout).
///
/// Left out against UI SDK: nested sheets, `driver`, `dismissAttempt` and
/// `modalAbove`.
class GlazeDrawer extends StatelessWidget {
  const GlazeDrawer({
    super.key,
    this.trigger,
    required this.content,
    this.contentKey,
    this.title,
    this.description,
    this.onBack,
    this.backLabel = 'Back',
    this.open,
    this.defaultOpen = false,
    this.snapPoint,
    this.defaultSnapPoint,
    this.snapPoints = const [SnapPoint.content],
    this.side = GlazeDrawerSide.bottom,
    this.size,
    this.modal = true,
    this.closeOnOutsidePress = true,
    this.dismissible = true,
    this.showClose = false,
    this.showHandle,
    this.returnFocus,
    this.initialFocus = SheetInitialFocus.first,
    this.onOpenChange,
    this.onSnapPointChange,
    this.semanticLabel,
  });

  /// Builds the trigger, usually a `GlazeButton` with `onPressed: t.toggle`,
  /// `focusNode: t.focusNode`. Null: the drawer is mounted in place and
  /// controlled through [open] (see the class doc).
  final Widget Function(BuildContext context, GlazeDrawerTrigger trigger)? trigger;

  /// The body under the header. Use [GlazeDrawer.of] or [GlazeDrawerClose] to
  /// close from inside.
  final WidgetBuilder content;

  /// Identifies what [content] shows (the inspected row, a level of a stack).
  /// A new key cross-fades the old body out and the new one in, the header
  /// with it; the sheet itself stays put. Null: the body is updated in place.
  final Object? contentKey;

  /// Names the dialog and heads the sheet.
  final String? title;

  /// Under the title.
  final String? description;

  /// A back button (‹) before the title: a level of a stacked drawer goes up
  /// one. The app pops its own stack here.
  final VoidCallback? onBack;

  /// The back button's tooltip and screen-reader label.
  final String backLabel;

  /// The open state, controlled: read, never written. The app writes its own
  /// source in [onOpenChange] (`open: s, onOpenChange: (v, _) => s.value = v`).
  /// Omitted, the drawer keeps its own, starting at [defaultOpen].
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// The target snap point, controlled like [open]; write it in
  /// [onSnapPointChange]. Omitted, the drawer keeps its own, starting at
  /// [defaultSnapPoint].
  final Readable<SnapPoint>? snapPoint;

  /// The initial snap point when [snapPoint] is omitted (default: the first
  /// of [snapPoints]).
  final SnapPoint? defaultSnapPoint;

  /// Where the sheet rests, ascending: fractions of the window (`0.4`),
  /// pixels, or [SnapPoint.content].
  final List<SnapPoint> snapPoints;

  /// The edge it comes from.
  final GlazeDrawerSide side;

  /// A side sheet's width (default `size.dialogSm`) or a bottom / top sheet's
  /// maximum height (default the window less 48px).
  final double? size;

  /// Dims the page and blocks it: focus is trapped. Off, the page stays live
  /// and there is no scrim.
  final bool modal;

  /// A press outside the sheet closes it.
  final bool closeOnOutsidePress;

  /// Whether dragging the sheet to its edge, Escape, back and an outside press
  /// close it.
  final bool dismissible;

  /// A close button in the header.
  final bool showClose;

  /// The grip. Default: on for bottom and top sheets, never shown on side
  /// sheets.
  final bool? showHandle;

  /// A user or agent asks to open or close it: cancel or override the change
  /// in [ChangeDetails]. A controlled app writes its own source here; a write to
  /// that source is the caller's and is not reported.
  final GlazeChangeCallback<bool, SheetChangeReason>? onOpenChange;

  /// A drag or a screen reader asks to move to another snap point.
  final GlazeChangeCallback<SnapPoint, SheetChangeReason>? onSnapPointChange;

  /// Names the dialog when there is no [title].
  final String? semanticLabel;

  /// Gets focus back when the drawer closes with focus inside it. Default:
  /// the trigger; without one, nothing moves focus.
  final FocusNode? returnFocus;

  /// Where focus goes on opening: the first control inside (default), or
  /// nowhere ([SheetInitialFocus.none]: an inspector beside a list that keeps
  /// the keyboard).
  final SheetInitialFocus initialFocus;

  /// The drawer whose content builds [context].
  static GlazeDrawerHandle of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<_DrawerScope>();
    assert(scope != null, 'GlazeDrawer.of called outside a drawer content.');
    return scope!.handle;
  }

  @override
  Widget build(BuildContext context) {
    final w = this;
    final trigger = w.trigger;
    return _DrawerLayer(
      trigger: trigger == null ? null : (context, t) => trigger(context, GlazeDrawerTrigger._(t)),
      open: w.open,
      defaultOpen: w.defaultOpen,
      snapPoint: w.snapPoint,
      defaultSnapPoint: w.defaultSnapPoint,
      snapPoints: w.snapPoints,
      side: w.side,
      size: w.size,
      modal: w.modal,
      closeOnOutsidePress: w.closeOnOutsidePress,
      dismissible: w.dismissible,
      showClose: w.showClose,
      showHandle: w.showHandle,
      title: w.title,
      description: w.description,
      onBack: w.onBack,
      backLabel: w.backLabel,
      semanticLabel: w.semanticLabel,
      content: w.content,
      contentKey: w.contentKey,
      returnFocus: w.returnFocus,
      initialFocus: w.initialFocus,
      onOpenChange: w.onOpenChange,
      onSnapPointChange: w.onSnapPointChange,
    );
  }
}

/// Shows a drawer without owning a trigger: inserts it in the nearest
/// [Overlay], opened, and completes when it has closed and left. Focus
/// returns to what had it. Close it from inside with [GlazeDrawer.of].
Future<void> showGlazeDrawer(
  BuildContext context, {
  required WidgetBuilder content,
  String? title,
  String? description,
  GlazeDrawerSide side = GlazeDrawerSide.bottom,
  List<SnapPoint> snapPoints = const [SnapPoint.content],
  double? size,
  bool modal = true,
  bool closeOnOutsidePress = true,
  bool dismissible = true,
  bool showClose = false,
  bool? showHandle,
  String? semanticLabel,
}) {
  final done = Completer<void>();
  final overlay = Overlay.of(context);
  final theme = GlazeTheme.of(context);
  final level = GlazeElevation.of(context);
  final directionality = Directionality.of(context);
  final previousFocus = FocusManager.instance.primaryFocus;
  late final OverlayEntry entry;
  entry = OverlayEntry(
    builder: (context) => Directionality(
      textDirection: directionality,
      child: GlazeTheme(
        data: theme,
        child: GlazeElevation(
          level: level,
          child: _DrawerLayer(
            defaultOpen: true,
            snapPoints: snapPoints,
            side: side,
            size: size,
            modal: modal,
            closeOnOutsidePress: closeOnOutsidePress,
            dismissible: dismissible,
            showClose: showClose,
            showHandle: showHandle,
            title: title,
            description: description,
            semanticLabel: semanticLabel,
            content: content,
            returnFocus: previousFocus,
            onExited: () {
              if (!done.isCompleted) done.complete();
              entry
                ..remove()
                ..dispose();
            },
          ),
        ),
      ),
    ),
  );
  overlay.insert(entry);
  return done.future;
}

/// A button that closes the drawer it sits in (UI SDK `DrawerClose`), drawn as
/// a [GlazeButton] from data.
class GlazeDrawerClose extends StatelessWidget {
  const GlazeDrawerClose({
    super.key,
    required this.label,
    this.variant = GlazeButtonVariant.tertiary,
    this.leadingIcon,
    this.onPressed,
  });

  final String label;
  final GlazeButtonVariant variant;
  final GlazeIconData? leadingIcon;

  /// Runs before the drawer closes.
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final handle = GlazeDrawer.of(context);
    return GlazeButton(
      label: label,
      variant: variant,
      leadingIcon: leadingIcon,
      onPressed: () {
        onPressed?.call();
        handle.close();
      },
    );
  }
}

/// The drawer's look on a [RawSheet]: surface, header, handle, content.
class _DrawerLayer extends StatelessWidget {
  const _DrawerLayer({
    this.trigger,
    this.open,
    this.defaultOpen = false,
    this.snapPoint,
    this.defaultSnapPoint,
    required this.snapPoints,
    required this.side,
    required this.modal,
    required this.closeOnOutsidePress,
    required this.dismissible,
    required this.showClose,
    required this.content,
    this.contentKey,
    this.onExited,
    this.size,
    this.showHandle,
    this.title,
    this.description,
    this.onBack,
    this.backLabel = 'Back',
    this.semanticLabel,
    this.returnFocus,
    this.initialFocus = SheetInitialFocus.first,
    this.onOpenChange,
    this.onSnapPointChange,
  });

  final Widget Function(BuildContext context, RawSheetTrigger trigger)? trigger;
  final Readable<bool>? open;
  final bool defaultOpen;
  final Readable<SnapPoint>? snapPoint;
  final SnapPoint? defaultSnapPoint;
  final List<SnapPoint> snapPoints;
  final GlazeDrawerSide side;
  final double? size;
  final bool modal;
  final bool closeOnOutsidePress;
  final bool dismissible;
  final bool showClose;
  final bool? showHandle;
  final String? title;
  final String? description;
  final VoidCallback? onBack;
  final String backLabel;
  final String? semanticLabel;
  final WidgetBuilder content;
  final Object? contentKey;
  final FocusNode? returnFocus;
  final SheetInitialFocus initialFocus;
  final VoidCallback? onExited;
  final GlazeChangeCallback<bool, SheetChangeReason>? onOpenChange;
  final GlazeChangeCallback<SnapPoint, SheetChangeReason>? onSnapPointChange;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final edge = _resolve(side, Directionality.of(context));
    return RawSheet(
      edge: edge,
      trigger: trigger,
      open: open,
      defaultOpen: defaultOpen,
      snapPoint: snapPoint,
      defaultSnapPoint: defaultSnapPoint,
      snapPoints: snapPoints,
      dismissible: dismissible,
      onOpenChange: onOpenChange,
      onSnapPointChange: onSnapPointChange,
      size: size ?? (edge.horizontal ? t.size.dialogSm : null),
      scrim: modal ? t.colors.scrim : null,
      closeOnOutsidePress: closeOnOutsidePress,
      returnFocus: returnFocus,
      initialFocus: initialFocus,
      semanticLabel: title ?? semanticLabel,
      onExited: onExited,
      builder: (context, scope) => _sheet(context, scope, edge),
    );
  }

  Widget _sheet(BuildContext context, RawSheetScope scope, SheetEdge edge) {
    final t = GlazeTheme.of(context);
    final vertical = !edge.horizontal;
    final handleShown = vertical && (showHandle ?? true);
    final title = this.title;
    final description = this.description;
    final level = (GlazeElevation.of(context) + 4).clamp(1, 8);
    final safe = MediaQuery.maybeViewPaddingOf(context) ?? EdgeInsets.zero;
    final padding = switch (edge) {
      SheetEdge.bottom => EdgeInsets.fromLTRB(24, 8, 24, 24 + safe.bottom),
      SheetEdge.top => EdgeInsets.fromLTRB(24, 24 + safe.top, 24, 8),
      _ => const EdgeInsets.all(24),
    };
    final r = Radius.circular(t.shape.sheet);
    final radius = switch (edge) {
      SheetEdge.bottom => BorderRadius.only(topLeft: r, topRight: r),
      SheetEdge.top => BorderRadius.only(bottomLeft: r, bottomRight: r),
      SheetEdge.left => BorderRadius.only(topRight: r, bottomRight: r),
      SheetEdge.right => BorderRadius.only(topLeft: r, bottomLeft: r),
    };
    // A content-sized sheet's column hugs its content; one sized by its snap
    // points fills the sheet and gives the body the rest.
    final hug = vertical && snapPoints.any((p) => p is SnapContent);

    final onBack = this.onBack;
    // A glyph button is taller than a title line: it overflows the row's
    // height instead of growing it.
    Widget glyph(Widget button, EdgeInsetsDirectional gap) => Padding(
      padding: gap,
      child: SizedBox(
        width: 28,
        height: t.text.title.height! * t.text.title.fontSize!,
        child: OverflowBox(maxWidth: 36, maxHeight: 36, child: button),
      ),
    );
    final Widget? header = (title != null || showClose || description != null || onBack != null)
        ? Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 4,
            children: [
              if (title != null || showClose || onBack != null)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (onBack != null)
                      glyph(
                        GlazeButton.icon(icon: iconChevronLeft, semanticLabel: backLabel, onPressed: onBack),
                        const EdgeInsetsDirectional.only(end: 8),
                      ),
                    Expanded(
                      child: title == null
                          ? const SizedBox.shrink()
                          : Semantics(
                              header: true,
                              child: Text(title, style: t.text.title.weight(GlazeWeight.semibold)),
                            ),
                    ),
                    if (showClose)
                      glyph(
                        GlazeButton.icon(icon: iconX, semanticLabel: 'Close', onPressed: scope.close),
                        const EdgeInsetsDirectional.only(start: 8),
                      ),
                  ],
                ),
              if (description != null)
                Text(description, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
            ],
          )
        : null;

    final handle = handleShown ? _Handle(atTop: edge == SheetEdge.bottom) : null;
    final body = Builder(builder: content);
    // Header and body: what a new [contentKey] cross-fades.
    Widget page = Column(
      mainAxisSize: hug ? MainAxisSize.min : MainAxisSize.max,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 16,
      children: [
        ?header,
        hug ? Flexible(child: body) : Expanded(child: body),
      ],
    );
    if (contentKey != null) {
      page = _CrossFade(key: const ValueKey('glaze-drawer-page'), pageKey: contentKey!, hug: hug, child: page);
    }
    final sheet = _SheetSurface(
      level: level,
      radius: radius,
      edge: edge,
      child: DefaultTextStyle(
        style: t.text.control.copyWith(color: t.colors.foreground),
        child: Padding(
          padding: padding,
          child: Column(
            mainAxisSize: hug ? MainAxisSize.min : MainAxisSize.max,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 16,
            children: [
              if (edge == SheetEdge.bottom && handle != null) handle,
              hug ? Flexible(child: page) : Expanded(child: page),
              if (edge == SheetEdge.top && handle != null) handle,
            ],
          ),
        ),
      ),
    );
    return _DrawerScope(handle: GlazeDrawerHandle._(scope), child: sheet);
  }
}

/// The FF grip: a 36x4 pill centered in a 48x24 press target that overlaps the
/// sheet's padding (it takes 16px of the column).
class _Handle extends StatelessWidget {
  const _Handle({required this.atTop});
  final bool atTop;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return SizedBox(
      height: 16,
      child: OverflowBox(
        alignment: atTop ? Alignment.topCenter : Alignment.bottomCenter,
        minWidth: 0,
        minHeight: 24,
        maxHeight: 24,
        maxWidth: 48,
        child: Semantics(
          button: true,
          label: 'Drag handle',
          excludeSemantics: true,
          child: MouseRegion(
            cursor: SystemMouseCursors.grab,
            child: SizedBox(
              width: 48,
              height: 24,
              child: Center(
                child: SizedBox(
                  width: 36,
                  height: 4,
                  child: DecoratedBox(
                    decoration: BoxDecoration(color: t.colors.borderStrong, borderRadius: BorderRadius.circular(2)),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A raised surface with its own corners (one per corner: only the edge away
/// from the screen's is rounded). The surface color continues past the
/// screen's edge, so a rubber band past the largest snap point shows no gap.
class _SheetSurface extends StatelessWidget {
  const _SheetSurface({required this.level, required this.radius, required this.edge, required this.child});
  final int level;
  final BorderRadius radius;
  final SheetEdge edge;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return GlazeElevation(
      level: level,
      child: CustomPaint(
        painter: _SheetPainter(t.surface(level), t.shadow(4), radius, edge),
        child: ClipRRect(borderRadius: radius, child: child),
      ),
    );
  }
}

class _SheetPainter extends CustomPainter {
  _SheetPainter(this.color, this.shadows, this.radius, this.edge);
  final Color color;
  final List<GlazeBoxShadow> shadows;
  final BorderRadius radius;
  final SheetEdge edge;

  /// More than the iOS band's 24px.
  static const _beyond = 48.0;

  @override
  void paint(Canvas canvas, Size size) {
    final box = radius.toRRect(Offset.zero & size);
    final fill = Paint()..color = color;
    canvas.drawRRect(box, fill);
    paintBoxShadows(canvas, box, shadows);
    final o = edge.toward;
    final past = Rect.fromLTWH(
      o.dx > 0 ? size.width : (o.dx < 0 ? -_beyond : 0),
      o.dy > 0 ? size.height : (o.dy < 0 ? -_beyond : 0),
      o.dx != 0 ? _beyond : size.width,
      o.dy != 0 ? _beyond : size.height,
    );
    canvas.drawRect(past, fill);
  }

  @override
  bool shouldRepaint(_SheetPainter old) =>
      old.color != color || old.shadows != shadows || old.radius != radius || old.edge != edge;
}

/// Cross-fades a drawer's page when its key changes: the old page fades out
/// on the `moderate` exit over the new one, which fades in on the `moderate`
/// spring and alone sizes the stack. Reduced motion swaps at once. Each fade
/// has its own motion, created at the change and disposed when it lands, so
/// nothing ticks at rest.
class _CrossFade extends StatefulWidget {
  const _CrossFade({super.key, required this.pageKey, required this.hug, required this.child});
  final Object pageKey;
  final bool hug;
  final Widget child;

  @override
  State<_CrossFade> createState() => _CrossFadeState();
}

final class _Page {
  _Page(this.key, this.child, this.opacity);
  final Object key;
  Widget child;
  final GlazeMotion<double> opacity;
}

class _CrossFadeState extends State<_CrossFade> with TickerProviderStateMixin {
  late _Page _current = _Page(widget.pageKey, widget.child, GlazeMotion(this, 1.0, lerp: GlazeLerp.number));
  final _leaving = <_Page>[];

  @override
  void didUpdateWidget(_CrossFade old) {
    super.didUpdateWidget(old);
    if (widget.pageKey == _current.key) {
      _current.child = widget.child;
      return;
    }
    final reduced = glazeReducedMotion(context);
    final out = _current;
    if (reduced) {
      out.opacity.dispose();
    } else {
      _leaving.add(out);
      out.opacity.animateTo(
        0,
        const GlazeTransition.exit(GlazeMotionTokens.moderate),
        onEnd: () {
          if (!mounted) return;
          setState(() => _leaving.remove(out));
          out.opacity.dispose();
        },
      );
    }
    // Created at 0 and only told to travel: nothing is written in build.
    _current = _Page(widget.pageKey, widget.child, GlazeMotion(this, reduced ? 1.0 : 0.0, lerp: GlazeLerp.number));
    if (!reduced) _current.opacity.animateTo(1, const GlazeTransition.spring(GlazeMotionTokens.moderate));
  }

  @override
  void dispose() {
    _current.opacity.dispose();
    for (final p in _leaving) {
      p.opacity.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final current = _current;
    return Stack(
      fit: widget.hug ? StackFit.loose : StackFit.expand,
      children: [
        for (final p in _leaving)
          Positioned.fill(
            key: ObjectKey(p),
            child: IgnorePointer(
              child: ExcludeFocus(
                child: ExcludeSemantics(
                  child: ReactiveOpacity(
                    opacity: p.opacity.value,
                    child: KeyedSubtree(key: ValueKey(p.key), child: p.child),
                  ),
                ),
              ),
            ),
          ),
        ReactiveOpacity(
          key: ObjectKey(current),
          opacity: current.opacity.value,
          child: KeyedSubtree(key: ValueKey(current.key), child: current.child),
        ),
      ],
    );
  }
}
