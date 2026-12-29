import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
	createAccordionController,
} from '../../src/components/accordion'
import { IconPlus } from '../../src/components/icons'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Accordion on UI SDK (docs/ui-sdk-migration/components/accordion.md): each
// story is one of UI SDK's documented Accordion behaviors
// (node_modules/@ui-sdk/solid/docs/components/accordion.md) with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: 360 },
	row: { display: 'flex', gap: 8, flexWrap: 'wrap' },
	text: { margin: 0 },
	field: {
		fontFamily: font.sans,
		fontSize: size.body,
		width: '100%',
		boxSizing: 'border-box',
	},
	after: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
})

type Entry = { value: string; label: string; body: string; disabled?: boolean }

/** One item per entry: the header with its trigger, then the panel. */
function Items(props: { items: readonly Entry[] }) {
	return (
		<For each={props.items}>
			{(item) => (
				<AccordionItem value={item.value} disabled={item.disabled}>
					<AccordionHeader>
						<AccordionTrigger label={item.label} />
					</AccordionHeader>
					<AccordionPanel>
						<p {...stylex.props(s.text)}>{item.body}</p>
					</AccordionPanel>
				</AccordionItem>
			)}
		</For>
	)
}

/**
 * `disabled` on an item, on a single trigger and on the whole accordion:
 * disabled triggers stay focusable and never open.
 */
export function AccordionDisabled() {
	return (
		<div {...stylex.props(s.column)}>
			<Accordion aria-label="Account help">
				<AccordionItem value="history">
					<AccordionHeader>
						<AccordionTrigger label="Can I access my account history?" />
					</AccordionHeader>
					<AccordionPanel>Every order from the last five years.</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="premium" disabled>
					<AccordionHeader>
						<AccordionTrigger label="Premium feature information" />
					</AccordionHeader>
					<AccordionPanel>Priority support and early access.</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="email">
					<AccordionHeader>
						<AccordionTrigger label="How do I update my email?" disabled />
					</AccordionHeader>
					<AccordionPanel>Open Settings, then Account.</AccordionPanel>
				</AccordionItem>
			</Accordion>
			<Accordion disabled defaultValue={['frozen']}>
				<Items
					items={[
						{
							value: 'frozen',
							label: 'Frozen section',
							body: 'The whole accordion is disabled.',
						},
						{ value: 'other', label: 'Another frozen section', body: '—' },
					]}
				/>
			</Accordion>
		</div>
	)
}

const weeks: Entry[] = [
	{
		value: 'week-1',
		label: 'Week 1: Foundations',
		body: 'Set up your editor and write your first script.',
	},
	{
		value: 'week-2',
		label: 'Week 2: Data and types',
		body: 'Strings, numbers, lists and objects.',
	},
	{
		value: 'week-3',
		label: 'Week 3: Control flow',
		body: 'Conditions, loops and functions.',
	},
]

/**
 * A controlled `value` with `multiple`, a `controller` that expands and
 * collapses from outside, and an item that refuses to close (`details.cancel()`
 * in its `onOpenChange`).
 */
export function AccordionController() {
	const syllabus = createAccordionController<string>()
	const [value, setValue] = createSignal<string[]>(['week-1'])
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => syllabus.openAll()}
				>
					Expand all
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => syllabus.closeAll()}
				>
					Collapse all
				</button>
			</div>
			<Accordion
				multiple
				value={value()}
				onValueChange={(next, details) => {
					setValue(next)
					setReason(details.reason)
				}}
				controller={syllabus}
			>
				<For each={weeks}>
					{(week) => (
						<AccordionItem
							value={week.value}
							// Week 3 stays open once opened.
							onOpenChange={(open, details) => {
								if (!open && week.value === 'week-3') details.cancel()
							}}
						>
							<AccordionHeader>
								<AccordionTrigger label={week.label} />
							</AccordionHeader>
							<AccordionPanel>{week.body}</AccordionPanel>
						</AccordionItem>
					)}
				</For>
			</Accordion>
			<Readout name="value">{value().join(',') || 'none'}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** `keepMounted` on one panel keeps a draft while it is closed. */
export function AccordionKeepMounted() {
	return (
		<div {...stylex.props(s.column)}>
			<Accordion defaultValue={['reply']}>
				<AccordionItem value="reply">
					<AccordionHeader>
						<AccordionTrigger label="Reply to this thread" />
					</AccordionHeader>
					<AccordionPanel keepMounted>
						<textarea
							aria-label="Message"
							rows={3}
							{...stylex.props(s.field)}
						/>
					</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="formatting">
					<AccordionHeader>
						<AccordionTrigger label="Formatting" />
					</AccordionHeader>
					<AccordionPanel>Use bold, italics and code.</AccordionPanel>
				</AccordionItem>
			</Accordion>
		</div>
	)
}

/**
 * `hiddenUntilFound`: closed panels stay findable, and a link into one opens
 * it.
 */
