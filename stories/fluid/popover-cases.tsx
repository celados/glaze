import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { Checkbox } from '../../src/components/checkbox'
import {
	createPopoverController,
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { motionTheme } from '../../src/styles/motion-theme'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { input } from '../../src/stylex/input'
import { Readout } from './input-story'
import { retunedModerate } from './popover-motion-data'

// Glaze-only review states of the UI SDK Popover (docs/ui-sdk-migration/components/
// popover.md). The fixture states (Default, Open, Top, Tall) live in
// stories/previews/fluid-fixture-overlays.tsx; the e2e is
// tests/storybook/popover.spec.ts and tests/conformance/popover.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	cross: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, auto)',
		gap: 24,
		placeItems: 'center',
		// Room for a 320px panel on every side of the trigger.
		paddingBlock: 160,
		paddingInline: 300,
	},
	center: { gridColumn: 2 },
	output: { color: colors.mutedForeground, fontSize: size.caption },
	actions: { display: 'flex', gap: 8, marginTop: 8 },
	scroller: {
		height: 220,
		width: 360,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: 8,
		padding: 16,
		// Text styles the panel must not inherit: it renders in place.
		textAlign: 'center',
		textTransform: 'uppercase',
		whiteSpace: 'nowrap',
	},
	spacer: { height: 160, color: colors.mutedForeground },
})

const secondary = () => button({ variant: 'secondary' })
const primary = () => button({ variant: 'primary', size: 'compact' })

export type Side = 'top' | 'right' | 'bottom' | 'left'
export type Align = 'start' | 'center' | 'end'

/** One trigger and panel; the args pick `side` and `align`. */
export function PopoverPlacement(props: { side: Side; align: Align }) {
	return (
		<div {...stylex.attrs(styles.cross)}>
			<div {...stylex.attrs(styles.center)}>
				<Popover>
					<PopoverTrigger
						render={(trigger) => (
							<button {...trigger} {...secondary()}>
								Delivery
							</button>
						)}
					/>
					<PopoverContent side={props.side} align={props.align}>
						<PopoverTitle>Delivery window</PopoverTitle>
						<PopoverDescription>
							Arrives Tuesday, 9 AM to noon.
						</PopoverDescription>
					</PopoverContent>
				</Popover>
			</div>
		</div>
	)
}

/** A popover on each side of its trigger. */
export function PopoverSides() {
	const sides: Side[] = ['top', 'left', 'right', 'bottom']
	return (
		<div {...stylex.attrs(styles.cross)}>
			<For each={sides}>
				{(side) => (
					<div {...stylex.attrs(styles.center)}>
						<Popover>
							<PopoverTrigger
								render={(trigger) => (
									<button {...trigger} {...secondary()}>
										{side}
									</button>
								)}
							/>
							<PopoverContent side={side}>
								<PopoverTitle>Opens {side}</PopoverTitle>
								<PopoverDescription>
									It flips when there is no room.
								</PopoverDescription>
							</PopoverContent>
						</Popover>
					</div>
				)}
			</For>
		</div>
	)
}

export type ModalMode = 'false' | 'trap-focus' | 'true'

/** `modal`: non-modal (default), focus trapped, or the page inert. */
export function PopoverModal(props: { modal: ModalMode }) {
	const modal = () =>
		props.modal === 'true'
			? true
			: props.modal === 'false'
				? false
				: 'trap-focus'
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button type="button" {...secondary()}>
				Before
			</button>
			<Popover modal={modal()}>
				<PopoverTrigger
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
							Add comment
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>Add a comment</PopoverTitle>
					<input aria-label="Comment" value="Looks good." {...input()} />
					<div {...stylex.attrs(styles.actions)}>
						<PopoverClose
							render={(close) => (
								<button
									{...close}
									{...button({ variant: 'ghost', size: 'compact' })}
								>
									Cancel
								</button>
							)}
						/>
						<PopoverClose
							render={(close) => (
								<button {...close} {...primary()}>
									Comment
								</button>
							)}
						/>
					</div>
				</PopoverContent>
			</Popover>
			<button type="button" {...secondary()}>
				After
			</button>
		</div>
	)
}

