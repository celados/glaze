// The composer's mentions, the look and the field part (web InputMessage
// `triggers`): the text controller that draws each token as an inline chip,
// the chip, and the menu of candidates anchored at the trigger. The state is
// the behavior layer's (`InputMessageController.mentions`, `tokens`).
import 'package:flutter/gestures.dart'
    show
        GestureMultiDragStartCallback,
        ImmediateMultiDragGestureRecognizer,
        MultiDragGestureRecognizer,
        PointerDeviceKind;
import 'package:flutter/rendering.dart' show SemanticsRole;
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/mentions.dart';
import '../behavior/token_value.dart';
import '../behavior/trigger_menu.dart';
import '../behavior/input_message.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/placement.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../raw/popup.dart';
import '../theme/color.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'spinner.dart';

/// A candidate of a [GlazeTrigger], with its glyph: an [icon] or a [leading]
/// widget (an app's initials tile) at the row's start, the muted
/// [description] under the label.
final class GlazeTriggerItem extends TriggerCandidate {
  const GlazeTriggerItem({required super.value, required super.label, super.description, this.icon, this.leading})
    : assert(icon == null || leading == null, 'Give an icon or a leading slot, not both.');

  final GlazeIconData? icon;

  @override
  Object? get glyph => icon ?? leading;

  /// Replaces [icon] with any widget; sized by its content, centered in a
  /// square the icon's size, and it takes the row's tone.
  final Widget? leading;
}

/// The composer's text controller: its text is the draft value's offset
/// projection (one U+FFFC per token, `TokenValue.offsetText`), and each
/// token is drawn as an inline chip over its character, so the caret,
/// selection, Backspace and Delete treat it as one character and the
/// platform's text input sees a plain string. The value is the model; this
/// only shows it (see `TokenFieldEditor`).
class TokenTextController extends TextEditingController {
  TokenTextController.fromValue(super.value) : super.fromValue();

  /// The draft's value (the behavior layer's `draft`).
  TokenValue Function() draft = () => TokenValue.empty;

  /// A chip's remove button was pressed (the token's id), or null: no
  /// buttons (a disabled composer).
  void Function(String id)? onRemove;

  /// The remove button's accessible name.
  String Function(String label) removeLabel = _removeLabel;

  /// What a chip says besides its label (UI SDK `getTokenDescription`).
  String Function(Token token) describe = englishTokenDescription;

  /// The chips draw again, for a draft whose text is the same (a token
  /// settled, or its label changed).
  void refresh() => notifyListeners();

  /// Whether the field has focus: a selected chip shows its ring only then.
  bool get focused => _focused;
  bool _focused = false;
  set focused(bool value) {
    if (value == _focused) return;
    _focused = value;
    notifyListeners();
  }

  /// Chips can be dragged (an editable composer); [dragOwner] tells a
  /// drop target whose chip it is, [touchDrag] starts a drag with a long
  /// press instead of at once with a mouse, and [onDragEnd] reports a drag
  /// that no target took.
  bool dragEnabled = false;
  Object? dragOwner;
  bool touchDrag = false;
  void Function(Token token, DraggableDetails details)? onDragEnd;

  static String _removeLabel(String label) => 'Remove $label';

