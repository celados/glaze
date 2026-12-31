import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	createDrawerController,
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerHandle,
	DrawerTitle,
	DrawerTrigger,
	type SnapPoint,
} from '../../src/components/drawer'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '../../src/components/menu'
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { button } from '../../src/stylex/button'
import { input } from '../../src/stylex/input'
import { Readout } from './input-story'

// Review states of the UI SDK Drawer (docs/ui-sdk-migration/components/drawer.md).
// The e2e is tests/storybook/drawer.spec.ts and
// tests/conformance/drawer.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
	column: { display: 'flex', flexDirection: 'column', gap: 4 },
	scroll: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 'auto',
		minHeight: 0,
	},
	scrollViewport: { flexGrow: 1, minHeight: 0 },
	paragraph: { margin: 0, marginBottom: 12 },
	tall: { height: 'calc(100dvh - 48px)' },
})

const secondary = () => button({ variant: 'secondary' })

function Trigger(props: { label: string }) {
	return (
		<DrawerTrigger
			render={(trigger) => (
				<button {...trigger} {...secondary()}>
					{props.label}
				</button>
			)}
		/>
	)
}

function Done() {
	return (
		<div {...stylex.props(styles.actions)}>
			<DrawerClose
				render={(close) => (
					<button {...close} {...button({ variant: 'primary' })}>
						Done
					</button>
				)}
			/>
		</div>
	)
}

/** A bottom sheet with its grip, a title, a field and Done. */
export function DrawerDefault() {
	return (
		<Drawer>
			<Trigger label="Filters" />
			<DrawerBackdrop />
			<DrawerContent>
				<DrawerHandle aria-label="Resize" />
				<DrawerTitle>Filters</DrawerTitle>
				<DrawerDescription>Narrow down the results.</DrawerDescription>
				<input aria-label="Keyword" {...input()} />
				<Done />
			</DrawerContent>
		</Drawer>
	)
}

export type Side = 'bottom' | 'top' | 'left' | 'right'

/** `side`: the edge the sheet comes from; its inner edge is rounded. */
export function DrawerSides(props: { side: Side }) {
	return (
		<Drawer side={props.side}>
			<Trigger label="Navigation" />
			<DrawerBackdrop />
			<DrawerContent>
				<DrawerTitle>Navigation</DrawerTitle>
				<nav aria-label="Sections" {...stylex.props(styles.column)}>
					<a href="#inbox">Inbox</a>
					<a href="#drafts">Drafts</a>
					<a href="#sent">Sent</a>
				</nav>
				<Done />
			</DrawerContent>
		</Drawer>
	)
}

/**
 * `snapPoints={[0.5, 1]}`: it opens at half the screen; the handle and a drag
 * move it between the points, and `onSnapPointChange` reports each.
 */
export function DrawerSnapPoints() {
	const [point, setPoint] = createSignal<SnapPoint>(0.5)
	return (
		<div {...stylex.props(styles.stage)}>
			<Drawer
				snapPoints={[0.5, 1]}
				snapPoint={point()}
				onSnapPointChange={(next) => setPoint(next)}
			>
				<Trigger label="Details" />
				<DrawerBackdrop />
				<DrawerContent styles={styles.tall}>
					<DrawerHandle aria-label="Resize" />
					<DrawerTitle>Order details</DrawerTitle>
					<DrawerDescription>Drag up for the full list.</DrawerDescription>
					<Done />
				</DrawerContent>
			</Drawer>
			<Readout name="snap">{String(point())}</Readout>
		</div>
	)
}

/** `dismissible={false}`: Escape, an outside press and a swipe are refused. */
export function DrawerNoDismiss() {
	const [refused, setRefused] = createSignal('none')
	return (
		<div {...stylex.props(styles.stage)}>
			<Drawer
				dismissible={false}
				onDismissAttempt={(details) => setRefused(details.reason)}
			>
				<Trigger label="Checkout" />
				<DrawerBackdrop />
				<DrawerContent>
					<DrawerHandle aria-label="Resize" />
					<DrawerTitle>Checkout</DrawerTitle>
					<Done />
				</DrawerContent>
			</Drawer>
			<Readout name="refused">Refused: {refused()}</Readout>
		</div>
	)
}

