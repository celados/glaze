# SegmentedControl on UI SDK

Batch `next-batch/controls` (composites with an indicator, twin Tabs), UI SDK 0.1.0-beta.2
through the repack.

| Field        | Value                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/segmented-control`                                                                      |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/segmented-control.md` (Ark's segment-group)                |
| Files        | `src/{primitives,stylex,components}/segmented-control.ts(x)`, `src/styles/segmented-control.stylex.ts` |

## Shape

```tsx
<SegmentedControl
	aria-label="View"
	value={v()}
	onValueChange={(next) => setV(next)}
>
	<SegmentedControlItem value="list" label="List" icon={IconMenu} />
	<SegmentedControlItem value="grid" label="Grid" icon={IconLayoutGrid} />
</SegmentedControl>
```

- As Tabs renders its indicator inside `TabsList`, the root renders UI SDK's
  `SegmentedControlIndicator` before the items (a decorative part, not exported). It is placed by
  `--segmented-control-indicator-*` (read only) and travels on the `moderate` spring in CSS.
- The look: a muted track (`size.segmentPad`), items on `size.segmentItem`, the pill
  (`layer.indicator`, lifted by `shadows.indicator`). The pill follows shadcn/ui's Tabs trigger
  (new-york-v4 `tabs.tsx`, owner's call 2026-12-09): a soft `shadow-sm` and no ring in light, a
  `border-input` hairline (white 15%, drawn inset) in dark; the same lift on every surface, where
  it used to climb the elevation ladder with a ring. Items withhold `children` (`label`, `icon`).

## Scenarios

| Inherited scenario                                          | Now                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| Default, Disabled                                           | stories Default, Disabled                                                |
| RootProvider: an outside setValue moves the pick            | story Controller; spec                                                   |
| the track owns its padding and has no outer spacing         | the root style (padding, no margin)                                      |
| the selected pill paints under the checked segment          | spec "the pill sits under the checked item…", vertical, form, controller |
| radios, click, arrow keys, disabled, pills cleaned up       | contract and `checkPattern`; spec leak check                             |
| "the track follows the machine orientation (Glaze default)" | dropped: mechanism; `orientation` is UI SDK's prop (story Vertical)      |

## Gaps

- `checkPattern` counts the hidden native radios ([#514](https://github.com/vercel-labs/ui/issues/514));
  its messages quote the item's whole text (both label copies), so the `known` rule allows a
  quoted name.
- The pill's first placement after mount is not animated by design here; no frame-sampling
  test (Tabs has the canonical one).