  @override
  TextSpan buildTextSpan({required BuildContext context, TextStyle? style, required bool withComposing}) {
    final value = draft();
    // Out of step for a moment (the draft written, the field not yet): plain.
    if (value.tokens.isEmpty || value.offsetText != text) {
      return super.buildTextSpan(context: context, style: style, withComposing: withComposing);
    }
    final composing = withComposing && this.value.composing.isValid ? this.value.composing : TextRange.empty;
    final underline = (style ?? const TextStyle()).merge(const TextStyle(decoration: TextDecoration.underline));
    final children = <InlineSpan>[];
    final picked = this.value.selection;
    final ringed = _focused && picked.isValid && !picked.isCollapsed;
    var at = 0;
    for (final segment in value.segments) {
      switch (segment) {
        case Token():
          final remove = onRemove;
          final drag = dragEnabled ? ChipDrag(owner: dragOwner, token: segment) : null;
          children.add(
            WidgetSpan(
              alignment: PlaceholderAlignment.baseline,
              baseline: TextBaseline.alphabetic,
              child: _MentionChip(
                token: segment,
                removeLabel: removeLabel(segment.label),
                description: describe(segment),
                selected: ringed && at >= picked.start && at < picked.end,
                onRemove: remove == null ? null : () => remove(segment.id!),
                drag: drag,
                touchDrag: touchDrag,
                onDragEnd: onDragEnd,
              ),
            ),
          );
          at += 1;
        case String():
          // The input method's marked text is underlined, as the field's
          // default does.
          final from = at;
          final to = at + segment.length;
          if (composing.isCollapsed || composing.end <= from || composing.start >= to) {
            children.add(TextSpan(text: segment));
          } else {
            final a = (composing.start - from).clamp(0, segment.length);
            final b = (composing.end - from).clamp(0, segment.length);
            if (a > 0) children.add(TextSpan(text: segment.substring(0, a)));
            children.add(TextSpan(text: segment.substring(a, b), style: underline));
            if (b < segment.length) children.add(TextSpan(text: segment.substring(b)));
          }
          at = to;
      }
    }
    return TextSpan(style: style, children: children);
  }
}

/// What a chip drag carries: the composer it belongs to ([owner]) and the
/// token. A drop target takes only its own composer's.
final class ChipDrag {
  const ChipDrag({required this.owner, required this.token});
  final Object? owner;
  final Token token;
}

/// A token in the text, the token input's chip at the field's line: a
/// leading type icon (a spinner while the token is pending), the trigger and
/// the label, a trailing remove button. Neutral (a brand mark never fills
/// it); a line box shorter than the line, so a line with chips is as tall as
/// one without. Selected (the selection covers it, or Backspace selected it
/// first) it wears the focus ring, as the token input's chips do. Draggable:
/// a mouse drags at once, a touch after a long press.
class _MentionChip extends StatelessWidget {
  const _MentionChip({
    required this.token,
    required this.removeLabel,
    required this.description,
    required this.selected,
    required this.onRemove,
    required this.drag,
    required this.touchDrag,
    required this.onDragEnd,
  });
  final Token token;
  final String removeLabel;
  final String description;
  final bool selected;
  final VoidCallback? onRemove;
  final ChipDrag? drag;
  final bool touchDrag;
  final void Function(Token token, DraggableDetails details)? onDragEnd;

  @override
  Widget build(BuildContext context) {
    Widget chip = Semantics(
      label: token.label,
      hint: description,
      selected: selected,
      container: true,
      child: ChipBody(token: token, selected: selected, removeLabel: removeLabel, onRemove: onRemove),
    );
    final data = drag;
    if (data == null) return chip;
    final preview = ChipBody(token: token, selected: false, removeLabel: removeLabel, onRemove: null);
    // Beside the pointer, so the caret at the drop point stays in view.
    final feedback = Transform.translate(
      offset: const Offset(10, 14),
      child: Opacity(opacity: 0.9, child: preview),
    );
    final ghost = Opacity(opacity: 0.4, child: chip);
    void ended(DraggableDetails details) => onDragEnd?.call(token, details);
    chip = touchDrag
        ? LongPressDraggable<ChipDrag>(
            data: data,
            feedback: feedback,
            childWhenDragging: ghost,
            dragAnchorStrategy: pointerDragAnchorStrategy,
            onDragEnd: ended,
            child: chip,
          )
        : _MouseDraggable(
            data: data,
            feedback: feedback,
            childWhenDragging: ghost,
            dragAnchorStrategy: pointerDragAnchorStrategy,
            onDragEnd: ended,
            child: chip,
          );
    return chip;
  }
}