const notes = Array.from(
	{ length: 32 },
	(_, i) =>
		`Note ${i + 1}. Dragging a list scrolls it until it reaches the top; then the same gesture moves the sheet.`,
)

/** Long content in a Glaze ScrollArea that fills the rest of the sheet. */
export function DrawerScrollable(props: { side: Side }) {
	return (
		<Drawer side={props.side}>
			<Trigger label="Release notes" />
			<DrawerBackdrop />
			<DrawerContent initialFocus="content">
				<DrawerHandle aria-label="Resize" />
				<DrawerTitle>Release notes</DrawerTitle>
				<ScrollArea styles={styles.scroll}>
					<ScrollAreaViewport
						role="region"
						aria-label="Notes"
						styles={styles.scrollViewport}
					>
						<ScrollAreaContent>
							<For each={notes}>
								{(note) => <p {...stylex.props(styles.paragraph)}>{note}</p>}
							</For>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<Done />
			</DrawerContent>
		</Drawer>
	)
}

type PhotoAction = 'share' | 'duplicate' | 'delete' | 'cancel'

/**
 * An action sheet from `createDrawerController()`: `open()` resolves with the
 * chosen Close part's `value`.
 */
export function DrawerController() {
	const sheet = createDrawerController<undefined, PhotoAction>()
	const [chose, setChose] = createSignal('none')
	const action = (value: PhotoAction, label: string) => (
		<DrawerClose
			value={value}
			render={(close) => (
				<button {...close} {...button({ variant: 'ghost' })}>
					{label}
				</button>
			)}
		/>
	)
	return (
		<div {...stylex.props(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={async () => {
					const { returnValue = 'cancel' } = await sheet.open()
					setChose(returnValue)
				}}
			>
				Photo options
			</button>
			<Readout name="chose" label="Chose">
				{chose()}
			</Readout>
			<Drawer controller={sheet}>
				<DrawerBackdrop />
				<DrawerContent>
					<DrawerTitle>Beach.jpg</DrawerTitle>
					<div {...stylex.props(styles.column)}>
						{action('share', 'Share')}
						{action('duplicate', 'Duplicate')}
						{action('delete', 'Delete')}
						{action('cancel', 'Cancel')}
					</div>
				</DrawerContent>
			</Drawer>
		</div>
	)
}

/** A Menu, a Popover and a Select inside the sheet. */
export function DrawerNestedOverlays() {
	const [picked, setPicked] = createSignal('none')
	return (
		<Drawer>
			<Trigger label="Edit" />
			<DrawerBackdrop />
			<DrawerContent>
				<DrawerHandle aria-label="Resize" />
				<DrawerTitle>Edit</DrawerTitle>
				<div {...stylex.props(styles.stage)}>
					<Menu onAction={(value) => setPicked(value)}>
						<MenuTrigger
							render={(trigger) => (
								<button {...trigger} {...secondary()}>
									Insert
								</button>
							)}
						/>
						<MenuContent>
							<MenuItem value="image" label="Image" />
							<MenuItem value="table" label="Table" />
						</MenuContent>
					</Menu>
					<Popover>
						<PopoverTrigger
							render={(trigger) => (
								<button {...trigger} {...secondary()}>
									Format
								</button>
							)}
						/>
						<PopoverContent>
							<PopoverTitle>Format</PopoverTitle>
							<input aria-label="Font size" value="13" {...input()} />
						</PopoverContent>
					</Popover>
					<Select items={['Draft', 'Final']} defaultValue="Draft">
						<SelectTrigger aria-label="Status" />
						<SelectContent />
					</Select>
				</div>
				<Readout name="picked" label="Picked">
					{picked()}
				</Readout>
				<Done />
			</DrawerContent>
		</Drawer>
	)
}
