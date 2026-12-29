import 'change.dart';

// Agent operation (behavior-layer.md §9): a controller declares what an agent
// may do with it as typed actions; raw widgets register their live
// controllers while an eval session is on; an app's eval plane lists the
// targets and calls their actions, which run through the controller's
// change funnels with `ChangeSource.agent`.

/// One call of an [AgentAction]: its arguments and who made it (an agent,
/// or a screen reader performing an argument-less action).
final class AgentCall {
  const AgentCall(this.args, {this.source = ChangeSource.agent});
  final Map<String, Object?> args;
  final ChangeSource source;

  /// Argument [name] as a [T], or an [AgentCallError].
  T arg<T>(String name) {
    final v = args[name];
    if (v is T) return v;
    throw AgentCallError('argument "$name" must be a $T, got ${v.runtimeType}');
  }
}

/// One argument of an [AgentAction] (`select(label)`): its name, what it is
/// for the agent, and whether it must be given.
final class AgentArgument {
  const AgentArgument(this.name, {required this.description, this.required = true});
  final String name;
  final String description;
  final bool required;
}

/// What an agent may do with a controller of type [C]: a stable [id], a
/// default [label] (raw widgets localize it), its [arguments], whether it can
/// run now ([enabled]) and how ([invoke]). An action without arguments can
/// also be a screen reader's custom action.
///
/// [invoke] asks through the controller's funnel with the call's source
/// (`ChangeSource.agent`, or `accessibility` from a screen reader) and returns what happened (usually a `ChangeOutcome`); a missing or
/// mistyped argument throws an [AgentCallError].
final class AgentAction<C> {
  const AgentAction({
    required this.id,
    required this.label,
    this.arguments = const [],
    this.enabled,
    required this.invoke,
  });

  final String id;
  final String label;
  final List<AgentArgument> arguments;
  final bool Function(C controller)? enabled;
  final Object? Function(C controller, AgentCall call) invoke;

  /// A screen reader can perform it (it takes no arguments).
  bool get semantic => arguments.isEmpty;
}

/// A call an agent made that cannot run: an unknown action, a missing or
/// wrong argument, an action not available now.
final class AgentCallError implements Exception {
  AgentCallError(this.message);
  final String message;
  @override
  String toString() => 'AgentCallError: $message';
}

/// What the eval plane sees of one action of a target.
final class AgentActionInfo {
  const AgentActionInfo(this.id, this.label, this.arguments, {required this.enabled});
  final String id;
  final String label;
  final List<AgentArgument> arguments;
  final bool enabled;

  Map<String, Object?> toJson() => {
    'id': id,
    'label': label,
    'enabled': enabled,
    'arguments': [
      for (final a in arguments) {'name': a.name, 'description': a.description, 'required': a.required},
    ],
  };
}

/// A live controller with its actions, its type erased so the registry holds
/// any kind. [kind] names the component (`listbox`, `menu`), [label] the
/// instance (its accessible name).
final class AgentTarget {
  AgentTarget._(this.kind, this.label, this._infos, this._call, this._enabled);

  /// Binds [controller] to its [actions].
  static AgentTarget of<C>(
    C controller, {
    required String kind,
    String? label,
    required List<AgentAction<C>> actions,
  }) => AgentTarget._(
    kind,
    label,
    () => [
      for (final a in actions)
        AgentActionInfo(a.id, a.label, a.arguments, enabled: a.enabled?.call(controller) ?? true),
    ],
    (id, call) {
      for (final a in actions) {
        if (a.id != id) continue;
        if (!(a.enabled?.call(controller) ?? true)) throw AgentCallError('"$id" is not available now');
        for (final arg in a.arguments) {
          if (arg.required && !call.args.containsKey(arg.name)) throw AgentCallError('"$id" needs "${arg.name}"');
        }
        return a.invoke(controller, call);
      }
      throw AgentCallError('$kind has no action "$id"');
    },
    (id) => actions.any((a) => a.id == id && (a.enabled?.call(controller) ?? true)),
  );

  final String kind;
  final String? label;
  final List<AgentActionInfo> Function() _infos;
  final Object? Function(String id, AgentCall call) _call;
  final bool Function(String id) _enabled;

  /// The actions and whether each can run now.
  List<AgentActionInfo> get actions => _infos();

  /// Whether [id] can run now.
  bool canCall(String id) => _enabled(id);

  /// Runs action [id] with [args] through the controller's funnel ([source]
  /// agent unless a screen reader performs it).
  Object? call(String id, [Map<String, Object?> args = const {}, ChangeSource source = ChangeSource.agent]) =>
      _call(id, AgentCall(args, source: source));

  Map<String, Object?> toJson() => {
    'kind': kind,
    'label': label,
    'actions': [for (final a in actions) a.toJson()],
  };
}

/// The live targets of an eval session. Off by default: raw widgets register
/// only while [enabled], so outside a session it costs one boolean check
/// per mount. A plain list, not state: widgets register in `initState` and
/// leave in `dispose` (inside a frame), and the eval plane reads it when it
/// calls.
abstract final class AgentRegistry {
  /// Turn on before the widgets mount (an eval build's `main`).
  static bool enabled = false;

  static final _targets = <AgentTarget>[];

  /// The registered targets, in mount order.
  static List<AgentTarget> get targets => List.unmodifiable(_targets);

  /// The targets of [kind], optionally with [label].
  static Iterable<AgentTarget> find(String kind, {String? label}) =>
      _targets.where((t) => t.kind == kind && (label == null || t.label == label));

  /// Registers [target]; returns the function that removes it. Null when
  /// the registry is off.
  static void Function()? register(AgentTarget target) {
    if (!enabled) return null;
    _targets.add(target);
    return () => _targets.remove(target);
  }

  /// Removes every target (tests).
  static void reset() => _targets.clear();

  /// Every target as JSON, for the eval plane's listing.
  static List<Map<String, Object?>> toJson() => [for (final t in _targets) t.toJson()];
}