// A draggable only a mouse starts (a touch scrolls and selects; it drags with
// a long press, `LongPressDraggable`).
class _MouseDraggable extends Draggable<ChipDrag> {
  const _MouseDraggable({
    required super.data,
    required super.feedback,
    required super.childWhenDragging,
    required super.dragAnchorStrategy,
    required super.onDragEnd,
    required super.child,
  });

  @override
  MultiDragGestureRecognizer createRecognizer(GestureMultiDragStartCallback onStart) =>
      ImmediateMultiDragGestureRecognizer(supportedDevices: const {PointerDeviceKind.mouse})..onStart = onStart;
}

/// The chip's pill, with or without its remove button: what is drawn in the
/// text and what follows the pointer as a drag preview.
class ChipBody extends StatelessWidget {
  const ChipBody({
    super.key,
    required this.token,
    required this.selected,
    required this.removeLabel,
    required this.onRemove,
  });
  final Token token;
  final bool selected;
  final String removeLabel;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = t.colors;
    final height = t.size.composerLeading - 2;
    final glyph = token.glyph;
    final tone = c.mutedForeground;
    // A pending token shows a spinner where its icon is.
    final leading = token.status == TokenStatus.pending
        ? GlazeSpinner(size: 12, color: tone, label: null)
        : switch (glyph) {
            GlazeIconData() => GlazeIcon(glyph, size: 12, color: tone),
            final Widget w => IconTheme.merge(
              data: IconThemeData(color: tone, size: 12),
              child: DefaultTextStyle.merge(
                style: TextStyle(color: tone),
                child: SizedBox.square(
                  dimension: 12,
                  child: OverflowBox(
                    minWidth: 0,
                    maxWidth: double.infinity,
                    minHeight: 0,
                    maxHeight: double.infinity,
                    child: w,
                  ),
                ),
              ),
            ),
            _ => null,
          };
    // Selected, the fill is opaque over the card (the card is the surface at
    // the elevation the field sits at), so the text selection's tint behind
    // the chip does not show through.
    final fill = selected ? Color.alphaBlend(c.active, t.surface(GlazeElevation.of(context))) : c.active;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: fill,
        borderRadius: BorderRadius.circular(t.shape.small),
        border: selected ? Border.all(color: t.brand.focusRing, strokeAlign: BorderSide.strokeAlignInside) : null,
      ),
      child: SizedBox(
        height: height,
        child: Padding(
          padding: EdgeInsetsDirectional.only(start: 5, end: onRemove == null ? 5 : 2),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 4,
            children: [
              if (leading != null) ExcludeSemantics(child: leading),
              ExcludeSemantics(
                child: Text(
                  token.plain,
                  style: t.text.caption.copyWith(color: c.foreground, height: 1),
                  maxLines: 1,
                  softWrap: false,
                ),
              ),
              if (onRemove != null) _RemoveToken(label: removeLabel, size: height - 4, onPressed: onRemove!),
            ],
          ),
        ),
      ),
    );
  }
}

