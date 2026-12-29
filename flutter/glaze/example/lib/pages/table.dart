import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// One node of the fake node list. Immutable: a tick makes a new object for the
/// nodes that changed, so only their rows rebuild.
@immutable
class _Node {
  const _Node(this.id, this.name, this.protocol, this.latency, this.loss, this.history);
  final String id;
  final String name;
  final String protocol;
  final int latency;
  final double loss;
  final List<double> history;

  _Node tick(math.Random r) {
    final next = (latency + r.nextInt(15) - 7).clamp(8, 320);
    return _Node(id, name, protocol, next, loss, [...history.skip(1), next.toDouble()]);
  }
}

List<_Node> _seed() {
  final r = math.Random(7);
  const names = ['Tokyo 1', 'Osaka 2', 'Seoul 1', 'Singapore 3', 'Sydney 1', 'Frankfurt 2', 'Oregon 1', 'Hong Kong 4'];
  const protocols = ['VLESS', 'Trojan', 'Hysteria2', 'VLESS', 'TUIC', 'Trojan', 'VLESS', 'Hysteria2'];
  return [
    for (var i = 0; i < names.length; i++)
      () {
        final base = 20 + r.nextInt(180);
        return _Node('n$i', names[i], protocols[i], base, i == 4 ? 3.2 : (i % 3 == 0 ? 0.4 : 0.0), [
          for (var k = 0; k < 24; k++) (base + r.nextInt(30) - 15).toDouble(),
        ]);
      }(),
  ];
}

final _online = signal(GlazeDotStatus.online, name: 'tablepage.online');

/// The node table in its states: an app's sortable node list (live latency, a
/// sparkline cell, an in-use marker, row press), compact density, the empty
/// state, and the read-only variant with no row press.
class TablePage extends StatefulWidget {
  const TablePage({super.key});
  @override
  State<TablePage> createState() => _TablePageState();
}

class _TablePageState extends State<TablePage> with TickerProviderStateMixin, ReactiveState<TablePage> {
  final _random = math.Random(3);
  late final Signal<List<_Node>> _rows = signal(_seed(), name: 'tablepage.rows');
  final Signal<String?> _inUse = signal('n1', name: 'tablepage.inUse');
  final Signal<GlazeTableSort?> _sort = signal(const GlazeTableSort('latency'), name: 'tablepage.sort');
  final Signal<Set<String>> _picked = signal(<String>{}, name: 'tablepage.picked');
  final Signal<List<_Node>> _none = signal(const [], name: 'tablepage.none');

  // The desktop list: the inspected row (single, controlled) opens a panel
  // over the table's end; the table gives way by the panel's animated width.
  final Signal<Set<String>> _inspected = signal(<String>{}, name: 'tablepage.inspected');
  late final GlazeMotion<double> _panel = motionDouble(0, name: 'tablepage.panel');
  static const double _panelWidth = 260;
  static final _regions = GlazeTableSections<_Node>(
    of: _regionOf,
    label: _regionLabel,
    order: const ['Asia', 'Oceania', 'Europe', 'Americas'],
    limit: 3,
  );

  late final List<GlazeTableColumn<_Node>> _columns = [
    GlazeTableColumn(
      id: 'name',
      label: 'Name',
      flex: 3,
      minWidth: 140,
      priority: 3,
      sortBy: (n) => n.name,
      cell: (context, n, _) => Reactive(
        builder: (context) => Row(
          spacing: 8,
          children: [
            SizedBox.square(
              dimension: 8,
              child: _inUse.value == n.id ? GlazeStatusDot(status: _online, semanticLabel: (_) => 'In use') : null,
            ),
            Flexible(child: Text(n.name, maxLines: 1, overflow: TextOverflow.ellipsis)),
          ],
        ),
      ),
    ),
    GlazeTableColumn(
      id: 'protocol',
      label: 'Protocol',
      flex: 2,
      minWidth: 80,
      sortBy: (n) => n.protocol,
      cell: (c, n, _) => Text(n.protocol),
    ),
    GlazeTableColumn(
      id: 'latency',
      label: 'Latency',
      width: 90,
      priority: 2,
      align: GlazeTableAlign.end,
      sortBy: (n) => n.latency,
      cell: (c, n, _) => Text('${n.latency} ms'),
    ),
    GlazeTableColumn(
      id: 'trend',
      label: 'Trend',
      width: 100,
      align: GlazeTableAlign.end,
      cell: (c, n, _) => SizedBox(
        width: 72,
        height: 16,
        child: CustomPaint(painter: _Sparkline(n.history, GlazeTheme.of(c).colors.mutedForeground)),
      ),
    ),
    GlazeTableColumn(
      id: 'loss',
      label: 'Loss',
      width: 80,
      priority: 1,
      align: GlazeTableAlign.end,
      sortBy: (n) => n.loss,
      cell: (c, n, _) => Text('${n.loss.toStringAsFixed(1)}%'),
    ),
  ];

  final Readable<DateTime> _second = Pulse.every(const Duration(seconds: 1));

  @override
  void initState() {
    super.initState();
    // Latency ticks live: each second of rill's shared Pulse moves a few rows.
    watch(() => _second.value, (_, previous, _) {
      if (previous == null) return;
      final next = [..._rows.peek()];
      for (var k = 0; k < 3; k++) {
        final i = _random.nextInt(next.length);
        next[i] = next[i].tick(_random);
      }
      _rows.value = next;
    });
    watch(() => _inspected.value.isNotEmpty, (open, _, _) {
      _panel.animateTo(open ? _panelWidth : 0, const GlazeTransition.spring(GlazeMotionTokens.slow));
    });
  }

