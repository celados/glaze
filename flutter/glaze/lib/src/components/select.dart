import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/listbox.dart';
import '../behavior/select.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../raw/listbox.dart';
import '../raw/select.dart';
import '../theme/theme.dart';
import 'listbox.dart';

/// A [GlazeSelect] entry: an option, a labelled group or a separator. The
/// select shares the listbox's data (`GlazeListboxItem`, `GlazeListboxGroup`,
/// `GlazeListboxSeparator`), so the same rows work in both.
typedef GlazeSelectEntry<T> = GlazeListboxEntry<T>;

/// An option of a [GlazeSelect] (a `GlazeListboxItem`).
typedef GlazeSelectItem<T> = GlazeListboxItem<T>;

/// A labelled group of options of a [GlazeSelect].
typedef GlazeSelectGroup<T> = GlazeListboxGroup<T>;

/// A hairline between options of a [GlazeSelect].
typedef GlazeSelectSeparator<T> = GlazeListboxSeparator<T>;

/// The Fluid select (web `src/components/select.tsx` over UI SDK's Select,
/// docs `components/select.md`).
///
/// **Look** (`src/styles/select.stylex.ts`): a bordered trigger `size.control`
/// high (`shape.input`, 1px `colors.border`, `colors.hover` fill under the
/// pointer, the 1px focus ring on keyboard focus, half strength when
/// disabled) showing the chosen row's icon and label, or the [placeholder] in
/// the muted color, and a chevron. The list is a raised popup (level 3
/// shadow, `shape.menuContainer`) at least as wide as the trigger, at most
/// 300px tall, scrolling inside; rows are the listbox's, with its fluid
/// highlight and the tick on the chosen row.
///
/// **Width**: [width] pins the trigger; omitted, it hugs the widest label (or
/// the placeholder) but never goes below `size.fieldMinWidth` (160), like the
/// web's `min-width`. A narrower parent clips the label with an ellipsis.
///
/// **Behavior** (UI SDK): Enter, Space, ArrowDown and ArrowUp on the trigger
/// open the list. Typing on the closed trigger chooses the next enabled option
/// that starts with the text, without opening. The open list lands on the
/// chosen row (else the first enabled): arrows (wrapping), Home, End and
/// typeahead move focus and skip disabled rows; Enter, Space and a press
/// choose, ask [onValueChange] and close; Escape or a press outside
/// closes without choosing and focus returns to the trigger.
///
/// [value] and [open] are controlled when given: the select only reads them
/// and asks [onValueChange] / [onOpenChange] (which may cancel or override)
/// for a change; the app writes its own source there
/// (`value: s, onValueChange: (v, _) => s.value = v`). Omitted, the select
/// keeps its own, starting at [defaultValue] (null: the placeholder) and
/// [defaultOpen] (closed). Behavior is
/// [SelectController] on [RawSelect]; this widget is the look.
///
/// Left out against UI SDK: `alignItemWithTrigger` (the list always opens
/// below, flipping above when there is no room), multiple values, form
/// submission, object values, search, the sheet presentation, the borderless
/// and icon-only trigger variants and density variants (density follows the
/// theme's size).
class GlazeSelect<T> extends StatelessWidget {
  const GlazeSelect({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.placeholder = 'Select…',
    this.disabled,
    this.open,
    this.defaultOpen = false,
    this.onValueChange,
    this.onOpenChange,
    this.width,
    this.semanticLabel,
  });

  /// The options, groups and separators. Rows keep their state by value, so a
  /// rebuild with new item objects is fine.
  final List<GlazeSelectEntry<T>> items;

  /// The chosen value, controlled: read, never written; null is nothing
  /// chosen.
  final Readable<T?>? value;

  /// The initial value when [value] is omitted (uncontrolled).
  final T? defaultValue;

  /// The muted text of the trigger while nothing is chosen.
  final String placeholder;

  /// Inert: no focus, no pointer, half strength.
  final Readable<bool>? disabled;

  /// The open state (UI SDK `open`), controlled: read, never written. Lets an
  /// app or a gallery show the list open.
  final Readable<bool>? open;

  /// The initial open state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// Asked before the user's choice is written.
  final GlazeChangeCallback<T?, ListboxChangeReason>? onValueChange;

  /// Asked before the select opens or closes.
  final GlazeChangeCallback<bool, SelectOpenReason>? onOpenChange;

  /// The trigger's width in logical pixels; null hugs the content.
  final double? width;

  /// The trigger's accessible name (`aria-label`).
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final lay = glazeListboxLayout(items);
    // The trigger keeps its own size inside a tight parent (a cell, a fixed
    // box): it never stretches to fill it.
    return Align(
      alignment: AlignmentDirectional.topStart,
      widthFactor: 1,
      heightFactor: 1,
      child: RawSelect<T>(
        options: lay.options,
        value: value,
        defaultValue: defaultValue,
        onValueChange: onValueChange,
        open: open,
        defaultOpen: defaultOpen,
        onOpenChange: onOpenChange,
        disabled: disabled,
        semanticLabel: semanticLabel,
        triggerBuilder: (context, s, c) => _Trigger<T>(
          state: s,
          controller: c,
          items: items,
          placeholder: placeholder,
          disabled: disabled,
          width: width,
        ),
        contentBuilder: (context, c) {
          final t = GlazeTheme.of(context);
          return GlazeSurface(
            raise: 2,
            shadow: 3,
            radius: t.shape.menuContainer,
            child: IntrinsicWidth(
              child: RawListbox<T>.controller(
                controller: c.listbox,
                focusTabStop: true,
                semanticLabel: semanticLabel,
                semanticValueOf: lay.semanticValueOf,
                optionBuilder: lay.optionBuilder,
                builder: (context, parts) => lay.build(context, parts, maxHeight: 300, bordered: false),
              ),
            ),
          );
        },
      ),
    );
  }
}

