import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/alert_dialog.dart';
import '../behavior/change.dart';
import '../motion/motion.dart';
import '../tokens/tokens.g.dart';
import 'agent.dart';

/// What a [RawAlertDialog] hands its trigger builder.
final class RawAlertDialogTrigger {
  RawAlertDialogTrigger._(this.controller, this.focusNode);

  /// The dialog's behavior.
  final AlertDialogController controller;

  /// Give it to the trigger button's `focusNode`: focus returns to it when
  /// the dialog closes.
  final FocusNode focusNode;

  /// The open state (reactive).
  Readable<bool> get open => controller.open;

  /// Opens or closes through the change funnel (reason
  /// [AlertDialogOpenReason.triggerPress]): the trigger's `onPressed`.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) => controller.toggle(source: source);
}

/// What a [RawAlertDialog] hands its builder: the layer's state and the two
/// answers.
final class RawAlertDialogScope {
  RawAlertDialogScope._(this.controller, this.presence, this.cancelFocus, this.reduced);

  /// The dialog's behavior.
  final AlertDialogController controller;

  /// 0 hidden → 1 shown (reactive); drive opacity and scale from it with
  /// `ReactiveOpacity` or a `Reactive`.
  final Readable<double> presence;

  /// Give it to the dismissing answer's button: focus lands on it on open
  /// (the least destructive answer).
  final FocusNode cancelFocus;

  /// Reduced motion is on.
  final bool reduced;

  /// Whether confirm is pending (reactive).
  Readable<bool> get busy => controller.busy;

  /// Whether confirm is unavailable (reactive).
  Readable<bool> get confirmDisabled => controller.confirmDisabled;

  /// Why confirm is unavailable, or null (reactive).
  Readable<String?> get confirmDisabledReason => controller.confirmDisabledReason;

  /// A third answer's `onPressed`: runs [run], then closes like confirm.
  void answer(VoidCallback run) => controller.answer(run);

  /// The dismissing answer's `onPressed`.
  void cancel() => controller.cancel();

  /// The agreeing answer's `onPressed`.
  void confirm() => controller.confirm();
}

/// An alert dialog without a look (UI SDK AlertDialog): an
/// [AlertDialogController] connected to a modal layer.
///
/// - **Trigger**: with [triggerBuilder], it owns the trigger's focus node, the
///   overlay portal and the controller; the trigger asks to open. Without
///   one, it is the layer itself, for an overlay the caller inserts (open
///   from the start, [onExited] when it has left).
/// - **Modal**: the page below takes no pointer input and an outside press
///   closes nothing; Tab stays inside.
/// - **Answers**: the builder's Cancel and Escape and the system back ask to
///   close (refused while [busy]); confirm runs [onConfirm] and asks to close
///   unless the confirm made [busy] true. [onOpenChange] may cancel or
///   override every change a user makes; with [open] the app owns the state and
///   writes its own source there, without it the dialog keeps its own
///   ([defaultOpen]).
/// - **Focus**: on open, on [RawAlertDialogScope.cancelFocus] when the look
///   gives it to a button, else on the first control inside; on close with
///   focus inside, back to the trigger (or [returnFocus], else what had focus
///   when it opened).
/// - **[alert]** false makes it a plain modal dialog (UI SDK Dialog's role)
///   for content that is not a question; [dismissible] false refuses Escape
///   and back (the owner closes it).
/// - **Presence**: the layer stays until its exit motion ends (the [tier]'s
///   enter spring and exit tween, on [RawAlertDialogScope.presence]).
/// - **Semantics**: an alert dialog named by [semanticLabel], scoping the
///   route.
class RawAlertDialog extends StatefulWidget {
  const RawAlertDialog({
    super.key,
    this.open,
    this.defaultOpen,
    this.onOpenChange,
    this.busy,
    this.onConfirm,
    this.onCancel,
    this.triggerBuilder,
    this.returnFocus,
    this.onExited,
    this.tier = GlazeMotionTokens.slow,
    this.semanticLabel,
    this.alert = true,
    this.dismissible = true,
    this.confirmDisabledReason,
    required this.builder,
  });

