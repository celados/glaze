import 'dart:math' as math;

import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/rendering.dart' show SemanticsRole;
import 'package:flutter/semantics.dart' show CustomSemanticsAction;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/file_input.dart';
import '../behavior/input_message.dart';
import '../foundation/interaction.dart';
import '../foundation/surface.dart';
import '../foundation/paint.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../theme/color.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

const _cardHeight = 44.0;
const _cardHeightCompact = 38.0;
const _peek = 12.0;
const _peekScale = 0.05;
const _gap = 8.0;
const _maxPeek = 2;
const _gutter = 40.0;

// The enqueue recoil: motion's `{ type: 'spring', duration: 0.42, bounce: 0.5 }`.
const _bumpTier = GlazeMotionTier(duration: 0.42, bounce: 0.5, exit: 0.12, settle: Duration(milliseconds: 450));

String _englishItemLabel(int index, int count, String label) => 'Queued message $index of $count: $label';

bool _sameQueue(List<QueuedMessage> a, List<QueuedMessage> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i])) return false;
  }
  return true;
}

/// A Sonner-style stack of the composer's queued messages (FF
/// `registry/blocks/queued-stack.tsx`), floating above a
/// `GlazeInputMessage(showQueue: false)`. Place it in a `Stack` over the
/// composer, bottom-anchored (`Positioned(bottom: composerHeight + 8, ...)`);
/// it is as wide as its slot, with a 40px gutter on each side.
///
/// - **Collapsed**, the cards pile: each later card sits 12px higher and
///   0.05 smaller; at most two peek out behind the first, the rest hide. Once
///   cards overflow the visible three, the gutter beside the first card shows
///   the total count next to the ↳ marker.
/// - **Hover or focus** (a tap on touch, pinned until the chevron is tapped)
///   fans the cards out into a list (gap 8). **Drag** reorders while it is
///   open; Alt+ArrowUp / ArrowDown moves the focused card visually up or down.
/// - **Edit** (the pencil, a double click, Enter) hands the card to [onEdit] to
///   pull it back into the composer, **remove** (the ×, Delete or Backspace)
///   to [onRemove], and **Send now** (the arrow, only with [onSteer]) to
///   [onSteer]. They are the app's: call `InputMessageController.editQueued`,
///   `removeQueued` and `steerQueued` of the composer's controller (the slot
///   builders of `GlazeInputMessage` hand it out). Reordering goes through the
///   same change funnel as the composer's own rows: [onQueueChange] first (the
///   reasons `drag` and `moveKey`), then the [queue] write.
/// - Cards are 44px (38 at the compact size step); an enqueue past the peeks
///   recoils the whole pile so it is felt; reduced motion lands at once.
/// - Motion is the `moderate` spring on composited transforms and opacity;
///   nothing rebuilds per animation frame.
/// - Semantics: a list; each card reads "Queued message i of n: text" with
///   Edit, Remove (and Send now) as actions.
class GlazeQueuedStack extends StatefulWidget {
  const GlazeQueuedStack({
    super.key,
    required this.queue,
    this.onQueueChange,
    required this.onEdit,
    required this.onRemove,
    this.onSteer,
    this.semanticLabel = 'Queued messages',
    this.editLabel = 'Edit',
    this.removeLabel = 'Remove',
    this.steerLabel = 'Send now',
    this.collapseLabel = 'Collapse queued messages',
    this.attachmentCountLabel = englishAttachmentCount,
    this.itemLabel = _englishItemLabel,
    this.itemHint = 'Enter to edit, Delete to remove, Alt+Arrow keys to move',
  });

  /// The composer's queue: the same readable given to `GlazeInputMessage.queue`.
  /// Controlled only: the stack reads it and never writes it; a reorder is
  /// asked through [onQueueChange] and the app writes its own source.
  final Readable<List<QueuedMessage>> queue;

  /// Asked before a reorder is written; the composer's `onQueueChange`.
  final GlazeChangeCallback<List<QueuedMessage>, InputMessageQueueReason>? onQueueChange;

  /// A card's pencil, double click or Enter: pull it back into the composer.
  final void Function(QueuedMessage item) onEdit;

  /// A card's ×, Delete or Backspace.
  final void Function(QueuedMessage item) onRemove;

  /// A card's Send now (steer). Without it the button is not drawn.
  final void Function(QueuedMessage item)? onSteer;

