import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:glaze/charts.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The Charts gallery page: `GlazeLineChart`, `GlazeLiveLineChart`,
/// `GlazeSparkline`, `GlazeHourBars` and `GlazeRankedBars` across their visual
/// and interactive states.
class ChartsPage extends StatefulWidget {
  const ChartsPage({super.key});

  @override
  State<ChartsPage> createState() => _ChartsPageState();
}

class _ChartsPageState extends State<ChartsPage> with ReactiveState<ChartsPage> {
  // Multi-series line chart state.
  late final Signal<int> _snapshot = signal(0, name: 'charts.line.snapshot');
  late final Signal<ChartRelease> _lineRelease = signal(ChartRelease.clear, name: 'charts.line.release');
  late final Signal<LineChartDatum?> _lineActive = signal(null, name: 'charts.line.active');
  final ChartPinController _linePin = ChartPinController();

  // Curve comparison state.
  late final Signal<ChartCurve> _curve = signal(ChartCurve.monotone, name: 'charts.curve');

  // Continuous live stream state (regular cadence + burst appends).
  late final Signal<List<({DateTime time, double a, double b})>> _liveSamples = signal(
    _initialLiveSamples(),
    name: 'charts.live.samples',
  );
  late final Signal<bool> _liveRunning = signal(true, name: 'charts.live.running');
  late final Signal<LiveLineChartDatum?> _liveActive = signal(null, name: 'charts.live.active');
  Timer? _liveTimer;
  var _liveTick = _kLiveSeedCount;
  DateTime _liveLastTime = DateTime.now();

  // Irregular-spacing live stream state.
  late final Signal<List<LiveLineSample>> _irregularSamples = signal(
    _initialIrregularSamples(),
    name: 'charts.live.irregular.samples',
  );
  late final Signal<bool> _irregularRunning = signal(true, name: 'charts.live.irregular.running');
  late final Signal<LiveLineChartDatum?> _irregularActive = signal(null, name: 'charts.live.irregular.active');
  final ChartPinController _irregularPin = ChartPinController();
  Timer? _irregularTimer;
  var _irregularTick = _kIrregularSeedCount;
  var _irregularStepIndex = 0;
  DateTime _irregularLastTime = DateTime.now();

  // Synced sparkline hover state.
  late final Signal<int?> _sparkSyncedHover = signal(null, name: 'charts.spark.synced_hover');

  // Hour bars state.
  late final Signal<ChartRelease> _hourRelease = signal(ChartRelease.pin, name: 'charts.hour.release');
  late final Signal<HourBarDatum?> _hourActive = signal(null, name: 'charts.hour.active');
  final ChartPinController _hourPin = ChartPinController();

  // Ranked bars state.
  late final Signal<int> _rankedStep = signal(0, name: 'charts.ranked.step');
  late final Signal<RankedBarDatum?> _rankedActive = signal(null, name: 'charts.ranked.active');
  final ChartPinController _rankedPin = ChartPinController();

  static const int _kLiveSeedCount = 24;
  static const int _kLiveRetainCount = 60;
  static const Duration _kLiveStep = Duration(milliseconds: 900);
  static const Duration _kLiveWindow = Duration(seconds: 20);

  static const int _kIrregularSeedCount = 16;
  static const int _kIrregularRetainCount = 48;
  static const Duration _kIrregularWindow = Duration(seconds: 18);
  static const List<int> _kIrregularIntervalsMs = [350, 1400, 600, 2100, 450, 1100];

  List<({DateTime time, double a, double b})> _initialLiveSamples() {
    final anchor = _liveLastTime;
    return [
      for (var i = 0; i < _kLiveSeedCount; i++)
        (
          time: anchor.subtract(_kLiveStep * (_kLiveSeedCount - 1 - i)),
          a: 34 + 14 * math.sin(i * 0.45) + (i % 4) * 3.0,
          b: 52 + 10 * math.cos(i * 0.35) + ((i + 1) % 3) * 4.0,
        ),
    ];
  }

  List<LiveLineSample> _initialIrregularSamples() {
    final anchor = _irregularLastTime;
    final offsets = <int>[0];
    for (var i = 1; i < _kIrregularSeedCount; i++) {
      offsets.add(offsets.last + _kIrregularIntervalsMs[(i - 1) % _kIrregularIntervalsMs.length]);
    }
    final total = offsets.last;
    return [
      for (var i = 0; i < _kIrregularSeedCount; i++)
        (
          time: anchor.subtract(Duration(milliseconds: total - offsets[i])),
          value: 44 + 16 * math.sin(i * 0.6) + (i % 3) * 5.0,
        ),
    ];
  }

