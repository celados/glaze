import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/listbox.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/listbox.dart';
import '../theme/theme.dart';

/// One entry of a [GlazeListbox]: an option, a labelled group of options or a
/// separator (web `ListboxItem`, `ListboxGroup` + `ListboxGroupLabel`,
/// `ListboxSeparator`). Content comes through data, never free-form children.
@immutable
sealed class GlazeListboxEntry<T> {
  const GlazeListboxEntry();
}

/// Builds a row slot. [lit] is true while the row is hovered, focused or
/// chosen. Slot content takes the row's live tone (DefaultTextStyle and
/// IconTheme), so plain text and icons need nothing; set a color to opt out
/// (a status color).
typedef GlazeListboxSlotBuilder = Widget Function(BuildContext context, Readable<bool> lit);

/// An option row: an optional glyph (or a [leading] slot), the [label] with
/// an optional [labelTrailing] slot beside it, an optional muted
/// [description] line, an optional [trailing] slot and the tick that draws in
/// when the row is chosen. The slots follow [GlazeNavItem]'s.
final class GlazeListboxItem<T> extends GlazeListboxEntry<T> {
  const GlazeListboxItem({
    required this.value,
    required this.label,
    this.icon,
    this.leading,
    this.labelTrailing,
    this.description,
    this.descriptionMaxLines,
    this.trailing,
    this.semanticValue,
    this.disabled,
  }) : assert(icon == null || leading == null, 'Give an icon or a leading slot, not both.');

  /// Identifies the row; unique in the list. Rows keep their state by it.
  final T value;

  /// The row's text, and what typing finds.
  final String label;
  final GlazeIconData? icon;

  /// Replaces [icon] with any widget at the row's start (an app's initials
  /// tile). Sized by its content, centered on the row.
  final GlazeListboxSlotBuilder? leading;

  /// Content right after the label on its line ("3 failed" in a status
  /// color). The label truncates first.
  final GlazeListboxSlotBuilder? labelTrailing;

  /// A second, muted line under [label] (caption size).
  final String? description;

  /// Caps the [description] at this many lines, ending in an ellipsis; null
  /// wraps.
  final int? descriptionMaxLines;

  /// Content at the row's end, before the tick: a count, a status, a column
  /// of figures. Plain text is muted footnote size.
  final GlazeListboxSlotBuilder? trailing;

  /// What the slots say, announced as the row's value ("12 nodes", "3
  /// failed"); null announces nothing. Slots are visual.
  final Readable<String?>? semanticValue;

  /// Half strength, no pointer, skipped by arrows and typeahead. The
  /// readable is fixed for a [value]'s identity.
  final Readable<bool>? disabled;
}

/// Options named by a [label] caption (UI SDK `ListboxGroup` +
/// `ListboxGroupLabel`). Arrow keys and ranges run on across groups; chosen
/// rows merge into one block only within a group.
final class GlazeListboxGroup<T> extends GlazeListboxEntry<T> {
  const GlazeListboxGroup({this.label, required this.items});
  final String? label;
  final List<GlazeListboxItem<T>> items;
}

/// A hairline between rows or groups, hidden from assistive technology.
final class GlazeListboxSeparator<T> extends GlazeListboxEntry<T> {
  const GlazeListboxSeparator();
}

/// Whether selection follows focus (UI SDK `activation`): the behavior
/// layer's [ListboxActivation].
typedef GlazeListboxActivation = ListboxActivation;

/// The Fluid listbox, one choice (web `src/components/listbox.tsx` over UI
/// SDK's Listbox, docs `components/listbox.md`), on [RawListbox].
///
/// **Look** (`src/styles/listbox.stylex.ts`, over the Select's rows): an
/// always-visible list in a 1px `colors.border` hairline box
/// (`shape.menuContainer`, 4px padding, transparent), rows `size.control`
/// high, muted until lit (hovered, focused or chosen), one fluid highlight
/// springing between rows ([GlazeFluidHover]), the chosen row on
/// `colors.active` with neighbouring chosen rows merged into one block,
/// the keyboard ring on the focused row, a tick that draws in at the row's
/// end. A [maxHeight] makes it scroll; the focused row stays in view.
///
/// **Behavior** ([ListboxController], UI SDK): one Tab stop (the chosen row,
/// else the first enabled), arrows (wrapping unless `loop: false`), Home, End
/// and typeahead move focus and skip disabled rows; with
/// [GlazeListboxActivation.automatic] (default) they also choose. Enter,
/// Space and a press choose; a chosen row pressed again clears only with
/// [deselectable]. [readOnly] browses without changing the value; [disabled]
/// makes the whole list inert.
///
/// [value] is controlled when given: the list only reads it and asks
/// [onValueChange] (which may cancel or override); the app writes its own
/// source there (`value: s, onValueChange: (v, _) => s.value = v`). Omitted,
/// the list keeps its own, starting at [defaultValue] (null).
///
/// Left out against UI SDK: horizontal orientation, form submission,
/// object values (`itemToValue`), `items` virtualization, the sheet density.
class GlazeListbox<T> extends StatelessWidget {
  const GlazeListbox({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.activation = GlazeListboxActivation.automatic,
    this.deselectable = false,
    this.disabled,
    this.readOnly,
    this.loop = true,
    this.maxHeight,
    this.semanticLabel,
  });

