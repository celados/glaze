import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

GlazeWaterfallSpan _step(String id, String label, double start, double duration, {GlazeWaterfallTone? tone}) =>
    GlazeWaterfallSpan(value: id, label: label, start: start, duration: duration, tone: tone);

/// A connection and what it did first: name lookup, TCP, TLS, the request and
/// the response, one after another from [start].
GlazeWaterfallSpan _connection(
  String id,
  String host,
  double start,
  List<double> phases,
  String size, {
  GlazeWaterfallTone? tone,
}) {
  const names = ['DNS lookup', 'TCP connect', 'TLS handshake', 'Request', 'Response'];
  var at = start;
  final children = <GlazeWaterfallSpan>[];
  for (var i = 0; i < phases.length; i++) {
    children.add(
      GlazeWaterfallSpan(
        value: '$id/$i',
        label: names[i],
        start: at,
        duration: phases[i],
        cells: [if (i == phases.length - 1) size else ''],
        tone: i == phases.length - 1 ? tone : null,
      ),
    );
    at += phases[i];
  }
  return GlazeWaterfallSpan(
    value: id,
    label: host,
    start: start,
    duration: at - start,
    cells: [size],
    tone: tone,
    children: children,
  );
}

final _connections = <GlazeWaterfallSpan>[
  _connection('doc', 'wall.app', 0, [12, 28, 40, 6, 96], '14 kB', tone: GlazeWaterfallTone.success),
  _connection('api', 'api.wall.app', 150, [10, 22, 34, 4, 240], '1 kB', tone: GlazeWaterfallTone.danger),
  _connection('cdn', 'cdn.wall.app', 160, [18, 30, 44, 4, 310], '212 kB'),
  _connection('fonts', 'fonts.wall.app', 190, [14, 26, 38, 4, 120], '48 kB'),
  _connection('stats', 'stats.wall.app', 520, [16, 24, 36, 4, 180], '2 kB', tone: GlazeWaterfallTone.warning),
  _step('beacon', 'beacon', 780, 60, tone: GlazeWaterfallTone.info),
];

final _flat = <String, GlazeWaterfallSpan>{
  for (final s in _connections) ...{s.value: s, for (final c in s.children) c.value: c},
};

const _columns = [GlazeWaterfallColumn(label: 'Size')];
const _marks = [GlazeWaterfallMark(time: 240, label: 'DOMContentLoaded'), GlazeWaterfallMark(time: 640, label: 'load')];

final _jobs = [
  for (var j = 0; j < 2000; j++)
    GlazeWaterfallSpan(
      value: 'job-$j',
      label: 'job ${j + 1}',
      start: j * 4,
      duration: 60,
      children: [
        for (var s = 0; s < 4; s++)
          GlazeWaterfallSpan(value: 'job-$j/$s', label: 'step ${s + 1}', start: j * 4 + s * 15, duration: 15),
      ],
    ),
];

/// The waterfall gallery page: an app's connection waterfall (spans on a shared
/// time axis, expandable rows, marks, a details panel driven by the
/// selection, zoom) and a trace of ten thousand spans that builds only the
/// rows in view.
class WaterfallPage extends StatefulWidget {
  const WaterfallPage({super.key});

  @override
  State<WaterfallPage> createState() => _WaterfallPageState();
}

class _WaterfallPageState extends State<WaterfallPage> with ReactiveState<WaterfallPage> {
  late final Signal<String?> _selected = signal('doc/4', name: 'waterfallpage.selected');
  late final Signal<Set<String>> _open = signal({'doc'}, name: 'waterfallpage.open');
  late final Signal<(double, double)?> _range = signal(null, name: 'waterfallpage.range');
  late final Signal<String> _log = signal('', name: 'waterfallpage.log');
  late final Signal<Set<String>> _jobsOpen = signal({'job-0'}, name: 'waterfallpage.jobsOpen');

  static const _full = (0.0, 840.0);

  void _zoom(double factor) {
    final (a, b) = _range.peek() ?? _full;
    final center = (a + b) / 2;
    final half = math.min((b - a) * factor / 2, _full.$2 / 2);
    final from = (center - half).clamp(_full.$1, _full.$2 - half * 2).toDouble();
    _range.value = (from, from + half * 2);
  }

  Widget _details(GlazeThemeData t) => Reactive(
    builder: (context) {
      final span = _flat[_selected.value];
      final muted = t.text.caption.copyWith(color: t.colors.mutedForeground);
      return SizedBox(
        height: 40,
        child: span == null
            ? Align(
                alignment: Alignment.centerLeft,
                child: Text('Select a span', style: muted),
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(span.label, style: t.text.control),
                  Text(
                    'starts at ${span.start.round()} ms, lasts ${span.duration.round()} ms'
                    '${span.cells.isEmpty || span.cells.first.isEmpty ? '' : ', ${span.cells.first}'}',
                    style: muted,
                  ),
                ],
              ),
      );
    },
  );

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro:
          'Spans on one time axis. Arrow keys walk the rows (Right expands, then enters the cells, Left goes back), '
          'Enter selects, typing finds a row by name; a press on a chevron expands without selecting.',
      children: [
        Section('Connections', [
          Case(
            'Toolbar',
            Cluster(
              children: [
                GlazeButton(
                  variant: GlazeButtonVariant.secondary,
                  label: 'Expand all',
                  onPressed: () => _open.value = {
                    for (final s in _connections)
                      if (s.children.isNotEmpty) s.value,
                  },
                ),
                GlazeButton(
                  variant: GlazeButtonVariant.secondary,
                  label: 'Collapse all',
                  onPressed: () => _open.value = <String>{},
                ),
                GlazeButton(variant: GlazeButtonVariant.secondary, label: 'Zoom in', onPressed: () => _zoom(0.5)),
                GlazeButton(variant: GlazeButtonVariant.secondary, label: 'Zoom out', onPressed: () => _zoom(2)),
                GlazeButton(
                  variant: GlazeButtonVariant.secondary,
                  label: 'Reset',
                  onPressed: () => _range.value = null,
                ),
              ],
            ),
          ),
          Case(
            'Connections',
            SizedBox(
              height: _kConnectionsHeight,
              child: GlazeWaterfall(
                items: _connections,
                semanticLabel: 'Connections',
                value: _selected,
                expanded: _open,
                onExpandedChange: (v, _) => _open.value = v,
                range: _range,
                columns: _columns,
                marks: _marks,
                onValueChange: (next, d) {
                  _selected.value = next;
                  _log.value = 'select $next (${d.reason.vocabulary}, ${d.source.name})';
                },
              ),
            ),
            flush: true,
          ),
          Case('Selection', _details(t), half: true),
          Case(
            'Last change',
            Reactive(builder: (context) => Note(_log.value.isEmpty ? 'The last change shows here.' : _log.value)),
            half: true,
          ),
        ]),
        Section('Scale', [
          Case(
            'Ten thousand spans',
            SizedBox(
              height: _kTraceHeight,
              child: GlazeWaterfall(
                items: _jobs,
                semanticLabel: 'Build trace',
                expanded: _jobsOpen,
                onExpandedChange: (v, _) => _jobsOpen.value = v,
                range: Readable.constant((0, 400)),
                nameLabel: 'Job',
                maxTicks: 6,
              ),
            ),
            description: 'Only the rows in view are built; try End and Page Down.',
            flush: true,
          ),
        ]),
      ],
    );
  }
}

/// A waterfall is a scroll view: it needs a height.
const double _kConnectionsHeight = 340;
const double _kTraceHeight = 300;
