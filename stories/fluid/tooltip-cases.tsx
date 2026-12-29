import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, For } from 'solid-js'

import {
	IconBookmark,
	IconCopy,
	IconPencil,
	IconTrash,
} from '../../src/components/icons'
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	createTooltipController,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '../../src/components/tooltip'
import { colors } from '../../src/styles/tokens.stylex'
import { button, buttonStyle } from '../../src/stylex/button'
import { Readout } from './input-story'

// Review states of the UI SDK Tooltip (docs/ui-sdk-migration/components/tooltip.md).
// The e2e is tests/storybook/tooltip.spec.ts and
// tests/conformance/tooltip.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	toolbar: { display: 'flex', gap: 4 },
	cross: {
		display: 'grid',
		placeItems: 'center',
		paddingBlock: 120,
		paddingInline: 200,
	},
	anchor: {
		width: 240,
		padding: 12,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
		borderRadius: 8,
	},
})

const iconButton = () => button({ variant: 'ghost', iconOnly: true })

/** An icon button the tooltip names (it has no name of its own). */
export function TooltipBasic() {
	return (
		<div {...stylex.props(styles.stage)}>
			<Tooltip>
				<TooltipTrigger
					render={(trigger) => (
						<button {...trigger} {...iconButton()}>
							<IconBookmark {...buttonStyle().icon()} />
						</button>
					)}
				/>
				<TooltipContent>Add to library</TooltipContent>
			</Tooltip>
			<button type="button" {...button({ variant: 'secondary' })}>
				After
			</button>
		</div>
	)
}

/** A button with a name: the tooltip describes it. */
export function TooltipDescription() {
	return (
		<Tooltip>
			<TooltipTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Share
					</button>
				)}
			/>
			<TooltipContent>Anyone with the link can view</TooltipContent>
		</Tooltip>
	)
}

/** The root's `shortcut`: a keycap after the text, `aria-keyshortcuts`. */
export function TooltipShortcutCase() {
	return (
		<Tooltip shortcut="mod+s">
			<TooltipTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Save
					</button>
				)}
			/>
			<TooltipContent>Save the draft</TooltipContent>
		</Tooltip>
	)
}

export type Side = 'top' | 'right' | 'bottom' | 'left'

/** `side` on the content (top by default). */
export function TooltipSides(props: { side: Side }) {
	return (
		<div {...stylex.props(styles.cross)}>
			<Tooltip defaultOpen>
				<TooltipTrigger
					render={(trigger) => (
						<button {...trigger} {...button({ variant: 'secondary' })}>
							Placed
						</button>
					)}
				/>
				<TooltipContent side={props.side}>On the {props.side}</TooltipContent>
			</Tooltip>
		</div>
	)
}

const tools = [
	{ label: 'Edit', Icon: IconPencil },
	{ label: 'Duplicate', Icon: IconCopy },
	{ label: 'Delete', Icon: IconTrash },
]

/**
 * A toolbar: once one tooltip shows, the next opens at once (no enter) and only
 * one is open at a time.
 */
export function TooltipGroup() {
	return (
		<div role="toolbar" aria-label="Row" {...stylex.props(styles.toolbar)}>
			<For each={tools}>
				{(tool) => (
					<Tooltip>
						<TooltipTrigger
							render={(trigger) => (
								<button {...trigger} {...iconButton()}>
									<tool.Icon {...buttonStyle().icon()} />
								</button>
							)}
						/>
						<TooltipContent>{tool.label}</TooltipContent>
					</Tooltip>
				)}
			</For>
		</div>
	)
}

/**
 * A control unavailable for a reason: UI SDK's button, `disabled` and
 * `focusableWhenDisabled`, says so with `aria-disabled`, stays focusable and
 * hoverable so the tooltip can say why, and ignores its presses.
 */
export function TooltipDisabledButton() {
	const [presses, setPresses] = createSignal(0)
	return (
		<div {...stylex.props(styles.stage)}>
			<Tooltip>
				<TooltipTrigger
					render={(trigger) => (
						<Button
							{...trigger}
							disabled
							focusableWhenDisabled
							onClick={() => setPresses(presses() + 1)}
							{...button({ variant: 'primary' })}
						>
							Publish
						</Button>
					)}
				/>
				<TooltipContent>Add a title first</TooltipContent>
			</Tooltip>
			<Readout name="presses">{presses()}</Readout>
		</div>
	)
}

/** `anchor`: placed against another element than its trigger. */
export function TooltipAnchor() {
	const [field, setField] = createSignal<HTMLDivElement>()
	return (
		<div ref={setField} {...stylex.props(styles.anchor)}>
			<Tooltip>
				<TooltipTrigger
					render={(trigger) => (
						<button
							{...trigger}
							{...button({ variant: 'ghost', size: 'compact' })}
						>
							Help
						</button>
					)}
				/>
				<TooltipContent anchor={field()} side="bottom">
					Your name as others see it
				</TooltipContent>
			</Tooltip>
		</div>
	)
}

/**
 * A tooltip on a popover's trigger: hovering shows the tooltip, pressing opens
 * the popover; the button is named by the tooltip.
 */
export function TooltipOnPopoverTrigger() {
	return (
		<Popover>
			<Tooltip>
				<TooltipTrigger
					render={(trigger) => (
						<PopoverTrigger
							{...trigger}
							render={(popover) => (
								<button {...popover} {...iconButton()}>
									<IconBookmark {...buttonStyle().icon()} />
								</button>
							)}
						/>
					)}
				/>
				<TooltipContent>Bookmarks</TooltipContent>
			</Tooltip>
			<PopoverContent>
				<PopoverTitle>Bookmarks</PopoverTitle>
			</PopoverContent>
		</Popover>
	)
}

/**
 * `createTooltipController()`: one tooltip shared by many triggers, each
 * passing its label as the `payload`.
 */
export function TooltipController() {
	const tip = createTooltipController<string>()
	return (
		<div {...stylex.props(styles.toolbar)}>
			<For each={tools}>
				{(tool) => (
					<TooltipTrigger
						controller={tip}
						payload={tool.label}
						aria-label={tool.label}
						render={(trigger) => (
							<button {...trigger} {...iconButton()}>
								<tool.Icon {...buttonStyle().icon()} />
							</button>
						)}
					/>
				)}
			</For>
			<Tooltip controller={tip}>
				<TooltipContent<string>>
					{(state) => `${state.payload ?? ''} this row`}
				</TooltipContent>
			</Tooltip>
		</div>
	)
}