  final List<GlazeListboxEntry<T>> items;

  /// The chosen value, controlled: read, never written; null is nothing
  /// chosen.
  final Readable<T?>? value;

  /// The initial value when [value] is omitted (uncontrolled).
  final T? defaultValue;

  /// Asked for the user's change (UI SDK `onValueChange`); may cancel or
  /// override. A controlled app writes its source here.
  final GlazeChangeCallback<T?, ListboxChangeReason>? onValueChange;
  final GlazeListboxActivation activation;
  final bool deselectable;
  final Readable<bool>? disabled;
  final Readable<bool>? readOnly;

  /// Arrows wrap at the ends.
  final bool loop;

  /// A maximum height in logical pixels: past it, the list scrolls.
  final double? maxHeight;

  /// The list's accessible name (`aria-label`).
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final lay = glazeListboxLayout(items);
    return RawListbox<T>(
      options: lay.options,
      value: value,
      defaultValue: defaultValue,
      onValueChange: onValueChange,
      activation: activation,
      deselectable: deselectable,
      disabled: disabled,
      readOnly: readOnly,
      loop: loop,
      semanticLabel: semanticLabel,
      semanticValueOf: lay.semanticValueOf,
      optionBuilder: lay.optionBuilder,
      builder: (context, parts) => lay.build(context, parts, maxHeight: maxHeight),
    );
  }
}

/// The Fluid listbox, several choices (UI SDK `multiple`). The value is a set.
///
/// By default ([GlazeListboxActivation.manual]) arrows only move focus; a
/// press or Space toggles, Shift with a press, arrow or Space chooses a range
/// from the last chosen row (keeping what was chosen before), Ctrl or Cmd
/// with Shift with Home or End extends to the ends, Ctrl or Cmd with A chooses
/// every enabled row, then clears. With `automatic` (a file list) a press or
/// arrow replaces the selection, Ctrl or Cmd adds one, Ctrl or Cmd with an
/// arrow moves without choosing.
class GlazeMultiListbox<T> extends StatelessWidget {
  const GlazeMultiListbox({
    super.key,
    required this.items,
    this.values,
    this.defaultValues = const {},
    this.onValuesChange,
    this.activation = GlazeListboxActivation.manual,
    this.disabled,
    this.readOnly,
    this.loop = true,
    this.maxHeight,
    this.semanticLabel,
  });

  final List<GlazeListboxEntry<T>> items;

  /// The chosen values, controlled: read, never written; write a new set in
  /// [onValuesChange], the list never mutates it. (UI SDK names this `value`
  /// for single and multiple alike; Glaze keeps two typed params.)
  final Readable<Set<T>>? values;

  /// The initial values when [values] is omitted (uncontrolled).
  final Set<T> defaultValues;
  final GlazeChangeCallback<Set<T>, ListboxChangeReason>? onValuesChange;
  final GlazeListboxActivation activation;
  final Readable<bool>? disabled;
  final Readable<bool>? readOnly;
  final bool loop;
  final double? maxHeight;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final lay = glazeListboxLayout(items);
    return RawListbox<T>.multiple(
      options: lay.options,
      values: values,
      defaultValues: defaultValues,
      onValuesChange: onValuesChange,
      activation: activation,
      disabled: disabled,
      readOnly: readOnly,
      loop: loop,
      semanticLabel: semanticLabel,
      semanticValueOf: lay.semanticValueOf,
      optionBuilder: lay.optionBuilder,
      builder: (context, parts) => lay.build(context, parts, maxHeight: maxHeight),
    );
  }
}

// ---------------------------------------------------------------------------
// Layout: the entries as the raw list's options, and the Fluid look over the
// raw list's parts. Shared with GlazeSelect. Not part of the public API.

class _Row<T> {
  _Row(this.item, this.index);
  final GlazeListboxItem<T> item;
  final int index;
  T? prev;
  bool hasPrev = false;
  T? next;
  bool hasNext = false;
}