/**
 * Controlled: `open` / `onOpenChange(open, details)`. A button outside sets
 * `open` directly (no `onOpenChange` fires), and the log shows each change.
 */
export function PopoverControlled() {
	const [open, setOpen] = createSignal(false)
	const [log, setLog] = createSignal('none')
	let toggle: HTMLButtonElement | undefined
	return (
		<div {...stylex.attrs(styles.column)}>
			<div {...stylex.attrs(styles.stage)}>
				<button
					type="button"
					data-testid="toggle-open"
					ref={toggle}
					{...secondary()}
					onClick={() => setOpen(!open())}
				>
					{open() ? 'Close from outside' : 'Open from outside'}
				</button>
				<Popover
					open={open()}
					onOpenChange={(next, details) => {
						// A press on the outside button is not a dismissal: it sets
						// `open` itself (UI SDK's controlled example).
						const target = details.event?.target
						if (target instanceof Node && toggle?.contains(target))
							return details.cancel()
						setOpen(next)
						setLog(`${next ? 'open' : 'close'}:${details.reason}`)
					}}
				>
					<PopoverTrigger
						render={(trigger) => (
							<button {...trigger} {...secondary()}>
								Set status
							</button>
						)}
					/>
					<PopoverContent data-testid="controlled-content">
						<PopoverTitle>Set a status</PopoverTitle>
						<input aria-label="Status" value="In a meeting" {...input()} />
						<PopoverClose
							render={(close) => (
								<button {...close} {...primary()}>
									Save
								</button>
							)}
						/>
					</PopoverContent>
				</Popover>
			</div>
			<Readout name="state">{open() ? 'open' : 'closed'}</Readout>
			<Readout name="log">{log()}</Readout>
		</div>
	)
}

/**
 * `dismissible={false}`: Escape, an outside press and focus leaving keep it
 * open and report `onDismissAttempt`; the Close part still closes it.
 */
export function PopoverNoDismiss() {
	const [attempt, setAttempt] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.column)}>
			<Popover
				dismissible={false}
				onDismissAttempt={(details) => setAttempt(details.reason)}
			>
				<PopoverTrigger
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
							Edit label
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>Edit label</PopoverTitle>
					<PopoverClose
						render={(close) => (
							<button {...close} {...primary()}>
								Done
							</button>
						)}
					/>
				</PopoverContent>
			</Popover>
			<Readout name="attempt">{attempt()}</Readout>
		</div>
	)
}

type Member = { name: string; role: string }

/**
 * `createPopoverController()`: triggers outside the root (one per row, each
 * with its `payload`) and a button that opens it from code; the content reads
 * the payload from its state.
 */
export function PopoverController() {
	const popover = createPopoverController<Member>()
	const members: Member[] = [
		{ name: 'Inès Moreau', role: 'Editor' },
		{ name: 'Kofi Mensah', role: 'Viewer' },
	]
	const [result, setResult] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.column)}>
			<div {...stylex.attrs(styles.stage)}>
				<button
					type="button"
					{...secondary()}
					onClick={async (event) => {
						const closed = await popover.open({
							payload: members[1],
							anchor: event.currentTarget,
						})
						setResult(closed.reason)
					}}
				>
					Open from outside
				</button>
				<For each={members}>
					{(member) => (
						<PopoverTrigger
							controller={popover}
							payload={member}
							render={(trigger) => (
								<button {...trigger} {...secondary()}>
									Edit {member.name}
								</button>
							)}
						/>
					)}
				</For>
			</div>
			<Popover controller={popover}>
				<PopoverContent<Member> align="start">
					{(state) => (
						<>
							<PopoverTitle>{state.payload?.name ?? 'Nobody'}</PopoverTitle>
							<PopoverDescription>
								Role: {state.payload?.role}
							</PopoverDescription>
						</>
					)}
				</PopoverContent>
			</Popover>
			<Readout name="result" label="Result">
				{result()}
			</Readout>
		</div>
	)
}