  void _appendLiveSample({Duration step = _kLiveStep, double spike = 0}) {
    final cur = _liveSamples.peek();
    final i = _liveTick++;
    final now = DateTime.now();
    final minNext = _liveLastTime.add(step);
    final nextTime = now.isAfter(minNext) ? now : minNext;
    _liveLastTime = nextTime;
    final nextA = (36 + 18 * math.sin(i * 0.5) + (i % 5) * 4.2 + spike).clamp(12.0, 145.0);
    final nextB = (54 + 14 * math.cos(i * 0.38) + ((i * 3) % 7) * 2.5 + spike * 0.6).clamp(18.0, 150.0);
    final updated = [...cur, (time: nextTime, a: nextA, b: nextB)];
    _liveSamples.value = updated.length > _kLiveRetainCount
        ? updated.sublist(updated.length - _kLiveRetainCount)
        : updated;
  }

  void _appendLiveBurst() {
    final cur = List<({DateTime time, double a, double b})>.of(_liveSamples.peek());
    const burstSpikes = [18.0, 42.0, 26.0, -8.0, 6.0];
    const burstStep = Duration(milliseconds: 350);
    for (final spike in burstSpikes) {
      final i = _liveTick++;
      final nextTime = _liveLastTime.add(burstStep);
      _liveLastTime = nextTime;
      final nextA = (38 + 16 * math.sin(i * 0.5) + spike).clamp(12.0, 145.0);
      final nextB = (54 + 12 * math.cos(i * 0.38) + spike * 0.6).clamp(18.0, 150.0);
      cur.add((time: nextTime, a: nextA, b: nextB));
    }
    _liveSamples.value = cur.length > _kLiveRetainCount ? cur.sublist(cur.length - _kLiveRetainCount) : cur;
  }

  void _scheduleNextIrregular() {
    _irregularTimer?.cancel();
    final delayMs = _kIrregularIntervalsMs[_irregularStepIndex++ % _kIrregularIntervalsMs.length];
    _irregularTimer = Timer(Duration(milliseconds: delayMs), () {
      if (!mounted) return;
      if (_irregularRunning.peek()) {
        final cur = _irregularSamples.peek();
        final i = _irregularTick++;
        final now = DateTime.now();
        final minNext = _irregularLastTime.add(Duration(milliseconds: delayMs));
        final nextTime = now.isAfter(minNext) ? now : minNext;
        _irregularLastTime = nextTime;
        final nextVal = (46 + 22 * math.sin(i * 0.65) + ((i * 5) % 9) * 2.4).clamp(15.0, 105.0);
        final updated = [...cur, (time: nextTime, value: nextVal)];
        _irregularSamples.value = updated.length > _kIrregularRetainCount
            ? updated.sublist(updated.length - _kIrregularRetainCount)
            : updated;
      }
      _scheduleNextIrregular();
    });
  }

  static String _fmtClock(DateTime t) {
    final h = t.hour.toString().padLeft(2, '0');
    final m = t.minute.toString().padLeft(2, '0');
    final s = t.second.toString().padLeft(2, '0');
    return '$h:$m:$s';
  }

  @override
  void initState() {
    super.initState();
    _liveTimer = Timer.periodic(_kLiveStep, (_) {
      if (!mounted || !_liveRunning.peek()) return;
      _appendLiveSample();
    });
    _scheduleNextIrregular();
  }

  @override
  void dispose() {
    _liveTimer?.cancel();
    _irregularTimer?.cancel();
    super.dispose();
  }

