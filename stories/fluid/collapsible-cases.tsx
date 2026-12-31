import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { CollapsibleHighlight } from '../../src/components/collapsible'

import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
	createCollapsibleController,
} from '../../src/components/collapsible'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Collapsible on UI SDK (docs/ui-sdk-migration/components/collapsible.md): FF's
// disclosure (ThinkingSteps' trigger row and panel) and each of UI SDK's
// documented Collapsible behaviors with Glaze's look.

const s = stylex.create({
	// FF's ThinkingSteps column.
	stage: { width: 320, maxWidth: '100%' },
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	line: { margin: 0 },
	guide: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	// An app's StyleX override on the root (`styles`).
	wide: { minWidth: 240 },
	field: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		color: colors.foreground,
	},
})

const copy = {
	trigger: 'Advanced settings',
	lines: [
		'Requests retry twice before they fail.',
		'Timeouts follow the workspace default of 30 seconds.',
	],
}

function Lines() {
	return (
		<For each={copy.lines}>
			{(line) => <p {...stylex.props(s.line)}>{line}</p>}
		</For>
	)
}

/**
 * FF's disclosure: closed or open by default, with each `highlight`, and
 * `onOpenChangeComplete` reported once the motion has finished.
 */
export function CollapsibleBasic(props: {
	defaultOpen?: boolean
	highlight?: CollapsibleHighlight
}) {
	const [done, setDone] = createSignal('none')
	return (
		<div {...stylex.props(s.stage, s.column)}>
			<Collapsible
				defaultOpen={props.defaultOpen}
				highlight={props.highlight}
				onOpenChangeComplete={(open) => setDone(open ? 'opened' : 'closed')}
			>
				<CollapsibleTrigger label={copy.trigger} />
				<CollapsiblePanel>
					<Lines />
				</CollapsiblePanel>
			</Collapsible>
			<Readout name="complete">{done()}</Readout>
		</div>
	)
}

/**
 * `flush`: removes horizontal padding from both the trigger and the panel body
 * so both align flush with surrounding copy; a default disclosure sits below
 * for comparison.
 */
export function CollapsibleFlush() {
	return (
		<div {...stylex.props(s.stage, s.column)}>
			<p data-testid="flush-guide" {...stylex.props(s.guide)}>
				Aligned section copy
			</p>
			<Collapsible defaultOpen flush>
				<CollapsibleTrigger label="Flush details" />
				<CollapsiblePanel>
					<Lines />
				</CollapsiblePanel>
			</Collapsible>
			<Collapsible defaultOpen>
				<CollapsibleTrigger label="Default details" />
				<CollapsiblePanel>
					<Lines />
				</CollapsiblePanel>
			</Collapsible>
		</div>
	)
}

/** `disabled`: the trigger stays focusable, says so, and never opens. */
export function CollapsibleDisabled() {
	return (
		<div {...stylex.props(s.stage)}>
			<Collapsible disabled>
				<CollapsibleTrigger label="Gift options" />
				<CollapsiblePanel>Add a gift message and wrapping.</CollapsiblePanel>
			</Collapsible>
		</div>
	)
}

/**
 * `open` / `onOpenChange(open, details)` and a `controller` from
 * `createCollapsibleController()`: a button outside toggles it, Done inside
 * closes it, and the reason is reported.
 */
export function CollapsibleController() {
	const codes = createCollapsibleController()
	const [open, setOpen] = createSignal(false)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.stage, s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => codes.toggle()}
			>
				Toggle from outside
			</button>
			<Collapsible
				open={open()}
				onOpenChange={(next, details) => {
					setOpen(next)
					setReason(details.reason)
				}}
				controller={codes}
			>
				<CollapsibleTrigger label="Recovery codes" />
				<CollapsiblePanel>
					<div {...stylex.props(s.column)}>
						<p {...stylex.props(s.line)}>7KQ2-M9XD · P4TR-8HZC</p>
						<button
							type="button"
							{...button({ variant: 'secondary' })}
							onClick={() => codes.close()}
						>
							Done
						</button>
					</div>
				</CollapsiblePanel>
			</Collapsible>
			<Readout name="open">{String(open())}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** `details.cancel()`: the trigger asks to open and the app refuses. */