  /// The open state, controlled: read, never written. Change it in
  /// [onOpenChange] (`(v, _) => source.value = v`).
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled). Null: open
  /// without a trigger (the caller inserts the layer), closed with one.
  final bool? defaultOpen;
  final GlazeChangeCallback<bool, AlertDialogOpenReason>? onOpenChange;
  final Readable<bool>? busy;
  final VoidCallback? onConfirm;

  /// Runs for a no (Cancel, Escape, back) before the dialog asks to close.
  final VoidCallback? onCancel;
  final Widget Function(BuildContext context, RawAlertDialogTrigger trigger)? triggerBuilder;

  /// Where focus returns without a trigger.
  final FocusNode? returnFocus;

  /// Without a trigger: the dialog closed and its exit ended.
  final VoidCallback? onExited;
  final GlazeMotionTier tier;
  final String? semanticLabel;

  /// An alert dialog (a question); false: a dialog.
  final bool alert;

  /// Escape and back close it (as Cancel). False: only the owner does.
  final bool dismissible;

  /// Why confirm is unavailable; non-null refuses
  /// [RawAlertDialogScope.confirm].
  final Readable<String?>? confirmDisabledReason;

  /// The layer's look: scrim and panel, from the scope.
  final Widget Function(BuildContext context, RawAlertDialogScope scope) builder;

  @override
  State<RawAlertDialog> createState() => _RawAlertDialogState();
}

class _RawAlertDialogState extends State<RawAlertDialog> with ReactiveState<RawAlertDialog> {
  final _triggerFocus = FocusNode(debugLabel: 'RawAlertDialog trigger');
  final _portal = OverlayPortalController();
  late final WidgetInput<AlertDialogInputs> _inputs = input(_inputsOf(widget), name: 'rawAlertDialog.inputs');
  // Without a trigger the layer is shown by its caller: open from the start.
  late final AlertDialogController _c = AlertDialogController(
    inputs: _inputs.readable,
    initial: widget.defaultOpen ?? widget.triggerBuilder == null,
  );
  late final RawAlertDialogTrigger _trigger = RawAlertDialogTrigger._(_c, _triggerFocus);

  AlertDialogInputs _inputsOf(RawAlertDialog w) => AlertDialogInputs(
    open: w.open,
    onOpenChange: w.onOpenChange,
    busy: w.busy,
    confirmDisabledReason: w.confirmDisabledReason,
    onConfirm: w.onConfirm,
    onCancel: w.onCancel,
  );

  final _agent = RawAgentSlot();

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'alert-dialog',
        label: widget.semanticLabel,
        actions: AlertDialogController.agentActions,
      ),
    );
    if (widget.triggerBuilder != null) {
      // The first apply (after the frame) shows a dialog that mounts open.
      watch(() => _c.open.value, (open, _, _) {
        if (open && mounted) _portal.show();
      });
    }
  }

  @override
  void didUpdateWidget(RawAlertDialog old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    _triggerFocus.dispose();
    super.dispose();
  }

  void _exited() {
    if (!mounted || _c.open.peek()) return;
    if (widget.triggerBuilder != null) {
      _portal.hide();
    } else {
      widget.onExited?.call();
    }
  }

  @override
  Widget build(BuildContext context) {
    final layer = _Layer(
      controller: _c,
      tier: widget.tier,
      semanticLabel: widget.semanticLabel,
      alert: widget.alert,
      dismissible: widget.dismissible,
      returnFocus: widget.returnFocus ?? (widget.triggerBuilder != null ? _triggerFocus : null),
      onExited: _exited,
      builder: widget.builder,
    );
    final trigger = widget.triggerBuilder;
    if (trigger == null) return layer;
    return OverlayPortal(
      controller: _portal,
      overlayChildBuilder: (context) => layer,
      child: trigger(context, _trigger),
    );
  }
}

class _Layer extends StatefulWidget {
  const _Layer({
    required this.controller,
    required this.tier,
    required this.semanticLabel,
    required this.alert,
    required this.dismissible,
    required this.returnFocus,
    required this.onExited,
    required this.builder,
  });
  final AlertDialogController controller;
  final GlazeMotionTier tier;
  final String? semanticLabel;
  final bool alert;
  final bool dismissible;
  final FocusNode? returnFocus;
  final VoidCallback onExited;
  final Widget Function(BuildContext context, RawAlertDialogScope scope) builder;

