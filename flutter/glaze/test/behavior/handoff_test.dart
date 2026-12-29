// The decision ported from vercel-labs/ui packages/core/src/foundation/motion/handoff.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE). Upstream
// tests it through content-scroll.ts in machine.test.ts; these are the same cases
// as decisions.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/src/behavior/handoff.dart';

void main() {
  HandoffOwner decide({required bool up, required bool atStart, required bool atLargest, bool expand = true}) =>
      handoff(towardMore: up, scrollAtStart: atStart, atLargest: atLargest, expandOnScroll: expand);

  test('pulling down on scrolled content scrolls it first', () {
    expect(decide(up: false, atStart: false, atLargest: true), HandoffOwner.scroll);
  });
  test('pulling down with the content at its start moves the sheet', () {
    expect(decide(up: false, atStart: true, atLargest: true), HandoffOwner.sheet);
  });
  test('pushing up below the largest snap point expands the sheet first', () {
    expect(decide(up: true, atStart: true, atLargest: false), HandoffOwner.sheet);
    expect(decide(up: true, atStart: false, atLargest: false), HandoffOwner.sheet);
  });
  test('pushing up at the largest snap point scrolls the content', () {
    expect(decide(up: true, atStart: true, atLargest: true), HandoffOwner.scroll);
  });
  test('without expandOnScroll, pushing up always scrolls', () {
    expect(decide(up: true, atStart: true, atLargest: false, expand: false), HandoffOwner.scroll);
  });
}
