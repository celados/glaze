import 'dart:async';

import 'package:flutter/gestures.dart' show kSecondaryMouseButton;
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/menu.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/placement.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/menu.dart';
import '../theme/theme.dart';
import 'listbox.dart' show GlazeListboxSlotBuilder;

/// One entry of a [GlazeMenu]: an action, a checkbox, a radio group, a
/// submenu, a separator or a group label. Content comes through data (label,
/// icon, description, shortcut), never free-form children (the styled-layer
/// rule of the web's `src/components/menu.tsx`: "Glaze decides the
/// structure").
sealed class GlazeMenuEntry {
  const GlazeMenuEntry();
}

/// A plain action row (UI SDK `MenuItem`; web `MenuItem` with `label`, `icon`,
/// `description`, `shortcut`). Choosing it runs [onSelect] and closes the menu
/// (and its parents), unless [closeOnSelect] is false.
final class GlazeMenuItem extends GlazeMenuEntry {
  const GlazeMenuItem({
    required this.label,
    this.icon,
    this.leading,
    this.description,
    this.shortcut,
    this.disabled,
    this.destructive = false,
    this.closeOnSelect = true,
    this.onSelect,
  }) : assert(icon == null || leading == null, 'Give an icon or a leading slot, not both.');

  /// The row's text; typeahead matches it.
  final String label;
  final GlazeIconData? icon;

  /// A widget in the glyph's place (an avatar, a letter tile), centered in the
  /// icon-sized slot and sized by its content; it takes the row's live tone
  /// like a glyph. See [GlazeListboxSlotBuilder]. An [icon] or a [leading],
  /// not both.
  final GlazeListboxSlotBuilder? leading;

  /// A second, muted line under [label] (`itemDescription`, caption size).
  final String? description;

  /// The hint at the row's end, one keycap per character (`'⌘K'` draws two).
  /// Display only: the app binds the key (UI SDK: "in markup, this is a hint").
  final String? shortcut;

  /// Half strength and inert; still reached by the arrows and the pointer
  /// (UI SDK keeps disabled items discoverable).
  final Readable<bool>? disabled;

  /// The danger ink (`data-destructive`): label and glyph in `danger.text`, a
  /// danger-tinted highlight.
  final bool destructive;

  /// UI SDK `closeOnSelect` (item default: true).
  final bool closeOnSelect;
  final VoidCallback? onSelect;
}

/// A checkbox row (UI SDK `MenuCheckboxItem`): FF's trailing tick at the row's
/// end, drawn in when checked, and the neutral `colors.active` fill; choosing
/// it asks [onCheckedChange] to toggle [checked], and, like UI SDK, leaves
/// the menu open.
final class GlazeMenuCheckboxItem extends GlazeMenuEntry {
  const GlazeMenuCheckboxItem({
    required this.label,
    required this.checked,
    this.onCheckedChange,
    this.icon,
    this.leading,
    this.description,
    this.shortcut,
    this.disabled,
    this.closeOnSelect = false,
  }) : assert(icon == null || leading == null, 'Give an icon or a leading slot, not both.');

  final String label;

  /// Controlled only: the row reads it, never writes it. A choice asks
  /// [onCheckedChange]; the app writes its own source there
  /// (`(v, _) => s.value = v`). Entries are rebuilt per build and cannot own
  /// state, so there is no `defaultChecked` (UI SDK has one).
  final Readable<bool> checked;

  /// Asked before a choice toggles [checked]; may cancel or override.
  final GlazeChangeCallback<bool, MenuItemChangeReason>? onCheckedChange;
  final GlazeIconData? icon;

  /// A widget in the glyph's place; see [GlazeMenuItem.leading].
  final GlazeListboxSlotBuilder? leading;
  final String? description;
  final String? shortcut;
  final Readable<bool>? disabled;

  /// UI SDK `closeOnSelect` (checkbox default: false).
  final bool closeOnSelect;
}

/// One choice of a [GlazeMenuRadioGroup].
final class GlazeMenuRadioOption<T> {
  const GlazeMenuRadioOption({
    required this.value,
    required this.label,
    this.icon,
    this.leading,
    this.description,
    this.disabled,
  }) : assert(icon == null || leading == null, 'Give an icon or a leading slot, not both.');
  final T value;
  final String label;
  final GlazeIconData? icon;

