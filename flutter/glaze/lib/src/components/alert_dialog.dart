import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/alert_dialog.dart';
import '../behavior/change.dart';
import '../foundation/surface.dart';
import '../raw/alert_dialog.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../icons/icon.dart';
import 'button.dart';

/// What a [GlazeAlertDialog] hands its trigger builder (the same contract as
/// `GlazePopoverTrigger`).
class GlazeAlertDialogTrigger {
  GlazeAlertDialogTrigger._(this._trigger);
  final RawAlertDialogTrigger _trigger;

  /// The dialog's open state (reactive).
  Readable<bool> get open => _trigger.open;

  /// Give it to the trigger button's `focusNode`: focus returns to it when the
  /// dialog closes.
  FocusNode get focusNode => _trigger.focusNode;

  /// Asks to open the dialog (through `onOpenChange`, reason `triggerPress`):
  /// the trigger's `onPressed`.
  void toggle() => _trigger.toggle();
}

/// The Fluid alert dialog (web `src/components/alert-dialog.tsx` over UI SDK's
/// AlertDialog, docs `components/alert-dialog.md`): a question that needs an
/// answer before an action continues.
///
/// **Look** (`src/stylex/dialog.ts`): a scrim over the whole window and a
/// centered panel, 400px wide (at most the viewport less 16px a side), raised
/// four levels above where it opens (level-4 shadow, `shape.panel`), with a
/// 24px padded body at 16px gaps: the [title] (`size.title`, semibold), the
/// [description] (`size.text` in `mutedForeground`, 4px under the title), the
/// optional [content], then the answers, end-aligned 8px apart. Enter and exit
/// are the `slow` tier: a fade and a scale from 0.97 in place on the enter
/// spring, out on the exit tween; the scrim fades with it. Reduced motion keeps
/// the fade and drops the scale.
///
/// **Behavior** (UI SDK): always modal, the page below takes no input. Focus
/// moves to Cancel (the least destructive answer) on open, Tab stays inside,
/// Escape cancels and a press outside does not close it. Focus returns to the
/// trigger. The panel is an alert dialog named by [title].
///
/// While [busy] is true, confirm shows its spinner and Cancel, Escape and back
/// do nothing (UI SDK's pending `action`). Confirm calls [onConfirm] and then
/// asks to close (reason `action`), unless [busy] became true by then: the
/// owner closes the dialog (`open.value = false`) when its work is done.
/// Every close a user makes asks [onOpenChange] first (Cancel `closePress`,
/// Escape `escapeKey`, back `back`); behavior is [AlertDialogController] on
/// [RawAlertDialog], this widget is the look.
///
/// While [confirmDisabledReason] says why, confirm is disabled (still
/// focusable, the reason in its label) and the reason sits right-aligned
/// above the answers. A [secondaryAction] is a third answer between Cancel
/// and confirm (another way out: "Sign out anyway"); it closes like confirm.
///
/// **Without a [trigger]** the app owns [open] and mounts the dialog where it
/// likes (a host at the window's root); it shows in the nearest [Overlay]
/// while open and focus returns to [returnFocus], else to what had focus when
/// it opened.
///
/// Left out against UI SDK: a controller and `confirm()` queueing (see
/// [showGlazeAlertDialog]), nested stacks, `dismissible` / `onDismissAttempt`
/// and `pendingAnnouncement`.
class GlazeAlertDialog extends StatelessWidget {
  const GlazeAlertDialog({
    super.key,
    this.trigger,
    required this.title,
    required this.confirmLabel,
    this.description,
    this.cancelLabel = 'Cancel',
    this.destructive = false,
    this.open,
    this.defaultOpen = false,
    this.busy,
    this.confirmDisabledReason,
    this.secondaryAction,
    this.onConfirm,
    this.onOpenChange,
    this.content,
    this.returnFocus,
  });

  /// Builds the trigger, usually a `GlazeButton` with `onPressed: t.toggle`,
  /// `focusNode: t.focusNode`. Null: controlled through [open], no trigger.
  final Widget Function(BuildContext context, GlazeAlertDialogTrigger trigger)? trigger;

  /// The question; names the dialog.
  final String title;

  /// What agreeing does.
  final String? description;

  /// The agreeing answer's label.
  final String confirmLabel;

  /// The dismissing answer's label.
  final String cancelLabel;

  /// Styles confirm as the destructive variant.
  final bool destructive;

  /// The open state, controlled: read, never written. The app writes its own
  /// source in [onOpenChange]. Omitted, the dialog keeps its own, starting at
  /// [defaultOpen].
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// Confirm is pending: its spinner shows, Cancel and Escape are blocked.
  final Readable<bool>? busy;

