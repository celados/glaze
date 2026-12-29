import 'dart:math' as math;
import 'dart:ui';

/// Interpolation curve for a contiguous chart polyline.
enum ChartCurve { linear, monotone, natural, step, catmullRom }

({List<double> left, List<double> right}) _naturalControls1D(List<double> x) {
  final n = x.length - 1;
  final a = List<double>.filled(n, 0);
  final b = List<double>.filled(n, 0);
  final c = List<double>.filled(n, 0);
  final r = List<double>.filled(n, 0);

  a[0] = 0;
  b[0] = 2;
  c[0] = 1;
  r[0] = x[0] + 2 * x[1];

  for (var i = 1; i < n - 1; i++) {
    a[i] = 1;
    b[i] = 4;
    c[i] = 1;
    r[i] = 4 * x[i] + 2 * x[i + 1];
  }

  a[n - 1] = 2;
  b[n - 1] = 7;
  c[n - 1] = 0;
  r[n - 1] = 8 * x[n - 1] + x[n];

  for (var i = 1; i < n; i++) {
    final f = a[i] / b[i - 1];
    b[i] -= f * c[i - 1];
    r[i] -= f * r[i - 1];
  }

  final left = List<double>.filled(n, 0);
  final right = List<double>.filled(n, 0);
  left[n - 1] = r[n - 1] / b[n - 1];
  for (var i = n - 2; i >= 0; i--) {
    left[i] = (r[i] - c[i] * left[i + 1]) / b[i];
  }
  for (var i = 0; i < n - 1; i++) {
    right[i] = 2 * x[i + 1] - left[i + 1];
  }
  right[n - 1] = (x[n] + left[n - 1]) / 2;
  return (left: left, right: right);
}

({List<Offset> left, List<Offset> right}) _naturalControls(List<Offset> points) {
  final cx = _naturalControls1D([for (final p in points) p.dx]);
  final cy = _naturalControls1D([for (final p in points) p.dy]);
  final n = points.length - 1;
  return (
    left: [for (var i = 0; i < n; i++) Offset(cx.left[i], cy.left[i])],
    right: [for (var i = 0; i < n; i++) Offset(cx.right[i], cy.right[i])],
  );
}

double _monotoneSlope(List<Offset> points, int i) {
  final a = points[i - 1];
  final b = points[i];
  final c = points[i + 1];
  final h = b.dx - a.dx;
  final k = c.dx - b.dx;
  final u = (b.dy - a.dy) / h;
  final v = (c.dy - b.dy) / k;
  return (u.sign + v.sign) * math.min(math.min(u.abs(), v.abs()), ((u * k + v * h) / (2 * (h + k))).abs());
}

({Offset left, Offset right}) _cubicControls(List<Offset> points, int i, ChartCurve curve) {
  final a = points[i - 1];
  final b = points[i];
  if (curve == ChartCurve.monotone) {
    final dx = b.dx - a.dx;
    final secant = (b.dy - a.dy) / dx;
    final m = i == 1 ? (3 * secant - _monotoneSlope(points, i)) / 2 : _monotoneSlope(points, i - 1);
    final n = i == points.length - 1 ? (3 * secant - m) / 2 : _monotoneSlope(points, i);
    return (left: a + Offset(dx / 3, dx * m / 3), right: b - Offset(dx / 3, dx * n / 3));
  }
  // Centripetal Catmull–Rom (alpha = 1/2), endpoint handles at the endpoint.
  final prev = points[math.max(0, i - 2)];
  final next = points[math.min(points.length - 1, i + 1)];
  final h = math.sqrt((a - prev).distance);
  final k = math.sqrt((b - a).distance);
  final j = math.sqrt((next - b).distance);
  final left = h == 0 ? a : a + ((a - prev) / h - (b - prev) / (h + k) + (b - a) / k) * (k / 3);
  final right = j == 0 ? b : b - ((b - a) / k - (next - a) / (k + j) + (next - b) / j) * (k / 3);
  return (left: left, right: right);
}