  /// A widget in the glyph's place; see [GlazeMenuItem.leading].
  final GlazeListboxSlotBuilder? leading;
  final String? description;
  final Readable<bool>? disabled;
}

/// Radio rows (UI SDK `MenuRadioGroup` + `MenuRadioItem`): one chosen, marked
/// by FF's trailing tick and the neutral `colors.active` fill. Choosing a row asks [onValueChange] and leaves
/// the menu open (UI SDK default). [value] is controlled only: read, never
/// written, and the app writes its own source in [onValueChange]. Entries are
/// rebuilt per build and cannot own state, so there is no `defaultValue`. A [label] draws a group
/// label above the rows.
final class GlazeMenuRadioGroup<T> extends GlazeMenuEntry {
  const GlazeMenuRadioGroup({required this.value, required this.options, this.label, this.onValueChange});
  final Readable<T> value;
  final List<GlazeMenuRadioOption<T>> options;
  final String? label;

  /// Asked for a choice; may cancel or override. The app writes [value]'s
  /// source here.
  final GlazeChangeCallback<T, MenuItemChangeReason>? onValueChange;

  /// The group's rows. A method of the group so that `T` is the group's own
  /// type: a layout visits entries as `GlazeMenuRadioGroup<dynamic>`, and a
  /// generic function called from there would infer `dynamic` and receive a
  /// callback typed for `T`.
  List<MenuRadioNode<T>> toNodes() {
    final group = MenuRadioGroupState<T>(value: value, onValueChange: onValueChange);
    return [
      for (final o in options)
        MenuRadioNode<T>(label: o.label, group: group, value: o.value, disabled: o.disabled, data: o),
    ];
  }
}

/// A row that opens more rows beside it (UI SDK `MenuSub`, `MenuSubTrigger`,
/// `MenuSubContent`): a press, Enter, Space, the arrow toward it or the
/// pointer resting on it opens the submenu; Escape or the arrow back closes
/// it and returns to this row. A chevron marks the row.
final class GlazeMenuSubmenu extends GlazeMenuEntry {
  const GlazeMenuSubmenu({
    required this.label,
    required this.items,
    this.icon,
    this.description,
    this.disabled,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
  });

  final String label;
  final List<GlazeMenuEntry> items;
  final GlazeIconData? icon;
  final String? description;
  final Readable<bool>? disabled;

  /// The submenu's open state, controlled: read, never written. Omitted, the
  /// submenu keeps its own, starting at [defaultOpen].
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// Asked before the submenu opens or closes.
  final GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange;
}

/// A hairline between groups (UI SDK `MenuSeparator`): not a focus stop.
final class GlazeMenuSeparator extends GlazeMenuEntry {
  const GlazeMenuSeparator();
}

/// A muted caption over a group of rows (UI SDK `MenuGroupLabel`).
final class GlazeMenuGroupLabel extends GlazeMenuEntry {
  const GlazeMenuGroupLabel(this.label);
  final String label;
}

/// What a [GlazeMenu] hands its trigger builder.
class GlazeMenuTrigger {
  GlazeMenuTrigger._(this._trigger);
  final RawMenuTrigger _trigger;

  /// The menu's open state (reactive): give it to the button as `active` so
  /// it wears its pressed colors while open.
  Readable<bool> get open => _trigger.open;

  /// Give it to the trigger button's `focusNode`: focus returns to it when the
  /// menu closes.
  FocusNode get focusNode => _trigger.focusNode;

  /// Asks to open or close (through `onOpenChange`, reason `triggerPress`):
  /// the trigger's `onPressed`.
  void toggle() => _trigger.toggle();
}