// The × of a chip: pointer only (no tab stop, no focus), named for a screen
// reader; keyboard users delete the token with Backspace.
class _RemoveToken extends StatelessWidget {
  const _RemoveToken({required this.label, required this.size, required this.onPressed});
  final String label;
  final double size;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = t.colors;
    return GlazePressable(
      onActivate: (_) => onPressed(),
      canRequestFocus: false,
      skipTraversal: true,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, state) => Reactive(
        builder: (context) {
          final hover = state.hovered.value;
          return DecoratedBox(
            decoration: BoxDecoration(
              color: hover ? GlazeColor.fade(c.foreground, 0.1) : const Color(0x00000000),
              borderRadius: BorderRadius.circular(t.shape.small),
            ),
            child: SizedBox.square(
              dimension: size,
              child: Center(
                child: GlazeIcon(iconX, size: 10, color: hover ? c.foreground : c.mutedForeground, strokeWidth: 1.5),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// The candidates' menu, anchored at the trigger in the field. Focus stays
/// in the field: the field's keys move the highlight and choose; a press on
/// a row chooses it.
class MentionMenu extends StatefulWidget {
  const MentionMenu({
    super.key,
    required this.controller,
    required this.anchor,
    required this.onChoose,
    required this.label,
    required this.loadingLabel,
    required this.emptyLabel,
  });

  final InputMessageController controller;

  /// The trigger's caret rect in this widget's own coordinates, or null.
  final Readable<Rect?> anchor;
  final void Function(int index) onChoose;
  final String label;
  final String loadingLabel;

  /// The row when nothing matches; null: the menu closes instead.
  final String? emptyLabel;

  @override
  State<MentionMenu> createState() => _MentionMenuState();
}

class _MentionMenuState extends State<MentionMenu> with ReactiveState<MentionMenu> {
  final Signal<bool> _open = signal(false, name: 'mentionMenu.open');
  final _fluid = GlobalKey<GlazeFluidHoverState>();
  final _rows = <int, GlobalKey>{};
  final _stops = <void Function()>[];
  int _revealed = 0;

  @override
  void initState() {
    super.initState();
    final menu = widget.controller.mentions;
    _stops
      ..add(watch(() => menu.open.value, (open, _, _) => _open.value = open))
      // Only a keyboard move and a new list scroll the row into view; a
      // pointer over a row highlights it and leaves the scroll alone.
      ..add(
        watch(() => menu.reveal.value, (_, _, _) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            final i = menu.highlighted.peek();
            final row = i == null ? null : _rows[i]?.currentContext;
            if (!mounted || row == null || i == null) return;
            // Only what is out of view scrolls, toward the row's side.
            final down = i >= _revealed;
            _revealed = i;
            Scrollable.ensureVisible(
              row,
              duration: Duration.zero,
              alignmentPolicy: down
                  ? ScrollPositionAlignmentPolicy.keepVisibleAtEnd
                  : ScrollPositionAlignmentPolicy.keepVisibleAtStart,
            );
          });
        }),
      );
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Reactive(
      builder: (context) {
        final rect = widget.anchor.value ?? Rect.zero;
        return Stack(
          clipBehavior: Clip.none,
          children: [
            Positioned(
              left: rect.left,
              top: rect.top,
              width: rect.width < 1 ? 1 : rect.width,
              height: rect.height < 1 ? 1 : rect.height,
              child: RawPopup(
                open: _open,
                side: GlazeSide.top,
                align: GlazeAlign.start,
                sideOffset: 6,
                // Escape and the caret decide: the field owns the keys, and a
                // press in the field moves the caret.
                dismissible: false,
                onDismiss: (_) {},
                anchor: (context, open) => const SizedBox.expand(),
                content: (context, open) => _content(context),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _content(BuildContext context) {
    final t = GlazeTheme.of(context);
    final menu = widget.controller.mentions;
    // Inside the field's tap region: a press on a row must not blur the
    // field (EditableText unfocuses on a press outside it on desktop), or the
    // match ends before the click chooses.
    return TextFieldTapRegion(child: _surface(context, t, menu));
  }

  Widget _surface(BuildContext context, GlazeThemeData t, TriggerMenuController menu) {
    return GlazeSurface(
      raise: 2,
      shadow: 3,
      radius: t.shape.menuContainer,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 200, maxWidth: 320, maxHeight: 240),
        child: Semantics(
          container: true,
          label: widget.label,
          child: SingleChildScrollView(
            // One current item (FF CommandMenu): its background is a layer
            // on `highlighted`, drawn from the first frame; the keyboard and
            // the pointer both move it, and the pointer leaving keeps it.
            child: GlazeFluidHover(
              key: _fluid,
              highlight: const GlazeFluidLook(color: Color(0x00000000), radius: 0),
              layers: [
                GlazeFluidLayer(
                  index: menu.highlighted,
                  look: GlazeFluidLook(color: t.colors.hover, radius: t.shape.menuItem),
                  enter: GlazeMotionTokens.fast,
                  exit: GlazeMotionTokens.fast,
                ),
              ],
              onActiveChange: (i) {
                if (i != null && menu.highlighted.peek() != i) menu.highlight(i);
              },
              child: Padding(
                padding: const EdgeInsets.all(4),
                child: Reactive(
                  builder: (context) {
                    final items = menu.items.value;
                    final active = menu.highlighted.value;
                    return Semantics(
                      container: true,
                      explicitChildNodes: true,
                      role: SemanticsRole.list,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          // The highlighted option, announced; focus stays in the field.
                          Semantics(
                            liveRegion: true,
                            label: active != null && active < items.length ? items[active].label : '',
                            child: const SizedBox.shrink(),
                          ),
                          if (items.isEmpty && menu.loading.value)
                            _LoadingRow(label: widget.loadingLabel)
                          else if (items.isEmpty)
                            _EmptyRow(label: widget.emptyLabel ?? '')
                          else
                            for (var i = 0; i < items.length; i++)
                              GlazeFluidItem(
                                key: _rows.putIfAbsent(i, GlobalKey.new),
                                index: i,
                                child: _MentionRow(
                                  item: items[i],
                                  highlighted: i == active,
                                  onChoose: () => widget.onChoose(i),
                                ),
                              ),
                        ],
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LoadingRow extends StatelessWidget {
  const _LoadingRow({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size;
    return SizedBox(
      height: size.control,
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: size.itemPx),
        child: Row(
          spacing: size.gap,
          children: [
            GlazeSpinner(size: size.icon, color: t.colors.mutedForeground, label: null),
            Text(label, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
          ],
        ),
      ),
    );
  }
}

// Shown while nothing matches (UI SDK's TriggerMenuEmpty): the menu stays
// open to say so. A polite status of the widget says it, once typing pauses.
class _EmptyRow extends StatelessWidget {
  const _EmptyRow({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size;
    return SizedBox(
      height: size.control,
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: size.itemPx),
        child: Align(
          alignment: AlignmentDirectional.centerStart,
          child: Text(label, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
        ),
      ),
    );
  }
}

class _MentionRow extends StatelessWidget {
  const _MentionRow({required this.item, required this.highlighted, required this.onChoose});
  final TriggerCandidate item;
  final bool highlighted;
  final VoidCallback onChoose;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size;
    final tone = highlighted ? t.colors.foreground : t.colors.mutedForeground;
    final data = item is GlazeTriggerItem ? item as GlazeTriggerItem : null;
    final leading = data?.icon != null
        ? GlazeIcon(data!.icon!, size: size.icon, color: tone)
        : data?.leading == null
        ? null
        : IconTheme.merge(
            data: IconThemeData(color: tone, size: size.icon),
            child: DefaultTextStyle.merge(
              style: TextStyle(color: tone),
              child: SizedBox.square(
                dimension: size.icon,
                child: OverflowBox(
                  minWidth: 0,
                  maxWidth: double.infinity,
                  minHeight: 0,
                  maxHeight: double.infinity,
                  child: data!.leading,
                ),
              ),
            ),
          );
    return Semantics(
      role: SemanticsRole.listItem,
      selected: highlighted,
      label: item.label,
      hint: item.description,
      excludeSemantics: true,
      onTap: onChoose,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onChoose,
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: size.control),
            child: Padding(
              padding: EdgeInsets.symmetric(horizontal: size.itemPx, vertical: 6),
              child: Row(
                spacing: size.gap,
                children: [
                  ?leading,
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          item.label,
                          maxLines: 1,
                          softWrap: false,
                          overflow: TextOverflow.ellipsis,
                          style: t.text.control.copyWith(color: tone),
                        ),
                        if (item.description != null)
                          Text(
                            item.description!,
                            maxLines: 1,
                            softWrap: false,
                            overflow: TextOverflow.ellipsis,
                            style: t.text.caption.copyWith(color: t.colors.mutedForeground),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