export function AccordionFindInPage() {
	return (
		<div {...stylex.props(s.column)}>
			<a href="#refund-timeline">Jump to the refund timeline</a>
			<Accordion hiddenUntilFound>
				<AccordionItem value="fruit">
					<AccordionHeader>
						<AccordionTrigger label="Which fruit do you stock?" />
					</AccordionHeader>
					<AccordionPanel>
						Apples, pears, mangoes and, in summer, pineapple.
					</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="refunds">
					<AccordionHeader>
						<AccordionTrigger label="Refunds" />
					</AccordionHeader>
					<AccordionPanel>
						<p id="refund-timeline" {...stylex.props(s.text)}>
							Timeline: your bank shows the refund 5 to 7 business days later.
						</p>
					</AccordionPanel>
				</AccordionItem>
			</Accordion>
		</div>
	)
}

/**
 * An accordion inside a panel, its headings a level lower (`render` on the
 * header).
 */
export function AccordionNested() {
	return (
		<div {...stylex.props(s.column)}>
			<Accordion defaultValue={['billing']}>
				<AccordionItem value="profile">
					<AccordionHeader>
						<AccordionTrigger label="Profile" />
					</AccordionHeader>
					<AccordionPanel>Your name, photo and email address.</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="billing">
					<AccordionHeader>
						<AccordionTrigger label="Billing" />
					</AccordionHeader>
					<AccordionPanel>
						<Accordion multiple>
							<For
								each={[
									{
										value: 'payment',
										label: 'Payment methods',
										body: 'Visa 4242.',
									},
									{
										value: 'invoices',
										label: 'Invoices',
										body: 'Two years of PDFs.',
									},
								]}
							>
								{(topic) => (
									<AccordionItem value={topic.value}>
										<AccordionHeader render={(props) => <h4 {...props} />}>
											<AccordionTrigger label={topic.label} />
										</AccordionHeader>
										<AccordionPanel>{topic.body}</AccordionPanel>
									</AccordionItem>
								)}
							</For>
						</Accordion>
					</AccordionPanel>
				</AccordionItem>
			</Accordion>
		</div>
	)
}

const tall = [
	'Panels open to their measured height on the fast spring, and close on the fast exit.',
	'The text fades ahead of the clip edge, so a closing panel never shows half a line.',
	'Rows below move with the panel instead of jumping.',
	'Under reduced motion the height lands at once and only the fade stays.',
]

/**
 * The panel's motion, on a tall panel: opening, closing, and either
 * interrupted. A line after the accordion shows the rows below moving with it.
 */
export function AccordionMotion() {
	return (
		<div {...stylex.props(s.column)}>
			<Accordion>
				<AccordionItem value="tall">
					<AccordionHeader>
						<AccordionTrigger label="How does the panel move?" />
					</AccordionHeader>
					<AccordionPanel>
						<For each={tall}>
							{(line) => <p {...stylex.props(s.text)}>{line}</p>}
						</For>
					</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="short">
					<AccordionHeader>
						<AccordionTrigger label="And a short one?" />
					</AccordionHeader>
					<AccordionPanel>One line.</AccordionPanel>
				</AccordionItem>
			</Accordion>
			<p data-testid="after" {...stylex.props(s.after)}>
				Below the accordion
			</p>
		</div>
	)
}

/** Right to left: the chevron points to the line's end, on the left. */
export function AccordionRtl() {
	return (
		<div dir="rtl" {...stylex.props(s.column)}>
			<Accordion defaultValue={['open']}>
				<Items
					items={[
						{ value: 'open', label: 'مفتوح', body: 'هذا القسم مفتوح.' },
						{ value: 'closed', label: 'مغلق', body: 'هذا القسم مغلق.' },
					]}
				/>
			</Accordion>
		</div>
	)
}

/**
 * Native attributes, handlers, `render`, a class function of state, a custom
 * `icon` and the `compact` size on the parts.
 */
export function AccordionNativeProps() {
	const [keys, setKeys] = createSignal('none')
	const [presses, setPresses] = createSignal(0)
	return (
		<div {...stylex.props(s.column)}>
			<Accordion
				data-testid="native-accordion"
				style={{ 'margin-inline-start': '2px' }}
				size="compact"
			>
				<AccordionItem value="one" id="native-item" data-probe="item">
					<AccordionHeader data-probe="header">
						<AccordionTrigger
							label="Native trigger"
							icon={IconPlus}
							data-probe="trigger"
							onKeyDown={(event) => setKeys(event.key)}
							onClick={() => setPresses((n) => n + 1)}
						/>
					</AccordionHeader>
					<AccordionPanel id="native-panel" data-probe="panel">
						Native panel
					</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="two">
					<AccordionHeader>
						<AccordionTrigger
							label="Prevented trigger"
							// The app's handler runs first: preventDefault keeps UI SDK
							// from toggling.
							onClick={(event) => event.preventDefault()}
						/>
					</AccordionHeader>
					<AccordionPanel>Never opens by a press.</AccordionPanel>
				</AccordionItem>
				<AccordionItem value="three">
					<AccordionHeader>
						<AccordionTrigger
							label="Rendered trigger"
							class={(state) => (state.open ? 'app-open' : 'app-closed')}
							render={(props) => (
								<button {...props} data-testid="rendered-trigger" />
							)}
						/>
					</AccordionHeader>
					<AccordionPanel>
						{(state) => `Panel ${state.index + 1} is open`}
					</AccordionPanel>
				</AccordionItem>
			</Accordion>
			<Readout name="keys">{keys()}</Readout>
			<Readout name="presses">{String(presses())}</Readout>
		</div>
	)
}