  /// Why confirm cannot run now ("Connect to the internet first"); non-null
  /// disables it and shows the reason above the answers.
  final Readable<String?>? confirmDisabledReason;

  /// A third answer, between Cancel and confirm.
  final GlazeDialogAction? secondaryAction;

  /// Where focus returns on close. Default: the trigger, or without one what
  /// had focus when the dialog opened.
  final FocusNode? returnFocus;

  /// Runs when confirm is pressed, before the dialog closes.
  final VoidCallback? onConfirm;

  /// Asked before the user opens or closes the dialog; may cancel or
  /// override.
  final GlazeChangeCallback<bool, AlertDialogOpenReason>? onOpenChange;

  /// An extra body between the description and the answers.
  final WidgetBuilder? content;

  @override
  Widget build(BuildContext context) {
    final trigger = this.trigger;
    return RawAlertDialog(
      open: open,
      defaultOpen: defaultOpen,
      onOpenChange: onOpenChange,
      busy: busy,
      confirmDisabledReason: confirmDisabledReason,
      onConfirm: onConfirm,
      semanticLabel: title,
      returnFocus: returnFocus,
      // Without a trigger the portal still owns the layer: an empty anchor.
      triggerBuilder: trigger == null
          ? (_, _) => const SizedBox.shrink()
          : (context, t) => trigger(context, GlazeAlertDialogTrigger._(t)),
      builder: (context, scope) => _AlertDialogLook(
        scope: scope,
        busy: busy,
        title: title,
        description: description,
        confirmLabel: confirmLabel,
        cancelLabel: cancelLabel,
        destructive: destructive,
        secondaryAction: secondaryAction,
        content: content,
      ),
    );
  }
}

/// An answer in a dialog's row besides Cancel and confirm.
final class GlazeDialogAction {
  const GlazeDialogAction({required this.label, required this.onPressed, this.destructive = false});

  final String label;

  /// Runs before the dialog closes (it stays open when this made it busy).
  final VoidCallback onPressed;

  /// Styled as the destructive variant; otherwise secondary.
  final bool destructive;
}

/// Asks a question without owning a trigger (UI SDK's `confirm()`): shows an
/// alert dialog in the nearest [Overlay] and resolves `true` when confirm is
/// pressed, `false` for Cancel or Escape. Focus returns to what had it.
Future<bool> showGlazeAlertDialog(
  BuildContext context, {
  required String title,
  required String confirmLabel,
  String? description,
  String cancelLabel = 'Cancel',
  bool destructive = false,
}) {
  final result = Completer<bool>();
  final overlay = Overlay.of(context);
  final theme = GlazeTheme.of(context);
  final level = GlazeElevation.of(context);
  final directionality = Directionality.of(context);
  final previousFocus = FocusManager.instance.primaryFocus;
  late final OverlayEntry entry;
  // The dialog's owner is built inside the entry: its configuration's readers
  // are in its own subtree.
  entry = OverlayEntry(
    builder: (context) => Directionality(
      textDirection: directionality,
      child: GlazeTheme(
        data: theme,
        child: GlazeElevation(
          level: level,
          child: RawAlertDialog(
            semanticLabel: title,
            returnFocus: previousFocus,
            onConfirm: () {
              if (!result.isCompleted) result.complete(true);
            },
            onCancel: () {
              if (!result.isCompleted) result.complete(false);
            },
            onExited: () {
              if (!result.isCompleted) result.complete(false);
              entry
                ..remove()
                ..dispose();
            },
            builder: (context, scope) => _AlertDialogLook(
              scope: scope,
              title: title,
              description: description,
              confirmLabel: confirmLabel,
              cancelLabel: cancelLabel,
              destructive: destructive,
            ),
          ),
        ),
      ),
    ),
  );
  overlay.insert(entry);
  return result.future;
}

/// The layer's look: the scrim and the centered panel, from the raw
/// dialog's scope. Presence moves on the composite layer: no rebuild per
/// frame.
class _AlertDialogLook extends StatefulWidget {
  const _AlertDialogLook({
    required this.scope,
    this.busy,
    required this.title,
    required this.confirmLabel,
    required this.cancelLabel,
    required this.destructive,
    this.description,
    this.secondaryAction,
    this.content,
  });

  final RawAlertDialogScope scope;
  final Readable<bool>? busy;
  final String title;
  final String? description;
  final String confirmLabel;
  final String cancelLabel;
  final bool destructive;
  final GlazeDialogAction? secondaryAction;
  final WidgetBuilder? content;

  @override
  State<_AlertDialogLook> createState() => _AlertDialogLookState();
}