  @override
  void dispose() {
    _panel.dispose();
    super.dispose();
  }

  Widget _desk() {
    final table = GlazeTable<_Node, String>(
      columns: _columns,
      rows: _rows,
      rowKey: (n) => n.id,
      sort: _sort,
      onSortChange: (v, _) => _sort.value = v,
      sections: _regions,
      selectionMode: TableSelectionMode.single,
      selection: _inspected,
      onSelectionChange: (v, _) => _inspected.value = v,
      selectionFollowsFocus: true,
      // Pressing the inspected row again closes the panel.
      deselectOnPress: true,
      onRowContextMenu: (n, _) => _inUse.value = n.id,
      actions: (context, n, _) =>
          GlazeButton(label: 'Use', variant: GlazeButtonVariant.secondary, onPressed: () => _inUse.value = n.id),
      endInset: _panel.value,
      semanticLabel: 'Nodes by region',
    );
    return SizedBox(
      height: 420,
      child: Stack(
        children: [
          Positioned.fill(child: table),
          Reactive(
            builder: (context) {
              final t = GlazeTheme.of(context);
              final w = _panel.value.value;
              final id = _inspected.value.firstOrNull;
              final node = id == null ? null : _rows.value.where((n) => n.id == id).firstOrNull;
              return PositionedDirectional(
                end: 0,
                top: 0,
                bottom: 0,
                width: w,
                child: ClipRect(
                  child: OverflowBox(
                    alignment: AlignmentDirectional.centerStart,
                    minWidth: _panelWidth,
                    maxWidth: _panelWidth,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: t.colors.card,
                        border: BorderDirectional(start: BorderSide(color: t.colors.border)),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 4,
                          children: [
                            Text(node?.name ?? '', style: t.text.control.weight(GlazeWeight.semibold)),
                            Text(node == null ? '' : '${node.protocol} · ${node.latency} ms'),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _table({
    Signal<GlazeTableSort?>? sort,
    Readable<List<_Node>>? rows,
    bool press = true,
    GlazeSizeName? size,
    Widget? empty,
    double height = 330,
    TableSelectionMode selectionMode = TableSelectionMode.none,
    Signal<Set<String>>? selection,
  }) => SizedBox(
    height: height,
    child: GlazeTable<_Node, String>(
      columns: _columns,
      rows: rows ?? _rows,
      rowKey: (n) => n.id,
      sort: sort,
      onSortChange: sort == null ? null : (v, _) => sort.value = v,
      selectionMode: selectionMode,
      selection: selection,
      onSelectionChange: selection == null ? null : (v, _) => selection.value = v,
      size: size,
      empty: empty,
      semanticLabel: 'Nodes',
      onRowPressed: press ? (n) => _inUse.value = n.id : null,
    ),
  );

  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'A sortable, selectable data table: sticky header, keyboard rows, an empty state.',
    children: [
      Section('Node list', [
        Case(
          'Node list',
          _table(sort: _sort),
          description: 'Click a header to sort, a row to use it. Latency ticks live.',
          flush: true,
        ),
        Case(
          'Compact density',
          _table(size: GlazeSizeName.compact, height: _kShortTable),
          description: 'The table keeps its own sort.',
          flush: true,
        ),
      ]),
      Section('Desktop list', [
        Case(
          'Sections, inspector, row actions',
          _desk(),
          description:
              'Regions fold (click, or Left / Right); each shows three rows, then "Show all". A row press inspects it; '
              'arrows move the inspected row; the table gives way to the panel and hides low-priority columns. '
              'Hover a row for its Use action; right-click uses it too.',
          flush: true,
        ),
      ]),
      Section('Selection and states', [
        Case(
          'Row selection (multiple)',
          _table(selectionMode: TableSelectionMode.multiple, selection: _picked, press: false, height: _kShortTable),
          description: 'Click toggles, Shift extends a range, Ctrl or Cmd + A selects all.',
          flush: true,
        ),
        Case(
          'Read-only',
          _table(press: false, height: _kShortTable),
          description: 'No row press; rows take no focus.',
          flush: true,
        ),
        Case(
          'Empty',
          _table(
            rows: _none,
            height: _kEmptyTable,
            empty: const GlazeTableEmpty(title: 'No nodes', description: 'Add a subscription to see nodes here.'),
          ),
          flush: true,
        ),
      ]),
    ],
  );
}

/// Table viewports are scroll views: they need a height.
const double _kShortTable = 286;
const double _kEmptyTable = 200;

class _Sparkline extends CustomPainter {
  _Sparkline(this.values, this.color);
  final List<double> values;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final lo = values.reduce(math.min), hi = values.reduce(math.max);
    final span = math.max(hi - lo, 1);
    final path = Path();
    for (var i = 0; i < values.length; i++) {
      final p = Offset(size.width * i / (values.length - 1), size.height * (1 - (values[i] - lo) / span));
      i == 0 ? path.moveTo(p.dx, p.dy) : path.lineTo(p.dx, p.dy);
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_Sparkline old) => !identical(old.values, values) || old.color != color;
}

Object _regionOf(_Node n) => switch (n.name.split(' ').first) {
  'Sydney' => 'Oceania',
  'Frankfurt' => 'Europe',
  'Oregon' => 'Americas',
  _ => 'Asia',
};

String _regionLabel(Object region) => '$region';