export function CollapsibleCanceled() {
	const [asked, setAsked] = createSignal(0)
	return (
		<div {...stylex.props(s.stage, s.column)}>
			<Collapsible
				onOpenChange={(_open, details) => {
					setAsked((count) => count + 1)
					details.cancel()
				}}
			>
				<CollapsibleTrigger label="Locked section" />
				<CollapsiblePanel>Never shown.</CollapsiblePanel>
			</Collapsible>
			<Readout name="asked">{String(asked())}</Readout>
		</div>
	)
}

/**
 * `keepMounted`: the closed panel stays in the page, hidden; a field keeps its
 * text. A button follows, where Tab lands past the closed panel.
 */
export function CollapsibleKeepMounted() {
	return (
		<div {...stylex.props(s.stage, s.column)}>
			<Collapsible>
				<CollapsibleTrigger label="Add a delivery note" />
				<CollapsiblePanel keepMounted>
					<label {...stylex.props(s.field)}>
						Delivery note
						<textarea rows={2} />
					</label>
				</CollapsiblePanel>
			</Collapsible>
			<button type="button" {...button({ variant: 'secondary' })}>
				Place order
			</button>
		</div>
	)
}

/** `hiddenUntilFound`: find in page reaches the closed panel and opens it. */
export function CollapsibleHiddenUntilFound() {
	return (
		<div {...stylex.props(s.stage)}>
			<Collapsible>
				<CollapsibleTrigger label="Ingredients" />
				<CollapsiblePanel hiddenUntilFound>
					Flour, butter, brown sugar, eggs, a pinch of cardamom and sea salt.
				</CollapsiblePanel>
			</Collapsible>
		</div>
	)
}

/** Right to left: the chevron points to the start and still turns down. */
export function CollapsibleRtl() {
	return (
		<div dir="rtl" {...stylex.props(s.stage, s.column)}>
			<Collapsible>
				<CollapsibleTrigger label="إعدادات متقدمة" />
				<CollapsiblePanel>تُعاد المحاولة مرتين قبل الفشل.</CollapsiblePanel>
			</Collapsible>
			<Collapsible defaultOpen>
				<CollapsibleTrigger label="الإشعارات" />
				<CollapsiblePanel>تصل الإشعارات إلى البريد.</CollapsiblePanel>
			</Collapsible>
		</div>
	)
}

/**
 * Native attributes and handlers land on UI SDK's parts (the root `<div>`, the
 * trigger `<button>`, the panel `<div>`), the app's handler first: a
 * `preventDefault()` on the trigger's click stops the toggle. `render` changes
 * an element; the panel's children may be a function of its state. `size` pins
 * a density step, and `styles` composes after Glaze's.
 */
export function CollapsibleNativeProps() {
	const [keys, setKeys] = createSignal('none')
	return (
		<div {...stylex.props(s.stage, s.column)}>
			<Collapsible
				id="native-collapsible"
				data-testid="native-root"
				style={{ 'margin-inline-start': '4px' }}
			>
				<CollapsibleTrigger
					label="Shipping"
					data-testid="native-trigger"
					aria-describedby="shipping-hint"
					onKeyDown={(event) => setKeys(event.key)}
				/>
				<CollapsiblePanel
					data-testid="native-panel"
					render={(props) => <section {...props} />}
				>
					{(state) => `Ships in two days (${state.open ? 'open' : 'closed'}).`}
				</CollapsiblePanel>
			</Collapsible>
			<span id="shipping-hint">Rates by weight</span>
			<Collapsible size="compact" styles={s.wide} data-testid="compact-root">
				<CollapsibleTrigger label="Compact" />
				<CollapsiblePanel>Tighter rows.</CollapsiblePanel>
			</Collapsible>
			<Collapsible>
				<CollapsibleTrigger
					label="Blocked by the app"
					onClick={(event) => event.preventDefault()}
				/>
				<CollapsiblePanel>Never shown.</CollapsiblePanel>
			</Collapsible>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