class _AlertDialogLookState extends State<_AlertDialogLook> {
  RawAlertDialogScope get scope => widget.scope;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final w = widget;
    final description = w.description;
    final content = w.content;
    final secondary = w.secondaryAction;
    return _DialogFrame(
      scope: scope,
      width: t.size.dialogSm,
      children: [
        _Heading(title: w.title, description: description),
        if (content != null) Builder(builder: content),
        // The reason, when confirm cannot run, sits above the answers.
        Reactive(
          builder: (context) {
            final reason = scope.busy.value ? null : scope.confirmDisabledReason.value;
            return Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 8,
              children: [
                if (reason != null)
                  Text(
                    reason,
                    textAlign: TextAlign.end,
                    style: t.text.caption.copyWith(color: t.colors.mutedForeground),
                  ),
                Row(
                  key: const ValueKey('answers'),
                  mainAxisAlignment: MainAxisAlignment.end,
                  spacing: 8,
                  children: [
                    GlazeButton(
                      label: w.cancelLabel,
                      variant: GlazeButtonVariant.secondary,
                      focusNode: scope.cancelFocus,
                      disabled: scope.busy,
                      focusableWhenDisabled: true,
                      onPressed: scope.cancel,
                    ),
                    if (secondary != null)
                      GlazeButton(
                        label: secondary.label,
                        variant: secondary.destructive ? GlazeButtonVariant.destructive : GlazeButtonVariant.secondary,
                        disabled: scope.busy,
                        focusableWhenDisabled: true,
                        onPressed: () => scope.answer(secondary.onPressed),
                      ),
                    GlazeButton(
                      label: w.confirmLabel,
                      semanticLabel: reason == null ? null : '${w.confirmLabel}, $reason',
                      variant: w.destructive ? GlazeButtonVariant.destructive : GlazeButtonVariant.primary,
                      loading: w.busy,
                      disabled: scope.confirmDisabled,
                      focusableWhenDisabled: true,
                      onPressed: scope.confirm,
                    ),
                  ],
                ),
              ],
            );
          },
        ),
      ],
    );
  }
}

/// A modal dialog with free content (UI SDK Dialog): a title, an optional
/// description, a body and a footer row, for what is not a yes / no question
/// (a paywall, a one-time code, a recovery key). Use [GlazeAlertDialog] for a
/// question.
///
/// **Look**: [GlazeAlertDialog]'s scrim, panel, padding and motion, [width]
/// wide (default `size.dialogLg`; at most the window less 16px a side) and at
/// most [maxHeight] tall: the body scrolls between the heading and the
/// [footer], which is end-aligned. [showClose] puts a close glyph in the
/// heading.
///
/// **Behavior**: modal, Tab stays inside, focus moves to the first control
/// inside on open and returns on close (to the trigger, [returnFocus], or what
/// had focus). Escape and back close it unless [dismissible] is false (then
/// only the owner does: a dialog that must be answered). Every user close asks
/// [onOpenChange] first (close glyph `closePress`, Escape `escapeKey`, back
/// `back`). Close it from inside with [GlazeDialog.of].
///
/// Without a [trigger] the app owns [open] and mounts the dialog where it
/// likes; it shows in the nearest [Overlay] while open.
class GlazeDialog extends StatelessWidget {
  const GlazeDialog({
    super.key,
    this.trigger,
    required this.title,
    required this.content,
    this.description,
    this.footer,
    this.width,
    this.maxHeight = 640,
    this.showClose = false,
    this.closeLabel = 'Close',
    this.dismissible = true,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.returnFocus,
  });

  /// Builds the trigger (`onPressed: t.toggle`, `focusNode: t.focusNode`).
  /// Null: controlled through [open].
  final Widget Function(BuildContext context, GlazeAlertDialogTrigger trigger)? trigger;

  /// Heads and names the dialog.
  final String title;

  /// Under the title.
  final String? description;

  /// The body; scrolls when it does not fit.
  final WidgetBuilder content;

  /// The row under the body, end-aligned (its buttons).
  final WidgetBuilder? footer;

  /// The panel's width (default `size.dialogLg`).
  final double? width;

  /// The panel's maximum height.
  final double maxHeight;

  /// A close glyph in the heading.
  final bool showClose;

  /// The close glyph's tooltip and screen-reader label.
  final String closeLabel;

  /// Escape and back close it. False: only the owner (or a close part) does.
  final bool dismissible;

  /// The open state, controlled like [GlazeAlertDialog.open].
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// Asked before a user opens or closes it.
  final GlazeChangeCallback<bool, AlertDialogOpenReason>? onOpenChange;

  /// Where focus returns on close.
  final FocusNode? returnFocus;

