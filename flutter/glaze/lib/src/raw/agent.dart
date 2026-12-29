import 'package:flutter/semantics.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';

/// A raw widget's registration in the [AgentRegistry]: [bind] when the
/// controller is made or replaced (in `initState` / `didUpdateWidget`),
/// [dispose] with the State. Nothing happens while the registry is off.
final class RawAgentSlot {
  void Function()? _remove;

  /// Registers the target [make] builds (only while the registry is on),
  /// replacing the one bound before.
  void bind(AgentTarget Function() make) {
    _remove?.call();
    _remove = AgentRegistry.enabled ? AgentRegistry.register(make()) : null;
  }

  void dispose() {
    _remove?.call();
    _remove = null;
  }
}

/// The argument-less actions of [target] that can run now, as screen
/// reader custom actions, labelled from [labels] (by action id) or the
/// action's default. [only] limits them to those ids.
Map<CustomSemanticsAction, VoidCallback> agentSemanticsActions(
  AgentTarget target, {
  Map<String, String> labels = const {},
  Set<String>? only,
}) => {
  for (final a in target.actions)
    if (a.arguments.isEmpty && a.enabled && (only == null || only.contains(a.id)))
      CustomSemanticsAction(label: labels[a.id] ?? a.label): () =>
          target.call(a.id, const {}, ChangeSource.accessibility),
};
