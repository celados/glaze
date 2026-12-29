# Waterfall on UI SDK

A new styled component: UI SDK's Waterfall (a treegrid of spans on one time axis) with Glaze's
look. A desktop app needed the network-connection waterfall, so the atomic part is in the library.

| Field            | Value                                                       |
| ---------------- | ----------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/waterfall`                                   |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/waterfall.md`   |
| Twin             | Tree (rows, levels, the turning indicator)                  |
| Styled file      | `src/components/waterfall.tsx`                              |
| Style files      | `src/styles/waterfall.stylex.ts`, `src/stylex/waterfall.ts` |
| Seam             | `src/primitives/waterfall.ts`                               |

## Shape

UI SDK's root props verbatim, plus Glaze's data props; no `children` (Glaze decides the
structure, free-form rows use the primitive):

```tsx
<Waterfall
	aria-label="Network requests"
	items={requests}
	columns={[{ label: 'Size', cell: (item) => sizes[item.value] }]}
	marks={[{ time: 620, label: 'DOMContentLoaded' }]}
	getTone={(item) => (failed(item) ? 'danger' : undefined)}
/>
```

- The header row (name, data columns, timeline with the axis and marks) and one row per span
  whose ancestors are open: the component follows `expanded` (controlled, `defaultExpanded`, or
  what UI SDK commits, after the app's `onExpandedChange`, which may cancel) and renders
  `visibleWaterfallRows`.
- One grid, rows on `subgrid`, so columns line up with no measuring. Tick and mark lines hang
  from the axis over the rendered rows (`--glaze-waterfall-rows`).
- Hover is the sliding fluid hover (`attachFluidHover` over the rows, `fluidHoverStyles`); the chosen row fills itself with `colors.active`.
- The bar is UI SDK's `WaterfallBar` holding a decorative pill; `getTone` fills the pill with a
  status role's `primary`.

## Scenarios

Network requests with columns, a mark and bar labels, a hidden axis; nested trace collapsed,
expanded, selected; keyboard (Up/Down/Left/Right, Enter), reasons reported once; indicator turns
and reduced motion; tones; zoomed `range`; 2,000 spans with the controller; native attributes
and `header={false}`; leak: all in `tests/storybook/waterfall.spec.ts` (the leak case runs on
the production build only).

## Gaps

- No hydration fixture, conformance contract or pending-values case (exempt in the map).
- No "composed from the layers" story.
- Rows render all open spans (no windowing): a very large open trace should be windowed by an
  app on the primitive, as UI SDK's Large Traces example does.