  /// The list's accessible name.
  final String semanticLabel;
  final String editLabel;
  final String removeLabel;
  final String steerLabel;

  /// The touch collapse button's accessible name.
  final String collapseLabel;

  /// What a message with files and no text reads as, given the file count
  /// ("2 attachments"); the row text and every accessible name use it.
  final String Function(int count) attachmentCountLabel;

  /// A card's accessible name: its place (1-based [index] of [count]) and its
  /// [label] ("Queued message 1 of 3: ...").
  final String Function(int index, int count, String label) itemLabel;

  /// A card's accessible hint (its keys).
  final String itemHint;

  /// The height of the collapsed pile of [count] cards (what a transcript
  /// reserves under it); [cardHeight] is 44, or 38 at the compact size step.
  static double collapsedHeight(int count, {double cardHeight = _cardHeight}) =>
      count <= 0 ? 0 : cardHeight + math.min(count - 1, _maxPeek) * _peek;

  @override
  State<GlazeQueuedStack> createState() => _GlazeQueuedStackState();
}

/// A card on the stack: the item, where it is, and whether it is leaving.
final class _Entry {
  const _Entry(this.item, this.index, {this.leaving = false, this.enter = false});
  final QueuedMessage item;
  final int index;
  final bool leaving;
  final bool enter;
}