/**
 * The trigger inside a scrolling region that centers, uppercases and does not
 * wrap its text: the panel follows the trigger as it scrolls, and starts from
 * the page's text defaults (it renders in place, inside the region).
 */
export function PopoverInScroll() {
	return (
		<ScrollArea styles={styles.scroller}>
			<ScrollAreaViewport data-testid="scroller">
				<ScrollAreaContent>
					<p {...stylex.attrs(styles.spacer)}>Scroll down to the trigger.</p>
					<Popover>
						<PopoverTrigger
							render={(trigger) => (
								<button {...trigger} {...secondary()}>
									Details
								</button>
							)}
						/>
						<PopoverContent>
							<PopoverTitle>Project details</PopoverTitle>
							<PopoverDescription>Last updated today.</PopoverDescription>
						</PopoverContent>
					</Popover>
					<p {...stylex.attrs(styles.spacer)}>More content below.</p>
					<p {...stylex.attrs(styles.spacer)}>The end.</p>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}

/** A popover opened from inside another: Escape closes only the inner one. */
export function PopoverNested() {
	return (
		<Popover>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...secondary()}>
						Settings
					</button>
				)}
			/>
			<PopoverContent>
				<PopoverTitle>Settings</PopoverTitle>
				<PopoverDescription>Some options have more detail.</PopoverDescription>
				<Popover>
					<PopoverTrigger
						render={(trigger) => (
							<button {...trigger} {...secondary()}>
								Advanced
							</button>
						)}
					/>
					<PopoverContent side="right" align="start">
						<PopoverTitle>Advanced</PopoverTitle>
						<PopoverClose
							render={(close) => (
								<button {...close} {...primary()}>
									Got it
								</button>
							)}
						/>
					</PopoverContent>
				</Popover>
			</PopoverContent>
		</Popover>
	)
}

/**
 * Native attributes and handlers reach the host elements: `id`, `data-*`,
 * `aria-*`, `style` and handlers, the caller's handler first. With "Keep open
 * on Escape" checked, the panel's `onKeyDown` calls `preventDefault()` on
 * Escape, which stops the built-in dismissal.
 */
export function PopoverNative() {
	const [keep, setKeep] = createSignal(false)
	const [keys, setKeys] = createSignal(0)
	return (
		<div {...stylex.attrs(styles.column)}>
			<Checkbox
				label="Keep open on Escape"
				checked={keep()}
				onCheckedChange={(checked) => setKeep(checked === true)}
			/>
			<Popover>
				<PopoverTrigger
					id="native-trigger"
					data-probe="trigger"
					aria-describedby="native-hint"
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
							Native
						</button>
					)}
				/>
				<p id="native-hint" {...stylex.attrs(styles.output)}>
					Opens a panel with forwarded attributes.
				</p>
				<PopoverContent
					id="native-content"
					data-probe="content"
					aria-label="Native panel"
					class="native-class"
					style={{ '--native-probe': '7' }}
					onKeyDown={(event) => {
						setKeys(keys() + 1)
						if (keep() && event.key === 'Escape') event.preventDefault()
					}}
				>
					<PopoverTitle data-probe="title">Forwarded</PopoverTitle>
					<PopoverDescription data-probe="description">
						Keys pressed here: {keys()}
					</PopoverDescription>
					<PopoverClose
						data-probe="close"
						render={(close) => (
							<button {...close} {...primary()}>
								Close
							</button>
						)}
					/>
				</PopoverContent>
			</Popover>
		</div>
	)
}

const dynamic = stylex.create({
	width: (width: number) => ({ width, maxWidth: width }),
	inset: (inset: number) => ({ padding: inset }),
})