class _Section<T> {
  _Section(this.label, this.rows);
  final String? label;
  final List<_Row<T>> rows;
}

class _Divider {
  const _Divider();
}

/// The entries laid out: the options for the behavior, and the builders for
/// [RawListbox].
final class GlazeListboxLayout<T> {
  GlazeListboxLayout._(this._nodes, this._rows) : _byValue = {for (final r in _rows) r.item.value: r};

  // Top-level nodes: [_Row], [_Section] or [_Divider].
  final List<Object> _nodes;
  final List<_Row<T>> _rows;
  final Map<T, _Row<T>> _byValue;

  late final List<ListboxOption<T>> options = [
    for (final r in _rows) ListboxOption<T>(r.item.value, r.item.label, disabled: r.item.disabled),
  ];

  Readable<String?>? semanticValueOf(T value) => _byValue[value]?.item.semanticValue;

  Widget optionBuilder(BuildContext context, RawListboxOption<T> option) =>
      _OptionRow<T>(row: _byValue[option.value]!, option: option);

  /// The Fluid list around the options: groups, separators, the fluid
  /// highlight, scrolling, the hairline box when [bordered].
  Widget build(BuildContext context, RawListboxParts<T> parts, {double? maxHeight, bool bordered = true}) {
    final t = GlazeTheme.of(context);
    final controller = parts.controller;
    final children = <Widget>[
      for (final n in _nodes)
        switch (n) {
          _Row<T>() => parts.option(n.item.value),
          _Section<T>() => parts.group(
            n.label,
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (n.label != null) _GroupLabel(n.label!),
                for (final r in n.rows) parts.option(r.item.value),
              ],
            ),
          ),
          _ => const _SeparatorLine(),
        },
    ];
    // The list's role sits inside the scroll view: UI SDK's options must be
    // direct children of the list node.
    Widget list = Padding(
      padding: const EdgeInsets.all(4),
      child: parts.list(
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: children),
      ),
    );
    list = GlazeFluidHover(
      highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.menuItem),
      // A fresh pointer session fades in where it enters (web listbox: no `from`).
      child: list,
    );
    list = SingleChildScrollView(child: list);
    if (maxHeight != null) {
      list = ConstrainedBox(
        constraints: BoxConstraints(maxHeight: maxHeight),
        child: list,
      );
    }
    list = ClipRRect(borderRadius: BorderRadius.circular(t.shape.menuContainer), child: list);
    if (bordered) {
      list = DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(t.shape.menuContainer),
          border: Border.all(color: t.colors.border),
        ),
        position: DecorationPosition.foreground,
        child: list,
      );
    }
    return Reactive(
      builder: (context) => Opacity(opacity: controller.disabled.value ? 0.5 : 1, child: list),
    );
  }
}

/// Lays [entries] out for a [RawListbox] (GlazeListbox, GlazeSelect).
GlazeListboxLayout<T> glazeListboxLayout<T>(List<GlazeListboxEntry<T>> entries) {
  final nodes = <Object>[];
  final rows = <_Row<T>>[];
  _Row<T> row(GlazeListboxItem<T> item) {
    final r = _Row<T>(item, rows.length);
    rows.add(r);
    return r;
  }

  void link(List<_Row<T>> siblings) {
    for (var i = 0; i < siblings.length; i++) {
      if (i > 0) {
        siblings[i].hasPrev = true;
        siblings[i].prev = siblings[i - 1].item.value;
      }
      if (i < siblings.length - 1) {
        siblings[i].hasNext = true;
        siblings[i].next = siblings[i + 1].item.value;
      }
    }
  }

  // Neighbouring top-level rows (no separator or group between) are siblings.
  var run = <_Row<T>>[];
  void flush() {
    link(run);
    run = <_Row<T>>[];
  }

  for (final e in entries) {
    switch (e) {
      case GlazeListboxItem<T>():
        final r = row(e);
        nodes.add(r);
        run.add(r);
      case GlazeListboxGroup<T>():
        flush();
        final section = _Section<T>(e.label, [for (final i in e.items) row(i)]);
        link(section.rows);
        nodes.add(section);
      case GlazeListboxSeparator<T>():
        flush();
        nodes.add(const _Divider());
    }
  }
  flush();
  return GlazeListboxLayout._(nodes, rows);
}

// ---------------------------------------------------------------------------
// Parts

class _GroupLabel extends StatelessWidget {
  const _GroupLabel(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      child: ExcludeSemantics(
        child: Text(text, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
      ),
    );
  }
}

