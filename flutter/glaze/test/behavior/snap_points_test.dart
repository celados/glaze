// Cases for the port of vercel-labs/ui packages/core/src/foundation/motion/snap-points.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE). Upstream
// covers it through drawer-snap-points.test.ts (DOM); these are its rules.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/src/behavior/snap_points.dart';

void main() {
  test('numbers up to 1 are fractions, larger are pixels; content is the sheet', () {
    final r = resolveSnapPoints(
      [SnapPoint.of(0.4), SnapPoint.of(500), SnapPoint.content],
      container: 1000,
      content: 600,
    );
    expect([for (final p in r) p.extent], [400, 500, 600]);
    expect([for (final p in r) p.id], ['0.4', '500px', 'content']);
  });

  test('every point is capped by the content and points within 1px merge, the later naming it', () {
    final r = resolveSnapPoints([SnapPoint.content, SnapPoint.of(1)], container: 600.5, content: 600);
    expect(r, hasLength(1));
    expect(r.single.id, '1');
    expect(r.single.ids, containsAll(['content', '1']));
    expect(findSnapIndex(r, SnapPoint.content), 0);
  });

  test('zero-size points drop; isAtOrBelow compares resolved order', () {
    final r = resolveSnapPoints(
      [const SnapPoint.fraction(0), const SnapPoint.fraction(0.9), const SnapPoint.fraction(0.4)],
      container: 1000,
      content: 1000,
    );
    expect([for (final p in r) p.extent], [400, 900]);
    expect(isAtOrBelow(r, const SnapPoint.fraction(0.4), const SnapPoint.fraction(0.9)), isTrue);
    expect(isAtOrBelow(r, const SnapPoint.fraction(0.9), const SnapPoint.fraction(0.4)), isFalse);
  });
}