/// The Fluid dropdown menu (web `src/components/menu.tsx` over UI SDK's Menu,
/// docs `components/menu.md`).
///
/// **Look** (`src/styles/menu.stylex.ts`): a raised popup two levels above
/// where it opens (`layer.popover`, level-3 shadow, `shape.menuContainer`),
/// at least 160px and the trigger's width wide, at most 320px wide,
/// limited in height by the available space, with rows scrolling inside 4px of padding. Rows are `size.control` high,
/// muted until lit, with one fluid highlight springing between them
/// ([GlazeFluidHover]; a fresh pointer session fades in at the row it enters). A
/// submenu opens beside its row with the same look. Enter and exit are the
/// shared popup motion.
///
/// **Keyboard**: on the trigger Enter, Space and ArrowDown open and focus the
/// first row, ArrowUp opens on the last. In the menu arrows move with loop,
/// Home / End go to the ends, typing a name finds a row (typeahead), Enter /
/// Space choose, the arrow toward a submenu opens it and the arrow back
/// closes it, Escape closes one level and returns focus to its trigger, Tab
/// closes every level. Hovering a row lights it and moves focus to it;
/// resting on a submenu's row opens it after [delay]. Disabled rows are
/// reached but do nothing (UI SDK).
///
/// [open] is controlled when given: the menu only reads it and asks
/// [onOpenChange] (which may cancel or override) before every change a user
/// makes; the app writes its own source there. Omitted, the menu keeps its
/// own, starting at [defaultOpen]. Behavior is [MenuLevelController] on [RawMenu]; this
/// widget is the look.
///
/// A menu at a point (UI SDK's context menu) is [GlazeContextMenu] or
/// [showGlazeMenuAt].
///
/// Left out against UI SDK: pending (Promise) actions, the pointer's safe triangle into a submenu (the [delay] covers a
/// diagonal move), the sheet presentation and bound shortcuts.
class GlazeMenu extends StatelessWidget {
  const GlazeMenu({
    super.key,
    this.open,
    this.defaultOpen = false,
    required this.trigger,
    required this.items,
    this.side = GlazeSide.bottom,
    this.align = GlazeAlign.start,
    this.sideOffset = 6,
    this.alignOffset = 0,
    this.loop = true,
    this.delay = const Duration(milliseconds: 100),
    this.onOpenChange,
  });

  /// The open state (UI SDK `open`), controlled: read, never written.
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// Builds the trigger, usually a `GlazeButton` with
  /// `onPressed: t.toggle`, `focusNode: t.focusNode`, `active: t.open`.
  final Widget Function(BuildContext context, GlazeMenuTrigger trigger) trigger;

  /// The rows. What changes at runtime goes through the entries' signals and
  /// readables; a new list (of new entries) is new configuration.
  final List<GlazeMenuEntry> items;

  final GlazeSide side;
  final GlazeAlign align;

  /// Glaze default 6 (`defaultSideOffset` in the web menu).
  final double sideOffset;
  final double alignOffset;

  /// Arrows wrap at the ends (UI SDK `loop`).
  final bool loop;

  /// The pointer's rest on a submenu's row before it opens (UI SDK `delay`).
  final Duration delay;

  /// Asked before the user opens or closes the menu.
  final GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange;

  @override
  Widget build(BuildContext context) {
    final layout = _layoutOf(items);
    return RawMenu(
      rows: layout.rows,
      open: open,
      defaultOpen: defaultOpen,
      onOpenChange: onOpenChange,
      loop: loop,
      delay: delay,
      side: side,
      align: align,
      sideOffset: sideOffset,
      alignOffset: alignOffset,
      triggerBuilder: (context, t) => trigger(context, GlazeMenuTrigger._(t)),
      contentBuilder: (context, list) {
        final node = list.submenu;
        return _MenuContent(list: list, layout: node == null ? layout : node.data! as _Layout);
      },
    );
  }
}

/// A menu at a point: the rows of a [GlazeMenu] opened where the pointer
/// is, with no trigger. Shared by [GlazeContextMenu] and [showGlazeMenuAt].
Widget _menuAtPoint({
  required List<GlazeMenuEntry> items,
  required Widget Function(BuildContext context, RawMenuTrigger trigger) anchor,
  bool defaultOpen = false,
  FocusNode? returnFocus,
  VoidCallback? onExited,
  GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange,
  String? semanticLabel,
}) {
  final layout = _layoutOf(items);
  return RawMenu(
    rows: layout.rows,
    defaultOpen: defaultOpen,
    onOpenChange: onOpenChange,
    // Below and after the point, flipping and shifting to stay on screen.
    side: GlazeSide.bottom,
    align: GlazeAlign.start,
    sideOffset: 2,
    matchAnchorWidth: false,
    semanticLabel: semanticLabel,
    returnFocus: returnFocus,
    onExited: onExited,
    triggerBuilder: anchor,
    contentBuilder: (context, list) {
      final node = list.submenu;
      return _MenuContent(list: list, layout: node == null ? layout : node.data! as _Layout);
    },
  );
}

