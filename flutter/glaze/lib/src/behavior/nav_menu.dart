import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'roving_order.dart';

/// Why the current route changed (UI SDK `NavigationMenuValueChangeReason`,
/// the part a flat list of links has: the trigger, hover and focus-out
/// reasons belong to its popup panels).
enum NavMenuChangeReason implements ChangeReason {
  /// A press, tap or Enter on a link.
  linkPress('link-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const NavMenuChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// One link as the behavior sees it: the route it goes to and the text an
/// agent names it by.
final class NavMenuLink<T> {
  const NavMenuLink(this.value, this.label);
  final T value;
  final String label;

  @override
  bool operator ==(Object other) => other is NavMenuLink<T> && other.value == value && other.label == label;

  @override
  int get hashCode => Object.hash(value, label);
}

bool _sameLinks<T>(List<NavMenuLink<T>> a, List<NavMenuLink<T>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// What a nav menu is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class NavMenuInputs<T> {
  const NavMenuInputs({required this.links, this.value, this.onValueChange, this.onActivate});

  /// The links in order (gaps are not links).
  final List<NavMenuLink<T>> links;

  /// The controlled current route; null keeps the controller's own (uncontrolled, seeded by `initial`).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<T?>? value;
  final GlazeChangeCallback<T?, NavMenuChangeReason>? onValueChange;

  /// A link was activated, even the current one, after its change was asked
  /// for (the app closes a drawer, scrolls to top).
  final void Function(T value, ChangeSource source)? onActivate;

  @override
  bool operator ==(Object other) =>
      other is NavMenuInputs<T> &&
      _sameLinks(other.links, links) &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      other.onActivate == onActivate;

  @override
  int get hashCode => Object.hash(Object.hashAll(links), value);
}

/// A nav menu's behavior (UI SDK Navigation menu, a flat list of links with a
/// current one): the current route through the change funnel, the Tab stop
/// and roving order. Pure Dart.
final class NavMenuController<T> {
  /// [initial] seeds the controller's own route, used while the inputs carry
  /// no value signal.
  NavMenuController({required this._inputs, T? initial}) : _own = signal<T?>(initial, name: 'nav.value') {
    route;
    tabStop;
  }

  final Readable<NavMenuInputs<T>> _inputs;

  /// What an agent may do with a nav menu (behavior-layer.md §9):
  /// `navigate` to a link by its label.
  static List<AgentAction<NavMenuController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'navigate',
      label: 'Navigate',
      arguments: const [AgentArgument('label', description: "The link's label.")],
      invoke: (c, call) => c.navigateLabel(call.arg<String>('label'), source: call.source),
    ),
  ];

  final Signal<T?> _own;
  late final ChangeFunnel<T?, NavMenuChangeReason> _funnel = ChangeFunnel(_own);

  NavMenuInputs<T> get _in => _inputs.peek();

  /// The current link's index, or null (reactive).
  late final Computed<int?> route = computed(() {
    final inputs = _inputs.value;
    final v = (inputs.value ?? _own).value;
    final i = inputs.links.indexWhere((l) => l.value == v);
    return i < 0 ? null : i;
  }, name: 'nav.route');

  /// The link that holds the Tab stop: the current one, else the first;
  /// null when there are no links (reactive).
  late final Computed<int?> tabStop = computed(() {
    final r = route.value;
    if (r != null) return r;
    return _inputs.value.links.isEmpty ? null : 0;
  }, name: 'nav.tabStop');

  /// The links now (not reactive).
  List<NavMenuLink<T>> get links => _in.links;

  /// Every link can be reached; arrows wrap.
  RovingOrder get order => RovingOrder(count: links.length, isEnabled: (_) => true);

  /// Whether link [index] is the current one (reactive). Creates a readable:
  /// call it once per row widget, not per frame.
  Readable<bool> currentOf(int index) => computed(() => route.value == index, name: 'nav.link.current');

  /// Whether link [index] holds the Tab stop (reactive). Changes only for the
  /// two links the stop leaves and lands on. Creates a readable: call it once
  /// per row widget, not per frame.
  Readable<bool> tabStopOf(int index) => computed(() => tabStop.value == index, name: 'nav.link.tabStop');

  /// Asks for the current route through the funnel.
  ChangeOutcome requestValue(
    T? next, {
    NavMenuChangeReason reason = NavMenuChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _funnel
      ..controlled = _in.value
      ..onChange = _in.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// A press, tap or Enter on link [index]: asks for its route, then reports
  /// the activation.
  ChangeOutcome press(
    int index, {
    ChangeSource source = ChangeSource.mouse,
    NavMenuChangeReason reason = NavMenuChangeReason.linkPress,
  }) {
    if (index < 0 || index >= links.length) return ChangeOutcome.canceled;
    final value = links[index].value;
    final outcome = requestValue(value, reason: reason, source: source);
    _in.onActivate?.call(value, source);
    return outcome;
  }

  /// Goes to the link labelled [label] through the funnel (an agent's
  /// `navigate`).
  ChangeOutcome navigateLabel(String label, {ChangeSource source = ChangeSource.agent}) {
    for (var i = 0; i < links.length; i++) {
      if (links[i].label == label) return press(i, source: source, reason: NavMenuChangeReason.imperative);
    }
    throw AgentCallError('no link "$label" in [${[for (final l in links) l.label].join(', ')}]');
  }
}