/// `separator`: a 1px line (border at 60%), 4px above and below, bleeding 4px
/// past the list's padding on both sides. Not in the semantics tree.
class _SeparatorLine extends StatelessWidget {
  const _SeparatorLine();

  @override
  Widget build(BuildContext context) {
    final c = GlazeTheme.of(context).colors.border;
    return ExcludeSemantics(
      child: SizedBox(
        height: 9,
        child: CustomPaint(painter: _LinePainter(c.withValues(alpha: c.a * 0.6))),
      ),
    );
  }
}

class _LinePainter extends CustomPainter {
  _LinePainter(this.color);
  final Color color;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Rect.fromLTWH(-4, 4, size.width + 8, 1), Paint()..color = color);
  }

  @override
  bool shouldRepaint(_LinePainter old) => old.color != color;
}

/// One option's look: muted until lit (chosen, hovered or focused), the
/// fill and the tick for the chosen state, the fluid highlight following
/// focus. Reads the raw option's readables; holds no behavior.
class _OptionRow<T> extends StatefulWidget {
  const _OptionRow({required this.row, required this.option});
  final _Row<T> row;
  final RawListboxOption<T> option;

  @override
  State<_OptionRow<T>> createState() => _OptionRowState<T>();
}

class _OptionRowState<T> extends State<_OptionRow<T>> with TickerProviderStateMixin, ReactiveState<_OptionRow<T>> {
  GlazeListboxItem<T> get _item => widget.row.item;
  late final OptionState _s = widget.option.state;
  late final GlazeInteraction _i = widget.option.interaction;
  late final Computed<bool> _lit = computed(
    () => _s.selected.value || _i.hovered.value || _s.highlighted.value,
    name: 'listbox.row.lit',
  );
  late final GlazeMotion<double> _glow = motionDouble(_lit.peek() ? 1 : 0, name: 'listbox.row.glow');
  late final GlazeMotion<double> _fill = motionDouble(_s.selected.peek() ? 1 : 0, name: 'listbox.row.fill');
  late final GlazeMotion<double> _tick = motionDouble(_s.selected.peek() ? 1 : 0, name: 'listbox.row.tick');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _glow.value.value, name: 'listbox.row.stroke');
  final _stops = <void Function()>[];
  GlazeFluidHoverState? _fluid;
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    // First run applies the motions' current values: animateTo there is a
    // no-op, nothing is written during build.
    _stops.add(
      watch(() => _lit.value, (on, _, _) {
        _glow.animateTo(on ? 1 : 0, GlazeTransition.fade, reduced: _reduced);
      }),
    );
    _stops.add(
      watch(() => _s.selected.value, (on, _, _) {
        _fill.animateTo(on ? 1 : 0, GlazeTransition.fade, reduced: _reduced);
        _tick.animateTo(
          on ? 1 : 0,
          on
              ? const GlazeTransition.tween(Duration(milliseconds: 80), Curves.easeOut)
              : const GlazeTransition.tween(Duration(milliseconds: 40), Curves.easeIn),
          reduced: _reduced,
        );
      }),
    );
    // The fluid highlight follows the focused option.
    _stops.add(
      watch(() => _s.highlighted.value, (on, _, _) {
        if (on) _fluid?.setActive(widget.option.index);
      }),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    _fluid = GlazeFluidScope.maybeOf(context);
  }

  @override
  void dispose() {
    for (final s in _stops) {
      s();
    }
    _glow.dispose();
    _fill.dispose();
    _tick.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Reactive(
      builder: (context) =>
          GlazeFluidItem(index: widget.option.index, disabled: _s.disabled.value, child: _body(context, t, _i)),
    );
  }

  Widget _labelLine(GlazeThemeData t, GlazeListboxItem<T> item, Color Function() tone) {
    final label = Reactive(
      builder: (context) => Text(
        item.label,
        maxLines: 1,
        softWrap: false,
        overflow: TextOverflow.ellipsis,
        style: t.text.control.copyWith(color: tone()),
      ),
    );
    if (item.labelTrailing == null) return label;
    return Row(
      spacing: t.size.gap,
      children: [
        Flexible(child: label),
        DefaultTextStyle.merge(
          style: t.text.footnote,
          maxLines: 1,
          child: _Toned(tone: tone, size: t.size.icon, child: item.labelTrailing!(context, _lit)),
        ),
      ],
    );
  }

  Widget _body(BuildContext context, GlazeThemeData t, GlazeInteraction s) {
    final size = t.size;
    final item = _item;
    final r = widget.row;
    final controller = widget.option.controller;
    Color tone() => Color.lerp(t.colors.mutedForeground, t.colors.foreground, _glow.value.value)!;
    Widget content = Row(
      spacing: size.gap,
      children: [
        if (item.icon != null)
          Reactive(
            builder: (context) => GlazeIcon(item.icon!, size: size.icon, color: tone(), strokeWidthOf: _stroke),
          )
        else if (item.leading != null)
          _Toned(tone: tone, size: size.icon, child: item.leading!(context, _lit)),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              _labelLine(t, item, tone),
              if (item.description != null)
                Text(
                  item.description!,
                  maxLines: item.descriptionMaxLines,
                  overflow: item.descriptionMaxLines == null ? null : TextOverflow.ellipsis,
                  style: t.text.caption.copyWith(color: t.colors.mutedForeground),
                ),
            ],
          ),
        ),
        if (item.trailing != null)
          DefaultTextStyle.merge(
            style: t.text.footnote.copyWith(color: t.colors.mutedForeground),
            maxLines: 1,
            child: IconTheme.merge(
              data: IconThemeData(color: t.colors.mutedForeground, size: size.icon),
              child: item.trailing!(context, _lit),
            ),
          ),
        SizedBox.square(
          dimension: size.icon,
          child: ReactivePaint(
            painter: _TickPainter(progress: _tick.value, color: t.colors.foreground),
          ),
        ),
      ],
    );
    content = ConstrainedBox(
      constraints: BoxConstraints(minHeight: size.control),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: size.itemPx, vertical: 6),
        child: content,
      ),
    );
    content = ReactivePaint(
      painter: _RowPainter(
        fill: _fill.value,
        fillColor: t.colors.active,
        mergeAbove: () => r.hasPrev && controller.isSelected(r.prev as T),
        mergeBelow: () => r.hasNext && controller.isSelected(r.next as T),
        focusRing: t.brand.focusRing,
        radius: t.shape.menuItem,
        focusVisible: s.focusVisible,
      ),
      child: content,
    );
    return Reactive(
      builder: (context) => Opacity(opacity: _s.disabled.value ? 0.5 : 1, child: content),
    );
  }
}