  @override
  State<_Layer> createState() => _LayerState();
}

class _LayerState extends State<_Layer> with TickerProviderStateMixin, ReactiveState<_Layer> {
  late final GlazeMotion<double> _presence = motionDouble(0, name: 'alertDialog.presence');
  final _scope = FocusScopeNode(
    debugLabel: 'RawAlertDialog layer',
    traversalEdgeBehavior: TraversalEdgeBehavior.closedLoop,
  );
  final _cancelFocus = FocusNode(debugLabel: 'RawAlertDialog cancel');
  bool _reduced = false;

  // What had focus when it opened: where focus returns without a trigger or
  // a given node.
  FocusNode? _opener;

  AlertDialogController get _c => widget.controller;

  @override
  void initState() {
    super.initState();
    // The first apply (previous == null, after the frame) starts the enter;
    // later ones follow a committed change.
    watch(() => _c.open.value, (open, previous, _) {
      if (open) {
        _presence.animateTo(1, GlazeTransition.spring(widget.tier));
        if (previous == null) _focusFirst();
      } else {
        // The portal can mount this layer after a same-frame close. Its
        // initial presence is already zero, so report that exit as well.
        _hide();
      }
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  void _focusFirst() {
    final opener = FocusManager.instance.primaryFocus;
    if (opener != null && !_scope.hasFocus) _opener = opener;
    if (_cancelFocus.context != null) {
      _cancelFocus.requestFocus();
      return;
    }
    final layer = _scope.context;
    if (layer == null) return;
    final first = FocusTraversalGroup.of(layer).findFirstFocus(_scope, ignoreCurrentFocus: true);
    (first == null || first == _scope ? _scope : first).requestFocus();
  }

  void _hide() {
    if (!mounted) return;
    if (_scope.hasFocus) {
      bool usable(FocusNode? n) => n != null && n.context != null && n.context!.mounted && n.canRequestFocus;
      final given = widget.returnFocus;
      final back = usable(given) ? given : (usable(_opener) ? _opener : null);
      back?.requestFocus();
    }
    _presence.animateTo(0, GlazeTransition.exit(widget.tier), onEnd: widget.onExited);
  }

  @override
  void dispose() {
    _presence.dispose();
    _scope.dispose();
    _cancelFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scope = RawAlertDialogScope._(_c, _presence.value, _cancelFocus, _reduced);
    final look = Semantics(
      role: widget.alert ? SemanticsRole.alertDialog : SemanticsRole.dialog,
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: widget.semanticLabel,
      child: widget.builder(context, scope),
    );
    return Reactive(
      builder: (context) => PopScope<Object?>(
        // Back answers no while open; while it leaves, back is the route's.
        canPop: !_c.open.value,
        onPopInvokedWithResult: (didPop, _) {
          if (!didPop && widget.dismissible) _c.cancel(reason: AlertDialogOpenReason.back, source: ChangeSource.system);
        },
        child: _body(look),
      ),
    );
  }

  Widget _body(Widget look) => Shortcuts(
    shortcuts: const {SingleActivator(LogicalKeyboardKey.escape): DismissIntent()},
    child: Actions(
      actions: {
        DismissIntent: CallbackAction<DismissIntent>(
          onInvoke: (_) => widget.dismissible
              ? _c.cancel(reason: AlertDialogOpenReason.escapeKey, source: ChangeSource.keyboard)
              : null,
        ),
      },
      child: FocusScope(
        node: _scope,
        child: Stack(
          fit: StackFit.expand,
          children: [
            // Modal: every press below the panel lands here and closes nothing.
            const Listener(behavior: HitTestBehavior.opaque, child: SizedBox.expand()),
            // The closed layer takes no input while it leaves.
            Reactive(
              builder: (context) => IgnorePointer(ignoring: !_c.open.value, child: look),
            ),
          ],
        ),
      ),
    ),
  );
}
