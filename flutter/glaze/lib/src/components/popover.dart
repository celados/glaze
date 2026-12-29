import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';

import '../behavior/change.dart';
import '../behavior/popover.dart';

import '../foundation/placement.dart';
import '../raw/popover.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import 'button.dart';

/// What a [GlazePopover] hands its trigger builder (the same contract as
/// `GlazeMenuTrigger`).
class GlazePopoverTrigger {
  GlazePopoverTrigger._(this._trigger);
  final RawPopoverTrigger _trigger;

  /// The popover's open state (reactive): give it to the button as `active`.
  Readable<bool> get open => _trigger.open;

  /// Give it to the trigger button's `focusNode`: focus returns to it when the
  /// popover closes.
  FocusNode get focusNode => _trigger.focusNode;

  /// Asks to open or close (through `onOpenChange`, reason `triggerPress`):
  /// the trigger's `onPressed`.
  void toggle() => _trigger.toggle();
}

/// What [GlazePopover.of] gives the widgets inside the content.
class GlazePopoverHandle {
  GlazePopoverHandle._(this._scope);
  final RawPopoverScope _scope;

  /// The popover's open state (reactive).
  Readable<bool> get open => _scope.open;

  /// Closes the popover (UI SDK `PopoverClose`, through `onOpenChange`,
  /// reason `closePress`); focus returns to the trigger.
  void close() => _scope.close();
}

class _PopoverScope extends InheritedWidget {
  const _PopoverScope({required this.handle, required super.child});
  final GlazePopoverHandle handle;

  @override
  bool updateShouldNotify(_PopoverScope old) => !identical(old.handle, handle);
}

/// The Fluid popover (web `src/components/popover.tsx` over UI SDK's Popover,
/// docs `components/popover.md`): a small task or detail panel beside its
/// trigger.
///
/// **Look** (`src/stylex/popover.ts`): a raised panel two levels above where it
/// opens (level-3 shadow, `shape.container`), 12px of padding, at most 320px
/// wide (or exactly [width]), its body scrolling when the space runs out. The
/// [title] is `size.text` semibold, the [description] the same size in
/// `mutedForeground`, 4px apart; the [content] follows. Enter and exit are the
/// shared popup motion ([RawPopup]).
///
/// **Behavior** (UI SDK): the trigger toggles it; focus moves to the first
/// focusable widget inside the content (or the panel itself when there is
/// none), Tab cycles within it, Escape and a press outside dismiss, and focus
/// returns to the trigger when it closes. The panel is a dialog named by
/// [title] (or [semanticLabel]); the trigger reports its expanded state. A
/// [modal] popover also blocks the page below with a transparent barrier.
///
/// Left out against UI SDK: the arrow, hover and focus openings, `dismissible`
/// false and `onDismissAttempt`, the sheet presentation and triggers outside
/// the popover.
class GlazePopover extends StatelessWidget {
  const GlazePopover({
    super.key,
    required this.trigger,
    required this.content,
    this.title,
    this.description,
    this.open,
    this.defaultOpen = false,
    this.side = GlazeSide.bottom,
    this.align = GlazeAlign.center,
    this.sideOffset = 6,
    this.alignOffset = 0,
    this.width,
    this.showClose = false,
    this.modal = false,
    this.onOpenChange,
    this.semanticLabel,
  });

  /// Builds the trigger, usually a `GlazeButton` with `onPressed: t.toggle`,
  /// `focusNode: t.focusNode`, `active: t.open`.
  final Widget Function(BuildContext context, GlazePopoverTrigger trigger) trigger;

  /// The free-form body, under the title and description. Widgets in it reach
  /// the popover through [GlazePopover.of] (or [GlazePopoverClose]).
  final WidgetBuilder content;

  /// The heading, drawn by Glaze (`PopoverTitle`); names the dialog.
  final String? title;

  /// Context under the title (`PopoverDescription`).
  final String? description;