class _GlazeQueuedStackState extends State<GlazeQueuedStack>
    with TickerProviderStateMixin, ReactiveState<GlazeQueuedStack> {
  late final WidgetInput<Readable<List<QueuedMessage>>> _queueIn = input(widget.queue, name: 'queuedStack.queue');
  late final Signal<List<_Entry>> _entries = signal(_initialEntries(), name: 'queuedStack.entries');
  final Signal<bool> _hover = signal(false, name: 'queuedStack.hover');
  final Signal<bool> _focus = signal(false, name: 'queuedStack.focus');
  final Signal<bool> _tap = signal(false, name: 'queuedStack.tap');
  final Signal<String?> _dragId = signal(null, name: 'queuedStack.dragId');
  late final Computed<bool> _expanded = computed(
    () => _hover.value || _focus.value || _tap.value || _dragId.value != null,
    name: 'queuedStack.expanded',
  );
  late final Computed<int> _liveCount = computed(
    () => _entries.value.where((e) => !e.leaving).length,
    name: 'queuedStack.liveCount',
  );
  late final GlazeMotion<double> _bump = motionDouble(0, name: 'queuedStack.bump');
  late final GlazeMotion<double> _countP = motionDouble(
    _liveCount.peek() > _maxPeek + 1 ? 1 : 0,
    name: 'queuedStack.count',
  );
  late final ChangeFunnel<List<QueuedMessage>, InputMessageQueueReason> _funnel = ChangeFunnel.controlled(
    widget.queue,
    equals: _sameQueue,
  );
  final _keys = <String, GlobalKey<_QueuedCardState>>{};
  bool _settled = false;
  bool _reduced = false;
  int _lastCount = 0;
  double _dragY = 0;
  double _pitch = _cardHeight + _gap;

  List<_Entry> _initialEntries() {
    final list = widget.queue.peek();
    return [for (var i = 0; i < list.length; i++) _Entry(list[i], i)];
  }

  static bool get _touch =>
      defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.android;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _settled = true);
    watch(() => _queueIn.readable.value.value, (list, _, _) => _reconcile(list));
    // The pile recoils on every enqueue past its first fill while it is closed.
    watch(() => _liveCount.value, (count, previous, _) {
      if (previous != null && count > previous && previous > 0 && !_expanded.peek()) {
        _bump.jumpTo(-7);
        _bump.animateTo(0, const GlazeTransition.spring(_bumpTier), reduced: _reduced);
      }
      // The count beside the marker, once cards overflow the visible peeks.
      _countP.animateTo(
        count > _maxPeek + 1 ? 1 : 0,
        const GlazeTransition.spring(GlazeMotionTokens.fast),
        reduced: _reduced,
      );
    });
    // Emptied: a pinned (touch) stack starts closed next time.
    watch(() => _liveCount.value == 0, (empty, _, _) {
      if (empty) _tap.value = false;
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void didUpdateWidget(GlazeQueuedStack old) {
    super.didUpdateWidget(old);
    _queueIn.sync(widget.queue);
  }

  @override
  void dispose() {
    _bump.dispose();
    _countP.dispose();
    super.dispose();
  }

  // The queue changed (or a card finished leaving): live cards follow the
  // list, a card that left stays at its last slot until its exit ends.
  void _reconcile(List<QueuedMessage> list) {
    final current = _entries.peek();
    final live = <_Entry>[];
    final known = {for (final e in current) e.item.id: e};
    for (var i = 0; i < list.length; i++) {
      final was = known[list[i].id];
      live.add(_Entry(list[i], i, enter: was == null && _settled));
    }
    final ids = {for (final q in list) q.id};
    final leaving = <_Entry>[
      for (final e in current)
        if (!ids.contains(e.item.id)) e.leaving ? e : _Entry(e.item, e.index, leaving: true),
    ];
    _entries.value = [...live, ...leaving];
  }

  void _gone(String id) {
    _keys.remove(id);
    final next = [
      for (final e in _entries.peek())
        if (!(e.leaving && e.item.id == id)) e,
    ];
    if (next.length != _entries.peek().length) _entries.value = next;
  }

  GlobalKey<_QueuedCardState> _keyOf(String id) => _keys.putIfAbsent(id, () => GlobalKey<_QueuedCardState>());

  // --- reorder ------------------------------------------------------------

  ChangeOutcome _requestOrder(List<String> ids, InputMessageQueueReason reason, ChangeSource source) {
    final queue = widget.queue.peek();
    final byId = {for (final q in queue) q.id: q};
    final next = [for (final id in ids) ?byId[id]];
    if (next.length != byId.length) return ChangeOutcome.canceled;
    _funnel
      ..controlled = widget.queue
      ..onChange = widget.onQueueChange;
    return _funnel.request(List.unmodifiable(next), reason: reason, source: source);
  }

  // Alt+ArrowUp moves the card visually up: later in the queue.
  void _move(String id, int visual) {
    final ids = [for (final q in widget.queue.peek()) q.id];
    final from = ids.indexOf(id);
    final to = from + visual;
    if (from < 0 || to < 0 || to >= ids.length) return;
    ids
      ..removeAt(from)
      ..insert(to, id);
    _requestOrder(ids, InputMessageQueueReason.moveKey, ChangeSource.keyboard);
  }

  void _dragStart(String id) {
    final index = widget.queue.peek().indexWhere((q) => q.id == id);
    if (index < 0) return;
    _dragY = -index * _pitch;
    _dragId.value = id;
  }

  void _dragUpdate(double dy) {
    final id = _dragId.peek();
    if (id == null) return;
    final queue = widget.queue.peek();
    final min = -(queue.length - 1) * _pitch;
    _dragY = (_dragY + dy).clamp(min, 0.0);
    _keys[id]?.currentState?.dragTo(_dragY);
    final slot = (-_dragY / _pitch).round().clamp(0, queue.length - 1);
    final current = queue.indexWhere((q) => q.id == id);
    if (current < 0 || slot == current) return;
    final ids = [for (final q in queue) q.id]
      ..removeAt(current)
      ..insert(slot, id);
    _requestOrder(ids, InputMessageQueueReason.drag, ChangeSource.mouse);
  }

  void _dragEnd() => _dragId.value = null;

  // --- build ----------------------------------------------------------------

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final compact = t.sizeName == GlazeSizeName.compact;
    final cardH = compact ? _cardHeightCompact : _cardHeight;
    _pitch = cardH + _gap;
    final touch = _touch;
    return Reactive(
      builder: (context) {
        final entries = _entries.value;
        if (entries.isEmpty) return const SizedBox.shrink();
        final expanded = _expanded.value;
        final dragId = _dragId.value;
        final live = entries.where((e) => !e.leaving).length;
        final height = expanded
            ? live * cardH + math.max(live - 1, 0) * _gap
            : GlazeQueuedStack.collapsedHeight(live, cardHeight: cardH);
        // Front cards are painted last; the dragged one over all.
        final ordered = [...entries]..sort((a, b) => b.index.compareTo(a.index));
        final dragged = dragId == null ? null : ordered.where((e) => e.item.id == dragId && !e.leaving).firstOrNull;
        if (dragged != null) {
          ordered
            ..remove(dragged)
            ..add(dragged);
        }
        final cards = [
          for (final e in ordered)
            _QueuedCard(
              key: _keyOf(e.item.id),
              item: e.item,
              index: e.index,
              count: live,
              leaving: e.leaving,
              enter: e.enter,
              expanded: expanded,
              dragging: dragId == e.item.id,
              cardHeight: cardH,
              compact: compact,
              touch: touch,
              onEdit: widget.onEdit,
              onRemove: widget.onRemove,
              onSteer: widget.onSteer,
              editLabel: widget.editLabel,
              removeLabel: widget.removeLabel,
              steerLabel: widget.steerLabel,
              attachmentCountLabel: widget.attachmentCountLabel,
              itemLabel: widget.itemLabel,
              itemHint: widget.itemHint,
              onMove: (v) => _move(e.item.id, v),
              onDragStart: () => _dragStart(e.item.id),
              onDragUpdate: _dragUpdate,
              onDragEnd: _dragEnd,
              onTapExpand: () => _tap.value = true,
              onGone: () => _gone(e.item.id),
            ),
        ];
        Widget stack = SizedBox(
          height: height,
          child: Stack(clipBehavior: Clip.none, children: [_gutterOf(t, cardH, touch, expanded), ...cards]),
        );
        stack = ReactiveTransform.translate(offset: _bumpOffset, child: stack);
        stack = Focus(
          canRequestFocus: false,
          skipTraversal: true,
          onFocusChange: (f) => _focus.value = f,
          child: stack,
        );
        stack = MouseRegion(
          onEnter: (e) {
            if (e.kind != PointerDeviceKind.touch) _hover.value = true;
          },
          onExit: (_) => _hover.value = false,
          child: stack,
        );
        return Semantics(
          role: SemanticsRole.list,
          container: true,
          label: widget.semanticLabel,
          value: '$live',
          child: stack,
        );
      },
    );
  }

  late final Computed<Offset> _bumpOffset = computed(
    () => Offset(0, _bump.value.value),
    name: 'queuedStack.bumpOffset',
  );

  // The gutter at the first card's left: the ↳ marker and, once cards
  // overflow the visible peeks, the total beside it; on touch, a pinned-open
  // stack shows the collapse button there instead.
  Widget _gutterOf(GlazeThemeData t, double cardH, bool touch, bool expanded) {
    final muted = t.colors.mutedForeground;
    final Widget child;
    if (touch && expanded) {
      child = GlazePressable(
        onPressed: () => _tap.value = false,
        semanticLabel: widget.collapseLabel,
        excludeChildSemantics: true,
        builder: (context, state) => Reactive(
          builder: (context) => Center(
            child: GlazeIcon(
              iconChevronDown,
              size: 18,
              strokeWidth: 2,
              color: state.hovered.value ? t.colors.foreground : muted,
            ),
          ),
        ),
      );
    } else {
      final count = _liveCount.value;
      if (count > 0) _lastCount = count;
      child = ExcludeSemantics(
        child: IgnorePointer(
          child: Padding(
            padding: const EdgeInsets.only(right: 4),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 4,
              children: [
                ReactiveOpacity(
                  opacity: _countP.value,
                  child: ReactiveTransform(
                    transform: _countScale,
                    alignment: Alignment.center,
                    child: Text(
                      '$_lastCount',
                      style: t.text.footnote.copyWith(
                        color: muted,
                        fontSize: 10,
                        height: 1,
                        fontWeight: FontWeight.w600,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ),
                ),
                GlazeIcon(iconCornerDownRight, size: 16, strokeWidth: 2, color: muted),
              ],
            ),
          ),
        ),
      );
    }
    return Positioned(
      left: 0,
      bottom: 0,
      width: _gutter,
      height: cardH,
      child: Align(alignment: AlignmentDirectional.centerEnd, child: child),
    );
  }

  late final Computed<Matrix4> _countScale = computed(() {
    final s = 0.6 + 0.4 * _countP.value.value;
    return Matrix4.diagonal3Values(s, s, 1);
  }, name: 'queuedStack.countScale');
}

// --- a card -------------------------------------------------------------------

/// Where a card is going: its y (up is negative), scale and opacity.
final class _Spec {
  const _Spec({
    required this.y,
    required this.scale,
    required this.opacity,
    required this.dragging,
    required this.leaving,
  });
  final double y;
  final double scale;
  final double opacity;
  final bool dragging;
  final bool leaving;

  @override
  bool operator ==(Object other) =>
      other is _Spec &&
      other.y == y &&
      other.scale == scale &&
      other.opacity == opacity &&
      other.dragging == dragging &&
      other.leaving == leaving;

  @override
  int get hashCode => Object.hash(y, scale, opacity, dragging, leaving);
}

class _QueuedCard extends StatefulWidget {
  const _QueuedCard({
    super.key,
    required this.item,
    required this.index,
    required this.count,
    required this.leaving,
    required this.enter,
    required this.expanded,
    required this.dragging,
    required this.cardHeight,
    required this.compact,
    required this.touch,
    required this.onEdit,
    required this.onRemove,
    required this.onSteer,
    required this.editLabel,
    required this.removeLabel,
    required this.steerLabel,
    required this.attachmentCountLabel,
    required this.itemLabel,
    required this.itemHint,
    required this.onMove,
    required this.onDragStart,
    required this.onDragUpdate,
    required this.onDragEnd,
    required this.onTapExpand,
    required this.onGone,
  });

  final QueuedMessage item;
  final int index;
  final int count;
  final bool leaving;
  final bool enter;
  final bool expanded;
  final bool dragging;
  final double cardHeight;
  final bool compact;
  final bool touch;
  final void Function(QueuedMessage) onEdit;
  final void Function(QueuedMessage) onRemove;
  final void Function(QueuedMessage)? onSteer;
  final String editLabel;
  final String removeLabel;
  final String steerLabel;
  final String Function(int count) attachmentCountLabel;
  final String Function(int index, int count, String label) itemLabel;
  final String itemHint;
  final ValueChanged<int> onMove;
  final VoidCallback onDragStart;
  final ValueChanged<double> onDragUpdate;
  final VoidCallback onDragEnd;
  final VoidCallback onTapExpand;
  final VoidCallback onGone;

  _Spec get spec {
    final peek = math.min(index, _maxPeek);
    if (leaving) return _Spec(y: -peek * _peek, scale: 0.9, opacity: 0, dragging: false, leaving: true);
    if (expanded) {
      return _Spec(
        y: -index * (cardHeight + _gap),
        scale: dragging ? 1.03 : 1,
        opacity: 1,
        dragging: dragging,
        leaving: false,
      );
    }
    return _Spec(
      y: -peek * _peek,
      scale: 1 - peek * _peekScale,
      opacity: index <= _maxPeek ? 1 : 0,
      dragging: false,
      leaving: false,
    );
  }

  @override
  State<_QueuedCard> createState() => _QueuedCardState();
}

class _QueuedCardState extends State<_QueuedCard> with TickerProviderStateMixin, ReactiveState<_QueuedCard> {
  late final WidgetInput<_Spec> _spec = input(widget.spec, name: 'queuedCard.spec');
  // A card that appears after the first frame enters from 14px below, 0.96
  // scale and transparent, as FF's `initial`.
  late final GlazeMotion<double> _y = motionDouble(widget.enter ? 14 : widget.spec.y, name: 'queuedCard.y');
  late final GlazeMotion<double> _scale = motionDouble(
    widget.enter ? 0.96 : widget.spec.scale,
    name: 'queuedCard.scale',
  );
  late final GlazeMotion<double> _opacity = motionDouble(
    widget.enter ? 0 : widget.spec.opacity,
    name: 'queuedCard.opacity',
  );
  late final Computed<Matrix4> _matrix = computed(() {
    final s = _scale.value.value;
    return Matrix4.translationValues(0, _y.value.value, 0)..scaleByDouble(s, s, 1, 1);
  }, name: 'queuedCard.matrix');
  final Signal<bool> _hover = signal(false, name: 'queuedCard.hover');
  final Signal<bool> _focused = signal(false, name: 'queuedCard.focused');
  final _node = FocusNode(debugLabel: 'GlazeQueuedStack.card');
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    watch(() => _spec.readable.value, (s, _, _) {
      const spring = GlazeTransition.spring(GlazeMotionTokens.moderate);
      if (s.leaving) {
        // FF's exit: opacity 0, scale 0.9, over the tier's exit.
        const exit = GlazeTransition.exit(GlazeMotionTokens.moderate);
        _opacity.animateTo(0, exit, reduced: _reduced);
        _scale.animateTo(0.9, exit, reduced: _reduced, onEnd: widget.onGone);
        return;
      }
      if (!s.dragging) _y.animateTo(s.y, spring, reduced: _reduced);
      _scale.animateTo(s.scale, spring, reduced: _reduced);
      _opacity.animateTo(s.opacity, spring, reduced: _reduced);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void didUpdateWidget(_QueuedCard old) {
    super.didUpdateWidget(old);
    _spec.sync(widget.spec);
  }

  @override
  void dispose() {
    _y.dispose();
    _scale.dispose();
    _opacity.dispose();
    _node.dispose();
    super.dispose();
  }

  /// The dragged card follows the pointer: no travel.
  void dragTo(double y) => _y.jumpTo(y);

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final alt = HardwareKeyboard.instance.isAltPressed;
    if (alt && (key == LogicalKeyboardKey.arrowUp || key == LogicalKeyboardKey.arrowDown)) {
      widget.onMove(key == LogicalKeyboardKey.arrowUp ? 1 : -1);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.enter || key == LogicalKeyboardKey.numpadEnter) {
      widget.onEdit(widget.item);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.delete || key == LogicalKeyboardKey.backspace) {
      widget.onRemove(widget.item);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final w = widget;
    final item = w.item;
    final compact = w.compact;
    final hasFiles = item.files.isNotEmpty;
    final thumb = compact ? 24.0 : 28.0;
    final radius = math.max(0.0, t.shape.bg - (compact ? 7 : 8));
    final label = item.labelWith(w.attachmentCountLabel);

    Widget row = Reactive(
      builder: (context) {
        final showActions = w.touch || _hover.value || _focused.value;
        return Row(
          spacing: compact ? 6 : 8,
          children: [
            if (hasFiles)
              Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 4,
                children: [
                  for (final f in item.files.take(3)) _Thumb(file: f, size: thumb, radius: radius),
                  if (item.files.length > 3)
                    Container(
                      width: thumb,
                      height: thumb,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: GlazeColor.fade(t.colors.background, 0.4),
                        borderRadius: BorderRadius.circular(radius),
                      ),
                      child: Text(
                        '+${item.files.length - 3}',
                        style: t.text.footnote.copyWith(
                          color: t.colors.foreground,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ),
                ],
              ),
            Expanded(
              // Only the text takes a double click: a double-tap recognizer
              // over the buttons would hold their taps back.
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onDoubleTap: () => w.onEdit(item),
                child: Text(
                  label,
                  maxLines: 1,
                  softWrap: false,
                  overflow: TextOverflow.ellipsis,
                  style: t.text.subtitle.copyWith(color: t.colors.mutedForeground),
                ),
              ),
            ),
            if (showActions)
              Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 4,
                children: [
                  if (w.onSteer != null)
                    _CardButton(
                      icon: iconArrowUp,
                      label: '${w.steerLabel}: $label',
                      compact: compact,
                      onPressed: () => w.onSteer!(item),
                    ),
                  _CardButton(
                    icon: iconPencil,
                    label: '${w.editLabel}: $label',
                    compact: compact,
                    onPressed: () => w.onEdit(item),
                  ),
                  _CardButton(
                    icon: iconX,
                    label: '${w.removeLabel}: $label',
                    compact: compact,
                    strokeWidth: 2.5,
                    onPressed: () => w.onRemove(item),
                  ),
                ],
              ),
          ],
        );
      },
    );
    row = Padding(
      padding: EdgeInsets.only(left: compact ? (hasFiles ? 6 : 12) : (hasFiles ? 8 : 14), right: compact ? 4 : 6),
      child: row,
    );
    final bg = Color.lerp(t.colors.accent, t.colors.background, 0.68)!;
    Widget card = Reactive(
      builder: (context) => CustomPaint(
        painter: _CardBg(
          color: bg,
          shadows: t.shadow(3),
          radius: t.shape.bg,
          ring: _focused.value && GlazeModality.keyboard.value ? t.brand.focusRing : null,
        ),
        child: SizedBox(height: w.cardHeight, child: row),
      ),
    );
    card = GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        if (w.touch && !w.expanded) {
          w.onTapExpand();
        } else {
          _node.requestFocus();
        }
      },
      onVerticalDragStart: w.expanded ? (_) => w.onDragStart() : null,
      onVerticalDragUpdate: w.expanded ? (d) => w.onDragUpdate(d.delta.dy) : null,
      onVerticalDragEnd: w.expanded ? (_) => w.onDragEnd() : null,
      onVerticalDragCancel: w.expanded ? w.onDragEnd : null,
      child: card,
    );
    card = MouseRegion(
      cursor: w.expanded ? (w.dragging ? SystemMouseCursors.grabbing : SystemMouseCursors.grab) : MouseCursor.defer,
      onEnter: (_) => _hover.value = true,
      onExit: (_) => _hover.value = false,
      child: card,
    );
    card = Focus(focusNode: _node, onKeyEvent: _onKey, onFocusChange: (f) => _focused.value = f, child: card);
    card = Semantics(
      role: SemanticsRole.listItem,
      container: true,
      label: w.itemLabel(w.index + 1, w.count, label),
      hint: w.itemHint,
      customSemanticsActions: {
        CustomSemanticsAction(label: w.editLabel): () => w.onEdit(item),
        CustomSemanticsAction(label: w.removeLabel): () => w.onRemove(item),
        if (w.onSteer != null) CustomSemanticsAction(label: w.steerLabel): () => w.onSteer!(item),
      },
      child: card,
    );
    card = IgnorePointer(ignoring: w.leaving, child: card);
    // The transform wraps the opacity: a RenderOpacity checks its untransformed
    // bounds before it hit tests, so a card moved off its slot would not be
    // found if the opacity were outside.
    card = ReactiveOpacity(opacity: _opacity.value, child: card);
    card = ReactiveTransform(transform: _matrix, alignment: Alignment.bottomCenter, child: card);
    return Positioned(left: _gutter, right: _gutter, bottom: 0, height: w.cardHeight, child: card);
  }
}