  static const _lineX = <double>[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  static const _lineSnapshots = <({List<double?> tokyo, List<double?> sg, List<double?> direct})>[
    (
      tokyo: [32, 35, 31, 44, 39, 36, 48, 42, 38, 34, 37, 33],
      sg: [62, 58, 64, 71, null, 69, 82, 76, 68, 65, 61, 64],
      direct: [18, 19, 17, 21, 20, 19, 24, 22, 19, 18, 20, 18],
    ),
    (
      tokyo: [28, 30, 42, 58, 49, 41, 35, 33, 39, 46, 38, 31],
      sg: [54, 57, 68, 84, null, 74, 63, 59, 66, 73, 62, 55],
      direct: [16, 18, 22, 27, 23, 20, 19, 17, 21, 24, 19, 17],
    ),
    (
      tokyo: [41, 38, 34, 29, 31, 35, 52, 64, 57, 45, 39, 36],
      sg: [72, 66, 60, 56, null, 62, 79, 91, 83, 71, 67, 63],
      direct: [21, 20, 18, 16, 17, 19, 25, 29, 26, 22, 20, 19],
    ),
  ];

  static const _logX = <double>[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  static const _logValues = <double?>[18, 22, 25, 42, 110, 680, 920, 240, 65, 31, 24, 19];

  static const _curveX = <double>[0, 1, 2, 3, 4, 5, 6, 7];
  static const _curveValues = <double?>[24, 52, 31, 78, 64, 40, 88, 56];

  static List<SparklineDatum> _makeSparkData(int seed, int length, double base, double trend) => [
    for (var i = 0; i < length; i++)
      SparklineDatum(
        label: 'Day ${i + 1}',
        value: (base + trend * i + math.sin(i * 0.7 + seed) * base * 0.12 + math.cos(i * 1.9 + seed * 2) * base * 0.06)
            .roundToDouble(),
      ),
  ];

  static final List<SparklineDatum> _sparkRevenue = _makeSparkData(1, 24, 4200, 40);
  static final List<SparklineDatum> _sparkVisitors = _makeSparkData(2, 24, 1800, -12);
  static final List<SparklineDatum> _sparkOrders = _makeSparkData(3, 18, 120, 2);
  static final List<SparklineDatum> _sparkSyncedOrders = _makeSparkData(3, 24, 120, 2);
  static const int _kManySparklineCount = 24;
  static final List<List<SparklineDatum>> _sparkManyData = [
    for (var i = 0; i < _kManySparklineCount; i++) _makeSparkData(i, 20, 100, (i % 7) - 3),
  ];

  static String _fmtCompact(double value) {
    final abs = value.abs();
    final sign = value < 0 ? '-' : '';
    String trim(double scaled) {
      final s = scaled.toStringAsFixed(1);
      return s.endsWith('.0') ? s.substring(0, s.length - 2) : s;
    }

    if (abs >= 1e9) return '$sign${trim(abs / 1e9)}B';
    if (abs >= 1e6) return '$sign${trim(abs / 1e6)}M';
    if (abs >= 1e3) return '$sign${trim(abs / 1e3)}K';
    return '$sign${trim(abs)}';
  }

  static const _todayHours = <num?>[
    18,
    12,
    8,
    0,
    null,
    null,
    14,
    38,
    92,
    146,
    188,
    210,
    164,
    195,
    240,
    178,
    152,
    130,
    168,
    142,
    96,
    74,
    48,
    28,
  ];

  static const _dst23Values = <num?>[
    22,
    16,
    12,
    14,
    18,
    32,
    64,
    112,
    148,
    162,
    138,
    124,
    156,
    172,
    144,
    118,
    96,
    84,
    72,
    54,
    40,
    32,
    26,
  ];

  static final _dst23Labels = <String>[
    '00:00 PST',
    '01:00 PST',
    // 02:00 skipped on spring-forward
    for (var h = 3; h < 24; h++) '${h.toString().padLeft(2, '0')}:00 PDT',
  ];

  static const _dst25Values = <num?>[
    28,
    46,
    38,
    18,
    12,
    10,
    16,
    34,
    78,
    124,
    158,
    172,
    146,
    162,
    184,
    168,
    140,
    122,
    104,
    88,
    72,
    58,
    44,
    32,
    24,
  ];

  static final _dst25Labels = <String>[
    '00:00 PDT',
    '01:00 PDT',
    '01:00 PST',
    for (var h = 2; h < 24; h++) '${h.toString().padLeft(2, '0')}:00 PST',
  ];

  static const _rankedSnapshots = <List<RankedBarEntry>>[
    [
      RankedBarEntry(id: 'safari', label: 'Safari', lowerBound: 1420, upperBound: 1420),
      RankedBarEntry(id: 'docker', label: 'Docker', lowerBound: 980, upperBound: 1680, partialCount: 3),
      RankedBarEntry(id: 'git', label: 'git', lowerBound: 640, partialCount: 2),
      RankedBarEntry(id: 'slack', label: 'Slack', lowerBound: 410, upperBound: 410),
      RankedBarEntry(id: 'curl', label: 'curl', lowerBound: 120, upperBound: 520, partialCount: 1),
      RankedBarEntry(id: 'mdns', label: 'mDNSResponder'),
    ],
    [
      RankedBarEntry(id: 'docker', label: 'Docker', lowerBound: 1560, upperBound: 1840, partialCount: 1),
      RankedBarEntry(id: 'safari', label: 'Safari', lowerBound: 1180, upperBound: 1180),
      RankedBarEntry(id: 'slack', label: 'Slack', lowerBound: 760, upperBound: 760),
      RankedBarEntry(id: 'git', label: 'git', lowerBound: 520, partialCount: 4),
      RankedBarEntry(id: 'curl', label: 'curl', lowerBound: 290, upperBound: 610, partialCount: 2),
      RankedBarEntry(id: 'mdns', label: 'mDNSResponder'),
    ],
  ];

  static String _fmtMb(num value) {
    final d = value.toDouble();
    return d >= 1000 ? '${(d / 1000).toStringAsFixed(2)} GB' : '${d.toStringAsFixed(0)} MB';
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro:
          'Self-drawn charts on the shared Glaze chart kernel: spring entrance and retargeting, '
          'desktop hover tooltips with edge flip and click-to-pin, touch horizontal scrub without '
          'floating tooltips, and full reduced-motion snapping.',
      children: [
        Section('Line & area', [
          Case(
            'Multi-series, area fill & seam gap',
            DemoColumn(
              stretch: true,
              children: [
                Reactive(
                  builder: (context) {
                    final active = _lineActive.value;
                    if (active == null) {
                      return const Note('Hover or scrub to inspect samples (gap at t=4, seam before t=6).');
                    }
                    final pin = active.pinned ? ' · pinned' : '';
                    final parts = [
                      for (final e in active.values.entries)
                        '${e.key} ${e.value == null ? '—' : '${e.value!.toStringAsFixed(0)} ms'}',
                    ].join('  ·  ');
                    return Note('t+${active.x.toInt()}m$pin — $parts');
                  },
                ),
                Reactive(
                  builder: (context) {
                    final snap = _lineSnapshots[_snapshot.value % _lineSnapshots.length];
                    final release = _lineRelease.value;
                    return GlazeLineChart(
                      x: _lineX,
                      area: true,
                      breakBefore: const {6},
                      release: release,
                      pinController: _linePin,
                      onActiveChanged: (d) => _lineActive.value = d,
                      formatX: (x) => 't+${x.toInt()}m',
                      formatValue: (_, v) => '${v.toStringAsFixed(0)} ms',
                      series: [
                        (name: 'Tokyo', color: t.brand.primary, values: snap.tokyo),
                        (name: 'Singapore', color: t.info.primary, values: snap.sg),
                        (name: 'Direct', color: t.success.primary, values: snap.direct),
                      ],
                    );
                  },
                ),
                Cluster(
                  children: [
                    GlazeButton(
                      label: 'Update data',
                      variant: GlazeButtonVariant.secondary,
                      onPressed: () => _snapshot.value = (_snapshot.peek() + 1) % _lineSnapshots.length,
                    ),
                    GlazeSegmentedControl<ChartRelease>(
                      value: _lineRelease,
                      onValueChange: (v, _) {
                        if (v != null) _lineRelease.value = v;
                      },
                      size: GlazeSizeName.compact,
                      segments: const [
                        GlazeSegment(value: ChartRelease.clear, label: 'Release: clear'),
                        GlazeSegment(value: ChartRelease.pin, label: 'Release: pin'),
                      ],
                    ),
                    GlazeButton(label: 'Clear pin', variant: GlazeButtonVariant.ghost, onPressed: _linePin.clear),
                  ],
                ),
              ],
            ),
            description: 'Singapore has a null gap at t+4m; all series break across the seam before t+6m.',
          ),
          Case(
            'Logarithmic axis',
            GlazeLineChart(
              x: _logX,
              area: true,
              logarithmic: true,
              height: 132,
              formatX: (x) => '#${x.toInt() + 1}',
              formatValue: (_, v) => '${v.toStringAsFixed(0)} ms',
              series: [(name: 'RTT', color: t.warning.primary, values: _logValues)],
            ),
            description: '18 ms baseline beside a 920 ms spike stays legible on a log scale.',
          ),
          Case(
            'Curve interpolation',
            DemoColumn(
              stretch: true,
              children: [
                Reactive(
                  builder: (context) => GlazeLineChart(
                    x: _curveX,
                    curve: _curve.value,
                    height: 108,
                    formatX: (x) => 'x=${x.toInt()}',
                    formatValue: (_, v) => v.toStringAsFixed(0),
                    series: [(name: 'Load', color: t.charts.series1, values: _curveValues)],
                  ),
                ),
                GlazeSegmentedControl<ChartCurve>(
                  value: _curve,
                  onValueChange: (v, _) {
                    if (v != null) _curve.value = v;
                  },
                  size: GlazeSizeName.compact,
                  segments: const [
                    GlazeSegment(value: ChartCurve.monotone, label: 'Monotone'),
                    GlazeSegment(value: ChartCurve.linear, label: 'Linear'),
                    GlazeSegment(value: ChartCurve.step, label: 'Step'),
                    GlazeSegment(value: ChartCurve.catmullRom, label: 'Catmull–Rom'),
                  ],
                ),
              ],
            ),
          ),
          Case(
            'Live stream (continuous scroll & burst)',
            DemoColumn(
              stretch: true,
              children: [
                Reactive(
                  builder: (context) {
                    final active = _liveActive.value;
                    if (active != null) {
                      final pin = active.pinned ? ' · pinned' : '';
                      final parts = [
                        for (final e in active.values.entries)
                          '${e.key} ${e.value == null ? '—' : '${e.value!.toStringAsFixed(1)} ms'}',
                      ].join('  ·  ');
                      return Note('${_fmtClock(active.time)}$pin — $parts');
                    }
                    final last = _liveSamples.value.last;
                    return Note(
                      'Latest ${_fmtClock(last.time)}: ${last.a.toStringAsFixed(0)} ms / '
                      '${last.b.toStringAsFixed(0)} ms',
                    );
                  },
                ),
                Reactive(
                  builder: (context) {
                    final samples = _liveSamples.value;
                    final running = _liveRunning.value;
                    return GlazeLiveLineChart(
                      windowDuration: _kLiveWindow,
                      area: true,
                      height: 132,
                      paused: !running,
                      onActiveChanged: (d) => _liveActive.value = d,
                      formatTime: _fmtClock,
                      formatValue: (_, v) => '${v.toStringAsFixed(1)} ms',
                      series: [
                        (
                          name: 'Primary',
                          color: t.brand.primary,
                          samples: [for (final s in samples) (time: s.time, value: s.a)],
                        ),
                        (
                          name: 'Fallback',
                          color: t.charts.series2,
                          samples: [for (final s in samples) (time: s.time, value: s.b)],
                        ),
                      ],
                    );
                  },
                ),
                Cluster(
                  children: [
                    Reactive(
                      builder: (context) {
                        final running = _liveRunning.value;
                        return GlazeButton(
                          label: running ? 'Pause' : 'Resume',
                          variant: GlazeButtonVariant.secondary,
                          onPressed: () => _liveRunning.value = !running,
                        );
                      },
                    ),
                    GlazeButton(
                      label: 'Burst (+5)',
                      variant: GlazeButtonVariant.secondary,
                      onPressed: _appendLiveBurst,
                    ),
                  ],
                ),
              ],
            ),
            description:
                'Ticker-driven continuous time viewport with head ease (0.08/frame) and y-domain glide; '
                'Burst appends 5 samples at once without jumps.',
          ),
          Case(
            'Live stream (irregular spacing)',
            DemoColumn(
              stretch: true,
              children: [
                Reactive(
                  builder: (context) {
                    final active = _irregularActive.value;
                    if (active != null) {
                      final pin = active.pinned ? ' · pinned' : '';
                      final v = active.values['Throughput'];
                      return Note(
                        '${_fmtClock(active.time)}$pin — '
                        '${v == null ? '—' : '${v.toStringAsFixed(1)} req/s'}',
                      );
                    }
                    final last = _irregularSamples.value.last;
                    return Note(
                      'Irregular cadence (0.35s–2.1s) · latest ${(last.value ?? 0).toStringAsFixed(0)} req/s',
                    );
                  },
                ),
                Reactive(
                  builder: (context) {
                    final samples = _irregularSamples.value;
                    final running = _irregularRunning.value;
                    return GlazeLiveLineChart(
                      windowDuration: _kIrregularWindow,
                      exaggerate: true,
                      area: true,
                      height: 112,
                      paused: !running,
                      release: ChartRelease.pin,
                      pinController: _irregularPin,
                      onActiveChanged: (d) => _irregularActive.value = d,
                      formatTime: _fmtClock,
                      formatValue: (_, v) => '${v.toStringAsFixed(1)} req/s',
                      series: [(name: 'Throughput', color: t.info.primary, samples: samples)],
                    );
                  },
                ),
                Cluster(
                  children: [
                    Reactive(
                      builder: (context) {
                        final running = _irregularRunning.value;
                        return GlazeButton(
                          label: running ? 'Pause' : 'Resume',
                          variant: GlazeButtonVariant.secondary,
                          onPressed: () => _irregularRunning.value = !running,
                        );
                      },
                    ),
                    GlazeButton(label: 'Clear pin', variant: GlazeButtonVariant.ghost, onPressed: _irregularPin.clear),
                  ],
                ),
              ],
            ),
            description: 'Samples arrive at varying intervals (350ms to 2.1s) on a continuous time axis with tight 3% y padding.',
          ),
        ]),
        Section('Sparkline', [
          Case(
            'Overview',
            LayoutBuilder(
              builder: (context, box) {
                final cards = [
                  _SparklineMetricCard(
                    label: 'Revenue',
                    data: _sparkRevenue,
                    kind: SparklineKind.area,
                    color: t.charts.series1,
                    formatValue: _fmtCompact,
                  ),
                  _SparklineMetricCard(
                    label: 'Visitors',
                    data: _sparkVisitors,
                    kind: SparklineKind.line,
                    color: t.charts.series2,
                    endDot: true,
                    formatValue: _fmtCompact,
                  ),
                  _SparklineMetricCard(
                    label: 'Orders',
                    data: _sparkOrders,
                    kind: SparklineKind.bar,
                    color: t.charts.series3,
                    formatValue: _fmtCompact,
                  ),
                ];
                if (box.maxWidth >= 520) {
                  return Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: t.spacing.space3,
                    children: [for (final card in cards) Expanded(child: card)],
                  );
                }
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: t.spacing.space3,
                  children: cards,
                );
              },
            ),
            description: 'Metric card pattern: label, value and delta follow the sparkline hover index.',
            bare: true,
          ),
          Case(
            'Hovered values',
            DemoColumn(
              stretch: true,
              children: [
                for (final row in [
                  (label: 'Revenue', data: _sparkRevenue, color: t.charts.series1),
                  (label: 'Visitors', data: _sparkVisitors, color: t.charts.series2),
                  (label: 'Orders', data: _sparkSyncedOrders, color: t.charts.series3),
                ])
                  Row(
                    spacing: t.spacing.space3,
                    children: [
                      SizedBox(
                        width: 64,
                        child: Text(row.label, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
                      ),
                      Expanded(
                        child: Reactive(
                          builder: (context) => GlazeSparkline(
                            data: row.data,
                            kind: SparklineKind.line,
                            color: row.color,
                            height: 28,
                            hoverIndex: _sparkSyncedHover.value,
                            onHoverChanged: (i) => _sparkSyncedHover.value = i,
                          ),
                        ),
                      ),
                      SizedBox(
                        width: 52,
                        child: Reactive(
                          builder: (context) {
                            final idx = _sparkSyncedHover.value ?? row.data.length - 1;
                            final v = idx < row.data.length ? row.data[idx].value : null;
                            return Text(
                              v == null ? '—' : _fmtCompact(v),
                              textAlign: TextAlign.right,
                              style: t.text.body.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                            );
                          },
                        ),
                      ),
                    ],
                  ),
              ],
            ),
            description: 'Controlled hoverIndex links all three sparklines and updates each row readout together.',
          ),
          Case(
            'Crosshair styles',
            LayoutBuilder(
              builder: (context, box) {
                final items = [
                  for (final item in const [
                    (label: 'dashed', style: SparklineCrosshair.dashed),
                    (label: 'solid', style: SparklineCrosshair.solid),
                    (label: 'gradient', style: SparklineCrosshair.gradient),
                  ])
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: t.spacing.space2,
                      children: [
                        Text(item.label, style: mutedCaption(context)),
                        GlazeSparkline(
                          data: _sparkRevenue,
                          kind: SparklineKind.line,
                          height: 48,
                          crosshair: item.style,
                        ),
                      ],
                    ),
                ];
                if (box.maxWidth >= 420) {
                  return Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: t.spacing.space5,
                    children: [for (final item in items) Expanded(child: item)],
                  );
                }
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: t.spacing.space4,
                  children: items,
                );
              },
            ),
          ),
          Case(
            'Hover feel',
            DemoColumn(
              stretch: true,
              spacing: t.spacing.space4,
              children: [
                LayoutBuilder(
                  builder: (context, box) {
                    final feels = [
                      (label: 'Spring (default)', spring: null as SpringDescription?, transition: true),
                      (
                        label: 'Snappy',
                        spring: const SpringDescription(mass: 1, stiffness: 600, damping: 45),
                        transition: true,
                      ),
                      (label: 'No spring', spring: null as SpringDescription?, transition: false),
                    ];
                    final tiles = [
                      for (final feel in feels)
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          spacing: t.spacing.space2,
                          children: [
                            Text(feel.label, style: mutedCaption(context)),
                            GlazeSparkline(
                              data: _sparkRevenue,
                              kind: SparklineKind.line,
                              height: 48,
                              hoverTransition: feel.transition,
                              springConfig: feel.spring,
                            ),
                          ],
                        ),
                    ];
                    if (box.maxWidth >= 420) {
                      return Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        spacing: t.spacing.space5,
                        children: [for (final tile in tiles) Expanded(child: tile)],
                      );
                    }
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: t.spacing.space4,
                      children: tiles,
                    );
                  },
                ),
                GlazeSparkline(
                  data: _sparkOrders,
                  kind: SparklineKind.bar,
                  height: 40,
                  color: t.charts.series3,
                  hoverTransition: false,
                ),
              ],
            ),
          ),
          Case(
            'Many on one page',
            LayoutBuilder(
              builder: (context, box) {
                final palette = [
                  t.charts.series1,
                  t.charts.series2,
                  t.charts.series3,
                  t.charts.series4,
                  t.charts.series5,
                ];
                const kinds = [SparklineKind.area, SparklineKind.line, SparklineKind.bar];
                final cols = box.maxWidth >= 480 ? 6 : 4;
                final rows = (_kManySparklineCount / cols).ceil();
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: t.spacing.space2,
                  children: [
                    for (var r = 0; r < rows; r++)
                      Row(
                        spacing: t.spacing.space4,
                        children: [
                          for (var c = 0; c < cols; c++)
                            Expanded(
                              child: r * cols + c < _kManySparklineCount
                                  ? GlazeSparkline(
                                      data: _sparkManyData[r * cols + c],
                                      kind: kinds[(r * cols + c) % kinds.length],
                                      color: palette[(r * cols + c) % palette.length],
                                      height: 24,
                                      semanticLabel: 'Sparkline ${r * cols + c + 1}',
                                    )
                                  : const SizedBox.shrink(),
                            ),
                        ],
                      ),
                  ],
                );
              },
            ),
            description: '$_kManySparklineCount interactive sparklines cycling area, line and bar kinds.',
          ),
        ]),
        Section('Hour bars', [
          Case(
            '24-hour traffic (missing hours & current hour)',
            DemoColumn(
              stretch: true,
              children: [
                Reactive(
                  builder: (context) {
                    final active = _hourActive.value;
                    if (active == null) {
                      return const Note('03:00 is zero (min 2px), 04:00–05:00 are missing, 14:00 is ongoing.');
                    }
                    final val = active.value == null ? 'missing' : _fmtMb(active.value!);
                    final status = [if (active.isCurrent) 'ongoing', if (active.pinned) 'pinned'].join(', ');
                    return Note('${active.label} — $val${status.isEmpty ? '' : ' ($status)'}');
                  },
                ),
                Reactive(
                  builder: (context) => GlazeHourBars(
                    values: _todayHours,
                    now: 14,
                    currentColor: t.brand.primary,
                    activeColor: t.brand.primary,
                    release: _hourRelease.value,
                    pinController: _hourPin,
                    onActiveChanged: (d) => _hourActive.value = d,
                    formatValue: _fmtMb,
                  ),
                ),
                Cluster(
                  children: [
                    GlazeSegmentedControl<ChartRelease>(
                      value: _hourRelease,
                      onValueChange: (v, _) {
                        if (v != null) _hourRelease.value = v;
                      },
                      size: GlazeSizeName.compact,
                      segments: const [
                        GlazeSegment(value: ChartRelease.clear, label: 'Release: clear'),
                        GlazeSegment(value: ChartRelease.pin, label: 'Release: pin'),
                      ],
                    ),
                    GlazeButton(label: 'Clear pin', variant: GlazeButtonVariant.ghost, onPressed: _hourPin.clear),
                  ],
                ),
              ],
            ),
          ),
          Case(
            'DST spring-forward (23 hours)',
            GlazeHourBars(values: _dst23Values, labels: _dst23Labels, formatValue: _fmtMb),
            description: 'Skips 02:00 cleanly; BandScale.withGap fills the span.',
            half: true,
          ),
          Case(
            'DST fall-back (25 hours)',
            GlazeHourBars(values: _dst25Values, labels: _dst25Labels, now: 2, formatValue: _fmtMb),
            description: 'Repeated 01:00 PDT / 01:00 PST hours disambiguated in tooltips.',
            half: true,
          ),
        ]),
        Section('Ranked bars', [
          Case(
            '7-day Top apps with partial coverage',
            DemoColumn(
              stretch: true,
              children: [
                Reactive(
                  builder: (context) {
                    final active = _rankedActive.value;
                    if (active == null) {
                      return const Note(
                        'Sorted by provable lower bound; hatched bar marks known upper bound; incomplete stays last.',
                      );
                    }
                    final r = active.row;
                    final pin = active.pinned ? ' · pinned' : '';
                    return Note('${r.entry.label} (#${r.rank + 1}, ${r.coverage.name}$pin) — ${r.valueText}');
                  },
                ),
                Reactive(
                  builder: (context) => GlazeRankedBars(
                    entries: _rankedSnapshots[_rankedStep.value % _rankedSnapshots.length],
                    atLeastLabel: 'at least',
                    incompleteLabel: 'Incomplete data',
                    release: ChartRelease.pin,
                    pinController: _rankedPin,
                    onActiveChanged: (d) => _rankedActive.value = d,
                    formatValue: _fmtMb,
                  ),
                ),
                Cluster(
                  children: [
                    GlazeButton(
                      label: 'Update ranking',
                      variant: GlazeButtonVariant.secondary,
                      onPressed: () => _rankedStep.value = (_rankedStep.peek() + 1) % _rankedSnapshots.length,
                    ),
                    GlazeButton(label: 'Clear pin', variant: GlazeButtonVariant.ghost, onPressed: _rankedPin.clear),
                  ],
                ),
              ],
            ),
          ),
        ]),
      ],
    );
  }
}

