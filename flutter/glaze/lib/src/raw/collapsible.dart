import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/collapsible.dart';
import 'agent.dart';

/// What a [RawCollapsible] hands its builder.
final class RawCollapsibleScope {
  RawCollapsibleScope._(this.controller);

  /// The collapsible's behavior.
  final CollapsibleController controller;

  /// The open state (reactive). Ask for a change with [toggle], never write
  /// it.
  Readable<bool> get open => controller.open;

  /// Opens or closes through the change funnel (reason
  /// [CollapsibleOpenReason.triggerPress]): the trigger's `onActivate`.
  ChangeOutcome toggle(ChangeSource source) => controller.toggle(source: source);
}

/// A collapsible without a look (UI SDK Collapsible): a
/// [CollapsibleController] connected to the tree. The builder lays out the
/// trigger and the panel; the trigger asks with [RawCollapsibleScope.toggle]
/// and the panel follows [RawCollapsibleScope.open] (height motion is the
/// look's).
///
/// [onOpenChange] runs before the write and may cancel or override it; the
/// app's own writes to its source are followed without calling it.
class RawCollapsible extends StatefulWidget {
  const RawCollapsible({
    super.key,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.disabled,
    this.semanticLabel,
    required this.builder,
  });

  /// The open state, controlled: read, never written. The app writes its own
  /// source in [onOpenChange]. Null: the controller's own, seeded from
  /// [defaultOpen].
  final Readable<bool>? open;
  final bool defaultOpen;
  final GlazeChangeCallback<bool, CollapsibleOpenReason>? onOpenChange;

  /// Stops the trigger.
  final Readable<bool>? disabled;

  /// Names the collapsible for the agent registry.
  final String? semanticLabel;

  final Widget Function(BuildContext context, RawCollapsibleScope scope) builder;

  @override
  State<RawCollapsible> createState() => _RawCollapsibleState();
}

class _RawCollapsibleState extends State<RawCollapsible> with ReactiveState<RawCollapsible> {
  late final WidgetInput<CollapsibleInputs> _inputs = input(_inputsOf(widget), name: 'rawCollapsible.inputs');
  late final CollapsibleController _c = CollapsibleController(
    inputs: _inputs.readable,
    initialOpen: widget.defaultOpen,
  );
  late final RawCollapsibleScope _scope = RawCollapsibleScope._(_c);
  final _agent = RawAgentSlot();

  CollapsibleInputs _inputsOf(RawCollapsible w) =>
      CollapsibleInputs(open: w.open, onOpenChange: w.onOpenChange, disabled: w.disabled);

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'collapsible',
        label: widget.semanticLabel,
        actions: CollapsibleController.agentActions,
      ),
    );
  }

  @override
  void didUpdateWidget(RawCollapsible old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _scope);
}