  /// The dialog whose content builds [context].
  static GlazeDialogHandle of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<_DialogScope>();
    assert(scope != null, 'GlazeDialog.of called outside a dialog.');
    return scope!.handle;
  }

  @override
  Widget build(BuildContext context) {
    final trigger = this.trigger;
    return RawAlertDialog(
      open: open,
      defaultOpen: defaultOpen,
      onOpenChange: onOpenChange,
      semanticLabel: title,
      alert: false,
      dismissible: dismissible,
      returnFocus: returnFocus,
      triggerBuilder: trigger == null
          ? (_, _) => const SizedBox.shrink()
          : (context, t) => trigger(context, GlazeAlertDialogTrigger._(t)),
      builder: (context, scope) {
        final t = GlazeTheme.of(context);
        final footer = this.footer;
        return _DialogScope(
          handle: GlazeDialogHandle._(scope),
          child: _DialogFrame(
            scope: scope,
            width: width ?? t.size.dialogLg,
            maxHeight: maxHeight,
            children: [
              _Heading(
                title: title,
                description: description,
                close: showClose
                    ? GlazeButton.icon(icon: iconX, semanticLabel: closeLabel, onPressed: scope.cancel)
                    : null,
              ),
              Flexible(
                child: SingleChildScrollView(child: Builder(builder: content)),
              ),
              if (footer != null)
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: Builder(builder: footer),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// The open [GlazeDialog], from inside its content.
final class GlazeDialogHandle {
  GlazeDialogHandle._(this._scope);
  final RawAlertDialogScope _scope;

  /// The dialog's open state (reactive).
  Readable<bool> get open => _scope.controller.open;

  /// Closes it as a close part does (through `onOpenChange`, `closePress`).
  void close() => _scope.cancel();
}

class _DialogScope extends InheritedWidget {
  const _DialogScope({required this.handle, required super.child});
  final GlazeDialogHandle handle;

  @override
  bool updateShouldNotify(_DialogScope old) => !identical(old.handle, handle);
}

/// Title and description, with an optional close glyph at the end.
class _Heading extends StatelessWidget {
  const _Heading({required this.title, this.description, this.close});
  final String title;
  final String? description;
  final Widget? close;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final description = this.description;
    final close = this.close;
    Widget heading = Semantics(header: true, child: Text(title, style: t.text.title.weight(GlazeWeight.semibold)));
    if (close != null) {
      heading = Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: heading),
          // The glyph overflows the title line instead of growing it.
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 8),
            child: SizedBox(
              width: 28,
              height: t.text.title.height! * t.text.title.fontSize!,
              child: OverflowBox(maxWidth: 36, maxHeight: 36, child: close),
            ),
          ),
        ],
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 4,
      children: [
        heading,
        if (description != null) Text(description, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
      ],
    );
  }
}

/// The scrim and the centered panel (`src/stylex/dialog.ts`): presence moves
/// on the composite layer, no rebuild per frame.
class _DialogFrame extends StatefulWidget {
  const _DialogFrame({required this.scope, required this.width, this.maxHeight, required this.children});
  final RawAlertDialogScope scope;
  final double width;
  final double? maxHeight;
  final List<Widget> children;

  @override
  State<_DialogFrame> createState() => _DialogFrameState();
}

class _DialogFrameState extends State<_DialogFrame> {
  late final Computed<double> _alpha = computed(
    () => widget.scope.presence.value.clamp(0.0, 1.0),
    name: 'alertDialog.alpha',
  );
  // Reduced motion keeps the fade and drops the scale (the web's
  // `transform: [reduced]: none`).
  late final Computed<Matrix4> _scale = computed(() {
    final s = widget.scope.reduced ? 1.0 : 0.97 + 0.03 * _alpha.value;
    return Matrix4.diagonal3Values(s, s, 1);
  }, name: 'alertDialog.scale');

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final panel = ConstrainedBox(
      constraints: BoxConstraints(maxWidth: widget.width, maxHeight: widget.maxHeight ?? double.infinity),
      child: GlazeSurface(
        raise: 4,
        shadow: 4,
        radius: t.shape.panel,
        child: DefaultTextStyle(
          style: t.text.control.copyWith(color: t.colors.foreground),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 16,
              children: widget.children,
            ),
          ),
        ),
      ),
    );
    return Stack(
      fit: StackFit.expand,
      children: [
        ReactiveOpacity(
          opacity: _alpha,
          child: ColoredBox(color: t.colors.scrim),
        ),
        Padding(
          padding: const EdgeInsets.all(16),
          child: Center(
            child: ReactiveTransform(
              alignment: Alignment.center,
              transform: _scale,
              child: ReactiveOpacity(opacity: _alpha, child: panel),
            ),
          ),
        ),
      ],
    );
  }
}