/// Gallery-local metric card pattern: label, headline value, directional delta
/// and an interactive [GlazeSparkline] whose hover index drives the readout.
class _SparklineMetricCard extends StatefulWidget {
  const _SparklineMetricCard({
    required this.label,
    required this.data,
    required this.kind,
    required this.color,
    required this.formatValue,
    this.endDot = false,
  });

  final String label;
  final List<SparklineDatum> data;
  final SparklineKind kind;
  final Color color;
  final String Function(double) formatValue;
  final bool endDot;

  @override
  State<_SparklineMetricCard> createState() => _SparklineMetricCardState();
}

class _SparklineMetricCardState extends State<_SparklineMetricCard> with ReactiveState<_SparklineMetricCard> {
  late final Signal<int?> _hover = signal(null, name: 'charts.spark.card_hover');

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final first = widget.data.isEmpty ? null : widget.data.first.value;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: t.colors.card,
        border: Border.all(color: t.colors.border),
        borderRadius: BorderRadius.circular(t.shape.container),
      ),
      child: Padding(
        padding: EdgeInsets.all(t.spacing.space4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: t.spacing.space2,
          children: [
            Reactive(
              builder: (context) {
                final idx = _hover.value ?? (widget.data.length - 1);
                final shown = idx >= 0 && idx < widget.data.length ? widget.data[idx] : null;
                final value = shown?.value;
                final change = (value == null || first == null || first == 0) ? 0.0 : ((value - first) / first) * 100;
                final deltaColor = change >= 0 ? t.success.primary : t.danger.primary;
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: t.spacing.space2,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(widget.label, style: mutedCaption(context)),
                        Text(
                          shown?.label ?? '',
                          style: mutedCaption(context).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                        ),
                      ],
                    ),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      spacing: t.spacing.space2,
                      children: [
                        Text(
                          value == null ? '—' : widget.formatValue(value),
                          style: t.text.heading
                              .weight(GlazeWeight.semibold)
                              .copyWith(fontSize: 24, fontFeatures: const [FontFeature.tabularFigures()]),
                        ),
                        Text(
                          '${change >= 0 ? '↑ ' : '↓ '}${change.abs().toStringAsFixed(1)}%',
                          style: t.text.caption.copyWith(
                            color: deltaColor,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                  ],
                );
              },
            ),
            GlazeSparkline(
              data: widget.data,
              kind: widget.kind,
              color: widget.color,
              height: 40,
              endDot: widget.endDot,
              semanticLabel: widget.label,
              onHoverChanged: (i) => _hover.value = i,
            ),
          ],
        ),
      ),
    );
  }
}