  /// The open state (UI SDK `open`), controlled: read, never written. The
  /// popover asks [onOpenChange] for a change and the app writes its own
  /// source there (`open: s, onOpenChange: (v, _) => s.value = v`). Omitted,
  /// the popover keeps its own, starting at [defaultOpen].
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;
  final GlazeSide side;
  final GlazeAlign align;

  /// Glaze default 6, like the menu.
  final double sideOffset;
  final double alignOffset;

  /// An exact panel width; omitted, the panel is as wide as its content, up to
  /// 320.
  final double? width;

  /// A close button at the end of the title row (`PopoverClose` as an icon
  /// button).
  final bool showClose;

  /// Block the page below while open.
  final bool modal;

  /// Asked before the user opens or closes the popover (trigger, Escape, an
  /// outside press, a close part, back); may cancel or override.
  final GlazeChangeCallback<bool, PopoverOpenReason>? onOpenChange;

  /// The dialog's name when there is no [title].
  final String? semanticLabel;

  /// The nearest popover's handle, for widgets inside its content.
  static GlazePopoverHandle of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<_PopoverScope>();
    assert(scope != null, 'GlazePopover.of called outside a popover content.');
    return scope!.handle;
  }

  @override
  Widget build(BuildContext context) => RawPopover(
    open: open,
    defaultOpen: defaultOpen,
    onOpenChange: onOpenChange,
    side: side,
    align: align,
    sideOffset: sideOffset,
    alignOffset: alignOffset,
    modal: modal,
    semanticLabel: title ?? semanticLabel,
    triggerBuilder: (context, t) => trigger(context, GlazePopoverTrigger._(t)),
    contentBuilder: (context, scope) => _PopoverPanel(handle: GlazePopoverHandle._(scope), popover: this),
  );
}

class _PopoverPanel extends StatelessWidget {
  const _PopoverPanel({required this.handle, required this.popover});
  final GlazePopoverHandle handle;
  final GlazePopover popover;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final p = popover;
    final title = p.title;
    final head = <Widget>[
      if (title != null || p.showClose)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: title == null
                  ? const SizedBox.shrink()
                  : Semantics(header: true, child: Text(title, style: t.text.control.weight(GlazeWeight.semibold))),
            ),
            if (p.showClose)
              // The glyph button is taller than a text line: it overflows the
              // row's height instead of growing it.
              Padding(
                padding: const EdgeInsets.only(left: 8),
                child: SizedBox(
                  width: 28,
                  height: t.text.control.height! * t.text.control.fontSize!,
                  child: OverflowBox(
                    maxWidth: 36,
                    maxHeight: 36,
                    child: GlazeButton.icon(icon: iconX, semanticLabel: 'Close', onPressed: handle.close),
                  ),
                ),
              ),
          ],
        ),
      if (p.description != null) Text(p.description!, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
    ];
    Widget body = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 4,
      children: [
        ...head,
        Builder(builder: p.content),
      ],
    );
    body = p.width != null ? SizedBox(width: p.width, child: body) : IntrinsicWidth(child: body);
    return _PopoverScope(
      handle: handle,
      child: GlazeSurface(
        raise: 2,
        shadow: 3,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 320),
          child: DefaultTextStyle(
            style: t.text.control,
            child: SingleChildScrollView(
              child: Padding(padding: const EdgeInsets.all(12), child: body),
            ),
          ),
        ),
      ),
    );
  }
}

/// A button that closes the popover it sits in (UI SDK `PopoverClose`), drawn
/// as a [GlazeButton] from data.
class GlazePopoverClose extends StatelessWidget {
  const GlazePopoverClose({
    super.key,
    required this.label,
    this.variant = GlazeButtonVariant.tertiary,
    this.leadingIcon,
    this.onPressed,
  });

  final String label;
  final GlazeButtonVariant variant;
  final GlazeIconData? leadingIcon;

  /// Runs before the popover closes.
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final handle = GlazePopover.of(context);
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
