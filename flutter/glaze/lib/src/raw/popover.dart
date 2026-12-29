import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/popover.dart';
import '../foundation/placement.dart';
import 'popup.dart';
import '../tokens/tokens.g.dart';
import 'agent.dart';

/// What a [RawPopover] hands its trigger builder.
final class RawPopoverTrigger {
  RawPopoverTrigger._(this.controller, this.focusNode);

  /// The popover's behavior.
  final PopoverController controller;

  /// Give it to the trigger button's `focusNode`: focus returns to it when
  /// the popover closes.
  final FocusNode focusNode;

  /// The open state (reactive). Ask for a change with [toggle], never write
  /// it.
  Readable<bool> get open => controller.open;

  /// Opens or closes through the change funnel (reason
  /// [PopoverOpenReason.triggerPress]): the trigger's `onPressed`.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) => controller.toggle(source: source);
}

/// What a [RawPopover] hands its content builder.
final class RawPopoverScope {
  RawPopoverScope._(this.controller);

  /// The popover's behavior.
  final PopoverController controller;

  /// The open state (reactive).
  Readable<bool> get open => controller.open;

  /// Closes the popover as a close part does (reason
  /// [PopoverOpenReason.closePress]); focus returns to the trigger.
  ChangeOutcome close({ChangeSource source = ChangeSource.mouse}) => controller.close(source: source);
}

/// A popover without a look (UI SDK Popover): a [PopoverController]
/// connected to a trigger, an anchored popup and a panel.
///
/// It owns the trigger's focus node, the portal and the controller. The
/// trigger asks to open ([RawPopoverTrigger.toggle]); Escape, a press outside
/// and the system back ask to close; [onOpenChange] may cancel or override
/// any of them, and the app's own writes to its source are followed without
/// calling it. On open, focus moves to the first focusable widget in the
/// panel (else the panel itself) and Tab stays inside; on close with focus
/// inside, it returns to the trigger. The panel is a dialog named by
/// [semanticLabel]; the trigger reports its expanded state.
class RawPopover extends StatefulWidget {
  const RawPopover({
    super.key,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.disabled,
    this.side = GlazeSide.bottom,
    this.align = GlazeAlign.center,
    this.sideOffset = 6,
    this.alignOffset = 0,
    this.collisionPadding = 8,
    this.modal = false,
    this.tier = GlazeMotionTokens.moderate,
    this.semanticLabel,
    required this.triggerBuilder,
    required this.contentBuilder,
  });

  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;
  final GlazeChangeCallback<bool, PopoverOpenReason>? onOpenChange;
  final Readable<bool>? disabled;
  final GlazeSide side;
  final GlazeAlign align;
  final double sideOffset;
  final double alignOffset;
  final double collisionPadding;

  /// A transparent barrier blocks the page below; a press on it dismisses.
  final bool modal;

  /// The presence motion's tier.
  final GlazeMotionTier tier;

  /// The panel's accessible name (the dialog's).
  final String? semanticLabel;

  final Widget Function(BuildContext context, RawPopoverTrigger trigger) triggerBuilder;
  final Widget Function(BuildContext context, RawPopoverScope scope) contentBuilder;

  @override
  State<RawPopover> createState() => _RawPopoverState();
}

class _RawPopoverState extends State<RawPopover> with ReactiveState<RawPopover> {
  final _triggerFocus = FocusNode(debugLabel: 'RawPopover trigger');
  late final WidgetInput<PopoverInputs> _inputs = input(_inputsOf(widget), name: 'rawPopover.inputs');
  late final PopoverController _c = PopoverController(inputs: _inputs.readable, initial: widget.defaultOpen);
  late final RawPopoverTrigger _trigger = RawPopoverTrigger._(_c, _triggerFocus);
  late final RawPopoverScope _scope = RawPopoverScope._(_c);

  PopoverInputs _inputsOf(RawPopover w) =>
      PopoverInputs(open: w.open, onOpenChange: w.onOpenChange, disabled: w.disabled);

  final _agent = RawAgentSlot();

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(_c, kind: 'popover', label: widget.semanticLabel, actions: PopoverController.agentActions),
    );
  }

  @override
  void didUpdateWidget(RawPopover old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    _triggerFocus.dispose();
    super.dispose();
  }

  void _dismiss(PopupDismissal how) => _c.requestOpen(
    false,
    reason: switch (how) {
      PopupDismissal.escapeKey => PopoverOpenReason.escapeKey,
      PopupDismissal.outsidePress => PopoverOpenReason.outsidePress,
    },
    source: how == PopupDismissal.escapeKey ? ChangeSource.keyboard : ChangeSource.mouse,
  );

  @override
  Widget build(BuildContext context) => Reactive(
    builder: (context) {
      _inputs.readable.value;
      return RawPopup(
        open: _c.openSignal,
        anchorFocus: _triggerFocus,
        side: widget.side,
        align: widget.align,
        sideOffset: widget.sideOffset,
        alignOffset: widget.alignOffset,
        collisionPadding: widget.collisionPadding,
        modal: widget.modal,
        tier: widget.tier,
        onDismiss: _dismiss,
        anchor: (context, _) => Reactive(
          builder: (context) => Semantics(expanded: _c.open.value, child: widget.triggerBuilder(context, _trigger)),
        ),
        content: (context, _) => _Panel(
          key: const ValueKey('raw-popover-panel'),
          controller: _c,
          semanticLabel: widget.semanticLabel,
          child: Builder(builder: (context) => widget.contentBuilder(context, _scope)),
        ),
      );
    },
  );
}

class _Panel extends StatefulWidget {
  const _Panel({super.key, required this.controller, required this.semanticLabel, required this.child});
  final PopoverController controller;
  final String? semanticLabel;
  final Widget child;

  @override
  State<_Panel> createState() => _PanelState();
}

class _PanelState extends State<_Panel> {
  final _self = FocusNode(debugLabel: 'RawPopover panel', skipTraversal: true);

  @override
  void initState() {
    super.initState();
    // Focus lands on the first focusable inside, else on the panel.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !widget.controller.openSignal.peek()) return;
      final first = FocusTraversalGroup.of(context).findFirstFocus(_self, ignoreCurrentFocus: true);
      (first == null || first == _self ? _self : first).requestFocus();
    });
  }

  @override
  void dispose() {
    _self.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Reactive(
    // Back closes the open popover; while it leaves, back is the route's.
    builder: (context) => PopScope<Object?>(
      canPop: !widget.controller.open.value,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) widget.controller.requestOpen(false, reason: PopoverOpenReason.back, source: ChangeSource.system);
      },
      child: _body,
    ),
  );

  Widget get _body => Semantics(
    role: SemanticsRole.dialog,
    scopesRoute: true,
    namesRoute: true,
    explicitChildNodes: true,
    label: widget.semanticLabel,
    child: Focus(focusNode: _self, child: widget.child),
  );
}