double _cubicEval(double p0, double p1, double p2, double p3, double t) {
  final mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

double _cubicDeriv(double p0, double p1, double p2, double p3, double t) {
  final mt = 1 - t;
  return 3 * mt * mt * (p1 - p0) + 6 * mt * t * (p2 - p1) + 3 * t * t * (p3 - p2);
}

/// Solves `_cubicEval(p0, p1, p2, p3, t) == target` for `t in [0, 1]` where
/// `p0 <= target <= p3`, using safeguarded Newton–Raphson with bisection fallback.
double _solveCubicT(double p0, double p1, double p2, double p3, double target) {
  var lo = 0.0;
  var hi = 1.0;
  var t = p3 == p0 ? 0.0 : ((target - p0) / (p3 - p0)).clamp(0.0, 1.0);
  for (var iter = 0; iter < 32; iter++) {
    final err = _cubicEval(p0, p1, p2, p3, t) - target;
    if (err.abs() <= 1e-9) return t;
    if (err < 0) {
      lo = t;
    } else {
      hi = t;
    }
    final d = _cubicDeriv(p0, p1, p2, p3, t);
    final next = d.abs() > 1e-12 ? t - err / d : (lo + hi) / 2;
    t = (next > lo && next < hi) ? next : (lo + hi) / 2;
  }
  return t;
}

/// One contiguous run, strictly increasing x. Call separately across seams.
Path curvePath(List<Offset> points, ChartCurve curve) {
  final path = Path();
  if (points.isEmpty) return path;
  path.moveTo(points.first.dx, points.first.dy);

  final natural = curve == ChartCurve.natural && points.length >= 3 ? _naturalControls(points) : null;

  for (var i = 1; i < points.length; i++) {
    final a = points[i - 1];
    final b = points[i];
    if (curve == ChartCurve.linear || (points.length == 2 && curve != ChartCurve.step)) {
      path.lineTo(b.dx, b.dy);
    } else if (curve == ChartCurve.step) {
      final mid = (a.dx + b.dx) / 2;
      path
        ..lineTo(mid, a.dy)
        ..lineTo(mid, b.dy)
        ..lineTo(b.dx, b.dy);
    } else if (natural != null) {
      final left = natural.left[i - 1];
      final right = natural.right[i - 1];
      path.cubicTo(left.dx, left.dy, right.dx, right.dy, b.dx, b.dy);
    } else {
      final controls = _cubicControls(points, i, curve);
      path.cubicTo(controls.left.dx, controls.left.dy, controls.right.dx, controls.right.dy, b.dx, b.dy);
    }
  }
  return path;
}

/// Evaluates the exact `y` coordinate of [curvePath] at pixel [x] for one
/// contiguous run with strictly increasing `dx`.
///
/// Returns `null` when [x] lies outside `[points.first.dx, points.last.dx]`
/// (within a 1e-6 floating-point epsilon).
double? curveYAt(List<Offset> points, ChartCurve curve, double x) {
  if (points.isEmpty) return null;
  if (x < points.first.dx - 1e-6 || x > points.last.dx + 1e-6) return null;
  if (points.length == 1 || x <= points.first.dx) return points.first.dy;
  if (x >= points.last.dx) return points.last.dy;

  var lo = 1;
  var hi = points.length - 1;
  while (lo < hi) {
    final mid = (lo + hi) ~/ 2;
    if (points[mid].dx < x) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  final a = points[lo - 1];
  final b = points[lo];
  final dx = b.dx - a.dx;
  if (curve == ChartCurve.linear || (points.length == 2 && curve != ChartCurve.step)) {
    if (dx == 0) return a.dy;
    final t = ((x - a.dx) / dx).clamp(0.0, 1.0);
    return a.dy + (b.dy - a.dy) * t;
  }
  if (curve == ChartCurve.step) {
    final mid = (a.dx + b.dx) / 2;
    return x <= mid ? a.dy : b.dy;
  }
  final ({Offset left, Offset right}) controls;
  if (curve == ChartCurve.natural) {
    final natural = _naturalControls(points);
    controls = (left: natural.left[lo - 1], right: natural.right[lo - 1]);
  } else {
    controls = _cubicControls(points, lo, curve);
  }
  final t = curve == ChartCurve.monotone
      // Monotone cubic handles sit at a.dx + dx/3 and b.dx - dx/3, so x(t) is exactly linear.
      ? (dx == 0 ? 0.0 : ((x - a.dx) / dx).clamp(0.0, 1.0))
      : _solveCubicT(a.dx, controls.left.dx, controls.right.dx, b.dx, x);
  return _cubicEval(a.dy, controls.left.dy, controls.right.dy, b.dy, t);
}