/**
 * Dynamic StyleX recipes on the panel (`styles`) and its body
 * (`contentStyles`): the class and the inline custom properties a dynamic
 * recipe yields both reach the element, beside the caller's own `style` (here a
 * function of the content state).
 */
export function PopoverDynamicStyles(props: { width: number; inset: number }) {
	return (
		<Popover defaultOpen>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...secondary()}>
						Resize
					</button>
				)}
			/>
			<PopoverContent
				styles={dynamic.width(props.width)}
				contentStyles={dynamic.inset(props.inset)}
				style={(state) => ({ '--probe-open': state.open ? '1' : '0' })}
			>
				<PopoverTitle>Dynamic width</PopoverTitle>
				<PopoverDescription>
					{props.width}px wide, {props.inset}px inset.
				</PopoverDescription>
			</PopoverContent>
		</Popover>
	)
}

export type Presentation = 'popover' | 'sheet' | 'auto'

/**
 * `presentation`: a floating panel (`popover`), a sheet from the bottom edge
 * (`sheet`), or a sheet on small touch screens only (`auto`).
 */
export function PopoverPresentation(props: { presentation: Presentation }) {
	return (
		<Popover presentation={props.presentation}>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...secondary()}>
						Add reminder
					</button>
				)}
			/>
			<PopoverContent>
				<PopoverTitle>New reminder</PopoverTitle>
				<PopoverDescription>
					We will notify you at the time you pick.
				</PopoverDescription>
				<input
					aria-label="Remind me to"
					value="Send the roadmap"
					{...input()}
				/>
				<div {...stylex.attrs(styles.actions)}>
					<PopoverClose
						render={(close) => (
							<button
								{...close}
								{...button({ variant: 'ghost', size: 'compact' })}
							>
								Cancel
							</button>
						)}
					/>
					<PopoverClose
						render={(close) => (
							<button {...close} {...primary()}>
								Save
							</button>
						)}
					/>
				</div>
			</PopoverContent>
		</Popover>
	)
}

/**
 * A region themed with `motionTheme()`: the `moderate` tier retuned (0.4s,
 * bounce 0.3, 0.3s exit). The panel's CSS enter and exit follow it.
 */
export function PopoverRetunedMotion() {
	return (
		<div style={motionTheme({ moderate: retunedModerate })}>
			<Popover>
				<PopoverTrigger
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
							Retuned
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>Retuned motion</PopoverTitle>
					<PopoverDescription>
						Enters on a 0.4s spring with bounce, leaves in 0.3s.
					</PopoverDescription>
				</PopoverContent>
			</Popover>
		</div>
	)
}

/**
 * `openOnHover`: resting the pointer on the trigger opens it (after `delay`),
 * leaving it and the panel closes it (after `closeDelay`); pressing the trigger
 * still opens it. Focus stays where it was.
 */
export function PopoverHover() {
	return (
		<Popover openOnHover delay={200} closeDelay={150}>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...secondary()}>
						@kofi
					</button>
				)}
			/>
			<PopoverContent>
				<PopoverTitle>Kofi Mensah</PopoverTitle>
				<PopoverDescription>Design engineer, Accra.</PopoverDescription>
				<PopoverClose
					render={(close) => (
						<button {...close} {...primary()}>
							Follow
						</button>
					)}
				/>
			</PopoverContent>
		</Popover>
	)
}

/**
 * `keepMounted`: the closed panel stays in the page, hidden, and enters and
 * leaves on the same CSS motion. Not a way to animate (UI SDK holds the exit
 * either way); for content that must keep its state while closed.
 */
export function PopoverKeepMounted() {
	return (
		<Popover>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...secondary()}>
						Notes
					</button>
				)}
			/>
			<PopoverContent keepMounted>
				<PopoverTitle>Notes</PopoverTitle>
				<textarea aria-label="Note" {...input({ multiline: true })} />
			</PopoverContent>
		</Popover>
	)
}