/// The chosen row's fill (`colors.active`, corners squared where a chosen
/// neighbour continues the block) and the keyboard ring on the focused row.
class _RowPainter extends ReactivePainter {
  _RowPainter({
    required this.fill,
    required this.fillColor,
    required this.mergeAbove,
    required this.mergeBelow,
    required this.focusRing,
    required this.radius,
    required this.focusVisible,
  });
  final Readable<double> fill;
  final Color fillColor;
  final bool Function() mergeAbove;
  final bool Function() mergeBelow;
  final Color focusRing;
  final double radius;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final box = rrectOf(rect, radius);
    final v = fill.value;
    if (v > 0) {
      final r = Radius.circular(radius.clamp(0, size.shortestSide / 2));
      final top = mergeAbove() ? Radius.zero : r;
      final bottom = mergeBelow() ? Radius.zero : r;
      canvas.drawRRect(
        RRect.fromRectAndCorners(rect, topLeft: top, topRight: top, bottomLeft: bottom, bottomRight: bottom),
        Paint()..color = fillColor.withValues(alpha: fillColor.a * v),
      );
    }
    if (focusVisible.value) paintInnerRing(canvas, box, focusRing);
  }
}

/// The tick (`check` / `checkPath`): draws in over 80ms ease-out, out over
/// 40ms ease-in.
class _TickPainter extends ReactivePainter {
  _TickPainter({required this.progress, required this.color});
  final Readable<double> progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final p = progress.value;
    if (p <= 0) return;
    final scale = size.width / 24;
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5 * scale
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    for (final path in iconCheck.nodes.whereType<SigilShape>().map((n) => n.path)) {
      for (final m in path.transform(Matrix4.diagonal3Values(scale, scale, 1).storage).computeMetrics()) {
        canvas.drawPath(m.extractPath(0, m.length * p), paint);
      }
    }
  }
}

/// A slot in the row's live tone: only the text and icons inside rebuild
/// through the fade, not the slot's own widgets.
class _Toned extends StatelessWidget {
  const _Toned({required this.tone, required this.size, required this.child});
  final Color Function() tone;
  final double size;
  final Widget child;
  @override
  Widget build(BuildContext context) => Reactive(
    builder: (context) {
      final c = tone();
      return IconTheme.merge(
        data: IconThemeData(color: c, size: size),
        child: DefaultTextStyle.merge(
          style: TextStyle(color: c),
          child: child,
        ),
      );
    },
  );
}