Iterable<GlazeListboxItem<T>> _flat<T>(List<GlazeListboxEntry<T>> entries) sync* {
  for (final e in entries) {
    switch (e) {
      case GlazeListboxItem<T>():
        yield e;
      case GlazeListboxGroup<T>():
        yield* e.items;
      case GlazeListboxSeparator<T>():
        break;
    }
  }
}

class _Trigger<T> extends StatelessWidget {
  const _Trigger({
    required this.state,
    required this.controller,
    required this.items,
    required this.placeholder,
    required this.disabled,
    required this.width,
  });
  final GlazeInteraction state;
  final SelectController<T> controller;
  final List<GlazeSelectEntry<T>> items;
  final String placeholder;
  final Readable<bool>? disabled;
  final double? width;

  GlazeListboxItem<T>? _item(ListboxOption<T>? o) {
    if (o == null) return null;
    for (final i in _flat(items)) {
      if (i.value == o.value) return i;
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size;
    final style = t.text.control;
    final s = state;
    final hover = s.hovered;
    Color tone() => hover.value ? t.colors.foreground : t.colors.mutedForeground;
    final value = Reactive(
      builder: (context) {
        final item = _item(controller.chosen.value);
        return Text(
          item?.label ?? placeholder,
          maxLines: 1,
          softWrap: false,
          overflow: TextOverflow.ellipsis,
          style: style.copyWith(color: item == null ? t.colors.mutedForeground : t.colors.foreground),
        );
      },
    );
    final Widget label;
    if (width != null) {
      label = Expanded(
        child: Align(alignment: AlignmentDirectional.centerStart, child: value),
      );
    } else {
      // Hugs the widest label: every label sits invisible in the stack and
      // sizes it; the shown one is laid over them.
      label = Expanded(
        child: Stack(
          children: [
            for (final text in [placeholder, for (final i in _flat(items)) i.label])
              ExcludeSemantics(
                child: Opacity(
                  opacity: 0,
                  child: RichText(
                    text: TextSpan(text: text, style: style),
                    maxLines: 1,
                    softWrap: false,
                  ),
                ),
              ),
            Positioned.fill(
              child: Align(alignment: AlignmentDirectional.centerStart, child: value),
            ),
          ],
        ),
      );
    }
    final row = Padding(
      padding: EdgeInsets.symmetric(horizontal: size.px),
      child: Row(
        children: [
          Reactive(
            builder: (context) {
              final icon = _item(controller.chosen.value)?.icon;
              return icon == null
                  ? const SizedBox.shrink()
                  : Padding(
                      padding: EdgeInsetsDirectional.only(end: size.gap),
                      child: GlazeIcon(icon, size: size.icon, color: t.colors.mutedForeground),
                    );
            },
          ),
          label,
          SizedBox(width: size.gap),
          Reactive(
            builder: (context) => GlazeIcon(iconChevronDown, size: size.icon, color: tone(), strokeWidth: 2),
          ),
        ],
      ),
    );
    Widget box = Reactive(
      builder: (context) => Opacity(
        opacity: (disabled?.value ?? false) ? 0.5 : 1,
        child: ReactivePaint(
          painter: _TriggerPainter(
            border: t.colors.border,
            hoverFill: t.colors.hover,
            ring: t.brand.focusRing,
            radius: t.shape.input,
            hovered: s.hovered,
            open: controller.open,
            focusVisible: s.focusVisible,
          ),
          child: SizedBox(height: size.control, child: row),
        ),
      ),
    );
    box = ConstrainedBox(
      constraints: BoxConstraints(minWidth: size.fieldMinWidth),
      child: box,
    );
    return width != null ? SizedBox(width: width, child: box) : IntrinsicWidth(child: box);
  }
}

/// The trigger's box: the hover fill (not while open), the 1px border and the
/// keyboard focus ring.
class _TriggerPainter extends ReactivePainter {
  _TriggerPainter({
    required this.border,
    required this.hoverFill,
    required this.ring,
    required this.radius,
    required this.hovered,
    required this.open,
    required this.focusVisible,
  });
  final Color border;
  final Color hoverFill;
  final Color ring;
  final double radius;
  final Readable<bool> hovered;
  final Readable<bool> open;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    if (hovered.value && !open.value) canvas.drawRRect(box, Paint()..color = hoverFill);
    paintInnerBorder(canvas, box, border);
    if (focusVisible.value) paintOuterRing(canvas, box, ring);
  }
}