/// A context menu (UI SDK `ContextMenu`): a secondary click (right click,
/// two-finger click) on [child] opens [items] at the pointer, the menu's
/// look, keys and typeahead as [GlazeMenu]. The menu opens below and after
/// the point, flipping to stay on screen; focus moves into it, Escape or a
/// press outside closes it, and focus returns to what had it. Another
/// secondary click moves it to the new point.
///
/// [child] lays out exactly as without the menu. Left out against UI SDK:
/// a long press (touch) and the keyboard's context-menu key.
class GlazeContextMenu extends StatefulWidget {
  const GlazeContextMenu({
    super.key,
    required this.items,
    required this.child,
    this.disabled = false,
    this.onOpenChange,
    this.semanticLabel,
  });

  /// The rows (see [GlazeMenu.items]).
  final List<GlazeMenuEntry> items;

  /// The region a secondary click opens the menu on.
  final Widget child;

  /// Secondary clicks pass through.
  final bool disabled;

  /// Asked before the menu opens or closes; may cancel or override.
  final GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange;

  /// The menu's accessible name.
  final String? semanticLabel;

  @override
  State<GlazeContextMenu> createState() => _GlazeContextMenuState();
}

class _GlazeContextMenuState extends State<GlazeContextMenu> {
  Offset _at = Offset.zero;
  FocusNode? _opener;
  RawMenuTrigger? _trigger;

  void _down(PointerDownEvent e) {
    if (widget.disabled || e.buttons & kSecondaryMouseButton == 0) return;
    final trigger = _trigger;
    if (trigger == null) return;
    final focus = FocusManager.instance.primaryFocus;
    setState(() {
      _at = e.localPosition;
      // Opened again while open, focus is in the menu: keep the first opener.
      if (!trigger.open.peek()) _opener = focus;
    });
    if (!trigger.open.peek()) {
      trigger.controller.requestOpen(true, reason: MenuOpenReason.triggerPress, source: ChangeSource.mouse);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Listener(
      onPointerDown: _down,
      child: Stack(
        fit: StackFit.passthrough,
        clipBehavior: Clip.none,
        children: [
          widget.child,
          Positioned(
            left: _at.dx,
            top: _at.dy,
            child: _menuAtPoint(
              items: widget.items,
              returnFocus: _opener,
              onOpenChange: widget.onOpenChange,
              semanticLabel: widget.semanticLabel,
              anchor: (context, t) {
                _trigger = t;
                return const SizedBox.shrink();
              },
            ),
          ),
        ],
      ),
    );
  }
}

/// Opens [items] as a menu at [position] (global coordinates; a pointer
/// event's `position`) without owning a trigger: inserts it in the nearest
/// [Overlay] and completes when it has closed and left. Focus returns to what
/// had it. The look and behavior are [GlazeContextMenu]'s. The theme is read
/// once, at the call.
Future<void> showGlazeMenuAt(
  BuildContext context,
  Offset position, {
  required List<GlazeMenuEntry> items,
  String? semanticLabel,
}) {
  final done = Completer<void>();
  final overlay = Overlay.of(context);
  final box = overlay.context.findRenderObject()! as RenderBox;
  final at = box.globalToLocal(position);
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
          child: Stack(
            children: [
              Positioned(
                left: at.dx,
                top: at.dy,
                child: _menuAtPoint(
                  items: items,
                  defaultOpen: true,
                  returnFocus: previousFocus,
                  semanticLabel: semanticLabel,
                  anchor: (context, _) => const SizedBox.shrink(),
                  onExited: () {
                    if (!done.isCompleted) done.complete();
                    entry
                      ..remove()
                      ..dispose();
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
  overlay.insert(entry);
  return done.future;
}

// ---------------------------------------------------------------------------
// Entries as behavior rows plus layout

/// One level: the behavior's rows and the layout around them (row indices,
/// group labels, separators), made once per entries list.
final class _Layout {
  _Layout(this.rows, this.slots);
  final List<MenuNode> rows;

  /// An `int` row index, a [GlazeMenuGroupLabel] or a [GlazeMenuSeparator].
  final List<Object> slots;
}

final _layouts = Expando<_Layout>('GlazeMenu.layout');

_Layout _layoutOf(List<GlazeMenuEntry> entries) => _layouts[entries] ??= _build(entries);

_Layout _build(List<GlazeMenuEntry> entries) {
  final rows = <MenuNode>[];
  final slots = <Object>[];
  void row(MenuNode n) {
    slots.add(rows.length);
    rows.add(n);
  }

  for (final e in entries) {
    switch (e) {
      case GlazeMenuItem():
        row(
          MenuActionNode(
            label: e.label,
            disabled: e.disabled,
            closeOnSelect: e.closeOnSelect,
            onSelect: e.onSelect,
            data: e,
          ),
        );
      case GlazeMenuCheckboxItem():
        row(
          MenuCheckboxNode(
            label: e.label,
            checked: e.checked,
            onCheckedChange: e.onCheckedChange,
            disabled: e.disabled,
            closeOnSelect: e.closeOnSelect,
            data: e,
          ),
        );
      case GlazeMenuRadioGroup():
        if (e.label != null) slots.add(GlazeMenuGroupLabel(e.label!));
        e.toNodes().forEach(row);
      case GlazeMenuSubmenu():
        final inner = _layoutOf(e.items);
        row(
          MenuSubmenuNode(
            label: e.label,
            rows: inner.rows,
            open: e.open,
            defaultOpen: e.defaultOpen,
            onOpenChange: e.onOpenChange,
            disabled: e.disabled,
            data: _SubmenuData(e, inner),
          ),
        );
      case GlazeMenuSeparator():
        slots.add(e);
      case GlazeMenuGroupLabel():
        slots.add(e);
    }
  }
  return _Layout(rows, slots);
}

/// A submenu row's data: its entry for the look, its layout for its level.
final class _SubmenuData extends _Layout {
  _SubmenuData(this.entry, _Layout inner) : super(inner.rows, inner.slots);
  final GlazeMenuSubmenu entry;
}

// ---------------------------------------------------------------------------
// One level's look

class _MenuContent extends StatelessWidget {
  const _MenuContent({required this.list, required this.layout});
  final RawMenuList list;
  final _Layout layout;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final rows = layout.rows;
    final children = <Widget>[
      for (final slot in layout.slots)
        switch (slot) {
          int() => _MenuRow(key: ObjectKey(rows[slot]), list: list, index: slot),
          GlazeMenuGroupLabel() => _GroupLabel(slot.label),
          _ => const _SeparatorLine(),
        },
    ];
    final menuColumn = IntrinsicWidth(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: children),
    );
    return GlazeSurface(
      raise: 2,
      shadow: 3,
      radius: t.shape.menuContainer,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 160, maxWidth: 320),
        child: SingleChildScrollView(
          child: GlazeFluidHover(
            highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.menuItem),
            // A fresh pointer session fades in at the row it enters (web menu:
            // no `from`), never at the checked row.
            child: Padding(padding: const EdgeInsets.all(4), child: menuColumn),
          ),
        ),
      ),
    );
  }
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
      child: Text(text, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
    );
  }
}

