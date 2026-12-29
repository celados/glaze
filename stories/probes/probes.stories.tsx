import type { Meta } from 'storybook-solidjs-vite'

import { ActionSwapProbe } from '../previews/action-swap-probe'
import { ButtonProbe } from '../previews/button-preview'
import {
	ChartRegressionsProbe,
	type ChartProbeKind,
} from '../previews/chart-regressions-probe'
import { ConformancePopoverProbe } from '../previews/conformance-popover-probe'
import { DialogCloseGuardProbe } from '../previews/dialog-close-guard-probe'
import { FluidGroupProbe } from '../previews/fluid-group-probe'
import {
	MotionAttachProbe,
	MotionRefProbe,
} from '../previews/motion-attach-probe'
import { PaletteOracleProbe } from '../previews/palette-oracle-probe'
import { PendingValuesProbe } from '../previews/pending-values-probe'
import { previewStory } from '../previews/preview-story'
import { RegionOracleProbe } from '../previews/region-oracle-probe'
import { ScrollAreaFillProbe } from '../previews/scroll-area-fill-probe'
import {
	StyleMergeProbe,
	StyleMergeTextProbe,
} from '../previews/style-merge-probe'
import { SystemThemeProbe } from '../previews/system-theme-probe'
import { TocProbe } from '../previews/toc-probe'
import { TodoMotionProbe } from '../previews/todo-motion-probe'

// Harnesses for e2e checks of motion lifetimes (tests/*.spec.ts), not review
// states: each exposes the hooks its spec drives.
const meta = { title: 'Probes' } satisfies Meta

export default meta

/** Motion attaches after async content commits and disposes on unmount. */
export const MotionAttach = previewStory(() => <MotionAttachProbe />)

/** Ref identity, replacement, clearing and queued disposal. */
export const MotionRefs = previewStory(() => <MotionRefProbe />)

/** Controlled action swap: cancellation, disabled state, refs. */
export const ActionSwap = previewStory(() => <ActionSwapProbe />)

/** Todo list progress updates without replayed entrances. */
export const TodoMotion = previewStory(() => <TodoMotionProbe />)

/** `button()` on native elements: icon stroke cue, extra styles, anchors. */
export const Button = previewStory(() => <ButtonProbe />)

/**
 * DialogContent's development guard: a second ✕ in the body warns (also one
 * mounted later); an icon-only Save and close and a nested dialog's ✕ do not
 * (tests/storybook/dialog-close-guard.spec.ts).
 */
export const DialogCloseGuard = previewStory(() => <DialogCloseGuardProbe />)

/**
 * The `system` mode, gray and brand bundles next to the stock light and dark
 * ones.
 */
export const SystemThemes = previewStory(() => <SystemThemeProbe />)

/**
 * Every stock gray × brand × mode with one probe per `colors`, `brand` and
 * `surfaces` variable (tests/storybook/palette-oracle.spec.ts).
 */
export const PaletteOracle = previewStory(() => <PaletteOracleProbe />)

/**
 * Every ground × the stock brands × mode, each with a Button, Switch,
 * Checkbox, Badge, Progress, a Field with an error and an open Select
 * (tests/storybook/region-oracle.spec.ts). `heavy`: the sweeps give it the
 * ready budget its spec does (tests/diagnostics/sweep.ts).
 */
export const RegionOracle = {
	...previewStory(() => <RegionOracleProbe />),
	tags: ['heavy'],
}

/** The region oracle's pointer cases: the primary Button and the Card. */
export const RegionOraclePointer = {
	...previewStory(() => <RegionOracleProbe pointer />),
	tags: ['heavy'],
}

/**
 * Styled roots whose controlled input is a source still pending: each mounts
 * once with the resolved value and subscribes once.
 */
export const PendingValues = previewStory(() => <PendingValuesProbe />)

/** A horizontal ScrollArea: a `width: 100%` table fills it, a wider one scrolls. */
export const ScrollAreaFill = previewStory(() => <ScrollAreaFillProbe />)

/**
 * UI SDK's bare Popover: the fixture the conformance runner's own test writes a
 * popup contract against (tests/conformance/runner.spec.ts).
 */
export const ConformancePopover = previewStory(() => (
	<ConformancePopoverProbe />
))

/**
 * Switch, Popover and ScrollArea with dynamic StyleX values a CSS text parser
 * truncates (`;` in a data URL, a `url()`, a font name), beside the app's
 * `style` (tests/storybook/style-merge.spec.ts).
 */
export const StyleMerge = previewStory(() => <StyleMergeProbe />)

/**
 * A `style` given as CSS text beside a dynamic recipe: warned about once, in
 * development.
 */
export const StyleMergeText = previewStory(() => <StyleMergeTextProbe />)

/**
 * `motion/group` driven directly: cleanup, arrow keys over a disabled row, a
 * dynamic highlight, the dot's `data-checked`.
 */
export const FluidGroup = previewStory(() => <FluidGroupProbe />)

/** Lifecycle probes for streaming, brushing, markers, measurement and overlay context. */
export const ChartRegressions = previewStory(
	(_, args: { kind: ChartProbeKind }) => (
		<ChartRegressionsProbe kind={args.kind} />
	),
	{
		args: { kind: 'hooks' },
		argTypes: {
			kind: {
				control: 'select',
				options: ['hooks', 'pie', 'markers', 'heatmap', 'paused'],
			},
		},
	},
)

/** Toc scroll under Solid attribution checks with router `data-active` links. */
export const TocDiagnostics = previewStory(() => <TocProbe />)