class _CardBg extends CustomPainter {
  _CardBg({required this.color, required this.shadows, required this.radius, this.ring});
  final Color color;
  final List<GlazeBoxShadow> shadows;
  final double radius;
  final Color? ring;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    paintBoxShadows(canvas, box, shadows);
    canvas.drawRRect(box, Paint()..color = color);
    if (ring != null) paintOuterRing(canvas, box, ring!);
  }

  @override
  bool shouldRepaint(_CardBg old) =>
      old.color != color || old.radius != radius || old.ring != ring || !identical(old.shadows, shadows);
}

/// An attachment's preview: its image, or a glyph tile.
class _Thumb extends StatelessWidget {
  const _Thumb({required this.file, required this.size, required this.radius});
  final GlazeFile file;
  final double size;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final type = (file.mimeType ?? '').toLowerCase();
    final image =
        type.startsWith('image/') || const {'.png', '.jpg', '.jpeg', '.gif', '.webp'}.contains(file.extension);
    final glyph = ColoredBox(
      color: t.colors.muted,
      child: Center(
        child: GlazeIcon(image ? iconFileImage : iconFileText, size: size * 0.55, color: t.colors.mutedForeground),
      ),
    );
    final bytes = file.bytes;
    return Semantics(
      image: true,
      label: file.name,
      child: SizedBox.square(
        dimension: size,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(radius),
          child: image && bytes != null
              ? Image.memory(
                  bytes,
                  fit: BoxFit.cover,
                  width: size,
                  height: size,
                  gaplessPlayback: true,
                  errorBuilder: (context, _, _) => glyph,
                )
              : glyph,
        ),
      ),
    );
  }
}

/// A card's icon button: 32px (28 compact), a hover fill.
class _CardButton extends StatelessWidget {
  const _CardButton({
    required this.icon,
    required this.label,
    required this.compact,
    required this.onPressed,
    this.strokeWidth = 2,
  });
  final GlazeIconData icon;
  final String label;
  final bool compact;
  final VoidCallback onPressed;
  final double strokeWidth;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final side = compact ? 28.0 : 32.0;
    return GlazePressable(
      onPressed: onPressed,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, state) => Reactive(
        builder: (context) {
          final hot = state.hovered.value;
          return Container(
            width: side,
            height: side,
            decoration: BoxDecoration(
              color: hot ? t.colors.hover : const Color(0x00000000),
              borderRadius: BorderRadius.circular(t.shape.button),
              border: state.focusVisible.value ? Border.all(color: t.brand.focusRing) : null,
            ),
            child: Center(
              child: GlazeIcon(
                icon,
                size: 14,
                strokeWidth: strokeWidth,
                color: hot ? t.colors.foreground : t.colors.mutedForeground,
              ),
            ),
          );
        },
      ),
    );
  }
}