/// `separator`: a 1px line (border at 60%), 4px above and below, bleeding 4px
/// past the list's padding on both sides.
class _SeparatorLine extends StatelessWidget {
  const _SeparatorLine();

  @override
  Widget build(BuildContext context) {
    final c = GlazeTheme.of(context).colors.border;
    return SizedBox(
      height: 9,
      child: CustomPaint(painter: _LinePainter(c.withValues(alpha: c.a * 0.6))),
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

class _MenuRow extends StatelessWidget {
  const _MenuRow({super.key, required this.list, required this.index});
  final RawMenuList list;
  final int index;

  @override
  Widget build(BuildContext context) {
    final fluid = GlazeFluidScope.maybeOf(context);
    final node = list.controller.rowsNow[index];
    // A row's disabled state may change: the fluid item follows it.
    return Reactive(
      builder: (context) => GlazeFluidItem(
        index: index,
        disabled: node.disabled?.value ?? false,
        child: RawMenuItem(
          list: list,
          index: index,
          onFocusChange: (focused) {
            if (focused) fluid?.setActive(index);
          },
          builder: (context, s, item) => _RowLook(item: item, interaction: s),
        ),
      ),
    );
  }
}

/// A row's look data, from its entry.
final class _Look {
  _Look(MenuNode node)
    : label = node.label,
      disabled = node.disabled,
      tick = switch (node) {
        MenuCheckboxNode() || MenuRadioNode() => true,
        _ => false,
      },
      submenu = node is MenuSubmenuNode,
      icon = switch (node.data) {
        final GlazeMenuItem e => e.icon,
        final GlazeMenuCheckboxItem e => e.icon,
        final GlazeMenuRadioOption<Object?> e => e.icon,
        final _SubmenuData d => d.entry.icon,
        _ => null,
      },
      leading = switch (node.data) {
        final GlazeMenuItem e => e.leading,
        final GlazeMenuCheckboxItem e => e.leading,
        final GlazeMenuRadioOption<Object?> e => e.leading,
        _ => null,
      },
      description = switch (node.data) {
        final GlazeMenuItem e => e.description,
        final GlazeMenuCheckboxItem e => e.description,
        final GlazeMenuRadioOption<Object?> e => e.description,
        final _SubmenuData d => d.entry.description,
        _ => null,
      },
      shortcut = switch (node.data) {
        final GlazeMenuItem e => e.shortcut,
        final GlazeMenuCheckboxItem e => e.shortcut,
        _ => null,
      },
      destructive = node.data is GlazeMenuItem && (node.data! as GlazeMenuItem).destructive;

  final String label;
  final Readable<bool>? disabled;
  final bool tick;
  final bool submenu;
  final GlazeIconData? icon;
  final GlazeListboxSlotBuilder? leading;
  final String? description;
  final String? shortcut;
  final bool destructive;
}

class _RowLook extends StatefulWidget {
  const _RowLook({required this.item, required this.interaction});
  final RawMenuItemState item;
  final GlazeInteraction interaction;

  @override
  State<_RowLook> createState() => _RowLookState();
}

class _RowLookState extends State<_RowLook> with TickerProviderStateMixin, ReactiveState<_RowLook> {
  late final _Look _row = _Look(widget.item.node);
  late final bool _checkedAtMount = widget.item.checked?.peek() ?? false;
  late final GlazeMotion<double> _lit = motionDouble(_checkedAtMount ? 1 : 0, name: 'menu.row.lit');
  late final Computed<bool> _litNow = computed(() => _lit.value.value > 0.5, name: 'menu.row.litNow');
  late final GlazeMotion<double> _fill = motionDouble(_checkedAtMount ? 1 : 0, name: 'menu.row.fill');
  late final GlazeMotion<double> _tick = motionDouble(_checkedAtMount ? 1 : 0, name: 'menu.row.tick');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _lit.value.value, name: 'menu.row.stroke');
  GlazeFluidHoverState? _fluid;
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    final checked = widget.item.checked;
    if (checked != null) {
      watch(() => checked.value, (on, _, _) {
        _fill.animateTo(on ? 1 : 0, GlazeTransition.fade, reduced: _reduced);
        _tick.animateTo(
          on ? 1 : 0,
          on
              ? const GlazeTransition.tween(Duration(milliseconds: 80), Curves.easeOut)
              : const GlazeTransition.tween(Duration(milliseconds: 40), Curves.easeIn),
          reduced: _reduced,
        );
      });
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    final fluid = GlazeFluidScope.maybeOf(context);
    if (fluid != null && _fluid == null) {
      _fluid = fluid;
      final index = widget.item.index;
      // An open submenu keeps its row lit.
      final open = widget.item.submenuOpen;
      // A checked row stays lit: its label and glyph take the foreground.
      final checked = widget.item.checked;
      watch(() => fluid.lit.value == index || (open?.value ?? false) || (checked?.value ?? false), (on, _, _) {
        _lit.animateTo(on ? 1 : 0, GlazeTransition.fade, reduced: _reduced);
      });
    }
  }

  @override
  void dispose() {
    _lit.dispose();
    _fill.dispose();
    _tick.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => _body(context, GlazeTheme.of(context), widget.interaction);

  Color _ink(GlazeThemeData t) => _row.destructive ? t.danger.text : t.colors.foreground;

  Widget _body(BuildContext context, GlazeThemeData t, GlazeInteraction s) {
    final r = _row;
    final size = t.size;
    Color label() => Color.lerp(r.destructive ? t.danger.text : t.colors.mutedForeground, _ink(t), _lit.value.value)!;

    Widget content = Row(
      spacing: size.gap,
      children: [
        if (r.icon != null)
          Reactive(
            builder: (context) => GlazeIcon(r.icon!, size: size.icon, color: label(), strokeWidthOf: _stroke),
          )
        else if (r.leading != null)
          _Toned(tone: label, size: size.icon, child: r.leading!(context, _litNow)),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Reactive(
                builder: (context) => Text(
                  r.label,
                  maxLines: 1,
                  softWrap: false,
                  overflow: TextOverflow.ellipsis,
                  style: t.text.control.copyWith(color: label()),
                ),
              ),
              if (r.description != null)
                Text(r.description!, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
            ],
          ),
        ),
        if (r.shortcut != null)
          Padding(padding: const EdgeInsetsDirectional.only(start: 8), child: _Keycaps(r.shortcut!)),
        if (r.tick)
          SizedBox.square(
            dimension: size.icon,
            child: ReactivePaint(
              painter: _TickPainter(progress: _tick.value, color: t.colors.foreground),
            ),
          ),
        if (r.submenu)
          Reactive(
            builder: (context) => GlazeIcon(
              Directionality.of(context) == TextDirection.rtl ? iconChevronLeft : iconChevronRight,
              size: size.icon,
              color: label(),
              strokeWidthOf: _stroke,
            ),
          ),
      ],
    );
    content = Padding(
      padding: EdgeInsets.symmetric(horizontal: size.itemPx, vertical: 6),
      child: content,
    );
    content = ConstrainedBox(
      constraints: BoxConstraints(minHeight: size.control),
      child: content,
    );
    content = ReactivePaint(
      painter: _RowPainter(
        fill: _fill.value,
        fillColor: t.colors.active,
        lit: _lit.value,
        destructive: r.destructive ? t.danger.soft : null,
        focusRing: t.brand.focusRing,
        radius: t.shape.menuItem,
        focusVisible: s.focusVisible,
      ),
      child: content,
    );
    return Reactive(
      builder: (context) => Opacity(opacity: (r.disabled?.value ?? false) ? 0.5 : 1, child: content),
    );
  }
}

/// The row's own paint over the list's fluid highlight: a destructive row's
/// danger tint and the keyboard ring (`inset 0 0 0 1px brand.focusRing` when
/// the row is highlighted by the keyboard).
class _RowPainter extends ReactivePainter {
  _RowPainter({
    required this.fill,
    required this.fillColor,
    required this.lit,
    required this.destructive,
    required this.focusRing,
    required this.radius,
    required this.focusVisible,
  });
  final Readable<double> fill;
  final Color fillColor;
  final Readable<double> lit;
  final Color? destructive;
  final Color focusRing;
  final double radius;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    final f = fill.value;
    if (f > 0) canvas.drawRRect(box, Paint()..color = fillColor.withValues(alpha: fillColor.a * f));
    final d = destructive;
    if (d != null) {
      final v = lit.value;
      if (v > 0) canvas.drawRRect(box, Paint()..color = d.withValues(alpha: d.a * v));
    }
    if (focusVisible.value) paintInnerRing(canvas, box, focusRing);
  }
}

/// The tick of a checkbox or radio row (`check` / `checkPath`): draws in over
/// 80ms ease-out, out over 40ms ease-in.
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

/// A slot in the row's live tone (the listbox's): only the text and icons
/// inside rebuild through the fade, not the slot's own widgets.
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
          child: SizedBox.square(
            dimension: size,
            // Sized by its content, centered on the icon axis (FF's 20px tile in
            // the 16px slot): it may be larger than the slot without moving the label.
            child: OverflowBox(
              minWidth: 0,
              maxWidth: double.infinity,
              minHeight: 0,
              maxHeight: double.infinity,
              child: child,
            ),
          ),
        ),
      );
    },
  );
}

/// `shortcut` / `shortcutKey`: FF's keycaps, one per character, tinted with
/// the hover fill (`src/styles/kbd.stylex.ts`).
class _Keycaps extends StatelessWidget {
  const _Keycaps(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 2,
      children: [
        for (final ch in text.characters)
          Container(
            constraints: BoxConstraints(minWidth: t.size.commandCapSize, minHeight: t.size.commandCapSize),
            padding: const EdgeInsets.symmetric(horizontal: 4),
            alignment: Alignment.center,
            decoration: BoxDecoration(color: t.colors.hover, borderRadius: BorderRadius.circular(t.shape.kbd)),
            child: Text(ch, style: t.text.footnote.copyWith(color: t.colors.mutedForeground)),
          ),
      ],
    );
  }
}
