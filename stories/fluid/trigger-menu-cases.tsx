import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Field, FieldControl, FieldLabel } from '../../src/components/field'
import { IconFile, IconUser } from '../../src/components/icons'
import {
	createTriggerMenuController,
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuEmpty,
	TriggerMenuGroup,
	TriggerMenuGroupLabel,
	TriggerMenuHint,
	TriggerMenuInput,
	TriggerMenuItem,
	TriggerMenuList,
	TriggerMenuSeparator,
	TriggerMenuStatus,
	type TriggerDefinition,
	type TriggerMenuProps,
} from '../../src/components/trigger-menu'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Trigger Menu (docs/ui-sdk-migration/components/
// trigger-menu.md): the field is a Glaze Field whose FieldControl renders the
// TriggerMenuInput. The e2e is tests/storybook/trigger-menu.spec.ts and
// tests/conformance/trigger-menu.contract.ts.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	stage: { display: 'flex', gap: 8, flexWrap: 'wrap' },
})

export const people = [
	{ value: 'hollis', label: 'Hollis Grant' },
	{ value: 'ines', label: 'Inès Moreau' },
	{ value: 'kofi', label: 'Kofi Mensah' },
	{ value: 'wren', label: 'Wren Takahashi' },
	{ value: 'tomasz', label: 'Tomasz Wójcik' },
]

const channels = [
	'announcements',
	'design',
	'design-reviews',
	'engineering',
	'general',
	'launches',
	'support',
]

/** A Glaze Field holding the trigger menu's textarea (or an `<input>`). */
function MessageField(props: {
	label?: string
	placeholder?: string
	input?: boolean
	name?: string
}) {
	return (
		<Field name={props.name}>
			<FieldLabel>{props.label ?? 'Message'}</FieldLabel>
			<FieldControl
				render={(control) => (
					<TriggerMenuInput
						{...control}
						placeholder={props.placeholder ?? 'Type @ to mention someone…'}
						render={
							props.input
								? (input: JSX.HTMLAttributes<HTMLInputElement>) => (
										<input {...input} />
									)
								: undefined
						}
					/>
				)}
			/>
		</Field>
	)
}

function Output(props: { value: string }) {
	return (
		<Readout name="picked" label="Picked">
			{props.value}
		</Readout>
	)
}

/** `@` suggests people; the list narrows as you type; Enter inserts. */
export function TriggerMenuMentions() {
	const [picked, setPicked] = createSignal('none')
	return (
		<DemoColumn width={360}>
			<div {...stylex.attrs(styles.column)}>
				<TriggerMenu
					triggers={[{ char: '@', type: 'mention', items: people }]}
					onSelect={(value) => void setPicked(value)}
				>
					<MessageField />
					<TriggerMenuStatus />
					<TriggerMenuContent>
						<TriggerMenuEmpty>No one found</TriggerMenuEmpty>
						<TriggerMenuList />
					</TriggerMenuContent>
				</TriggerMenu>
				<Output value={picked()} />
			</div>
		</DemoColumn>
	)
}

function searchChannels(query: string, { signal }: { signal: AbortSignal }) {
	return new Promise<string[]>((resolve, reject) => {
		const timer = setTimeout(
			() =>
				resolve(
					channels.filter((channel) => channel.includes(query.toLowerCase())),
				),
			400,
		)
		signal.addEventListener('abort', () => {
			clearTimeout(timer)
			reject(signal.reason)
		})
	})
}

const triggers: TriggerDefinition[] = [
	{ char: '@', items: people },
	{
		char: '/',
		boundary: 'start',
		items: ['away', 'remind', 'search', 'status'],
	},
	{ char: '#', items: searchChannels },
]

/** `@`, `/` at the start and `#` (loaded): one field, three lists. */
export function TriggerMenuTriggers() {
	return (
		<DemoColumn width={360}>
			<TriggerMenu triggers={triggers}>
				<MessageField placeholder="Type @, / or #…" />
				<TriggerMenuStatus />
				<TriggerMenuContent />
			</TriggerMenu>
		</DemoColumn>
	)
}

const commands = [
	{
		value: 'status',
		label: 'status',
		arguments: [
			{
				name: 'status',
				hint: '<status>',
				required: true,
				items: ['available', 'busy', 'away'],
			},
			{
				name: 'until',
				hint: '[until]',
				items: ['30m', '1h', '4h', 'today'],
				allowCustomValue: false,
			},
		],
	},
	{
		value: 'search',
		label: 'search',
		arguments: [{ name: 'query', hint: '<query>', required: true }],
	},
	{ value: 'away', label: 'away', after: 'submit' as const },
	{ value: 'clear', label: 'clear' },
]

/** Commands with arguments: the hint at the caret, Tab and Enter. */
export function TriggerMenuCommands() {
	const [picked, setPicked] = createSignal('none')
	const [sent, setSent] = createSignal('none')
	return (
		<DemoColumn width={360}>
			<form
				{...stylex.attrs(styles.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSent(String(new FormData(event.currentTarget).get('message')))
				}}
			>
				<TriggerMenu
					triggers={[
						{ char: '/', boundary: 'start', type: 'command', items: commands },
					]}
					onSelect={(value, details) =>
						void setPicked(
							[`/${value}`, ...Object.values(details.arguments)].join(' '),
						)
					}
				>
					<MessageField name="message" placeholder="Type / for commands…" />
					<TriggerMenuHint />
					<TriggerMenuStatus />
					<TriggerMenuContent />
				</TriggerMenu>
				<Output value={picked()} />
				<Readout name="sent" label="Sent">
					{sent()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/** Composed rows: glyphs, descriptions, groups, a separator, a disabled row. */
export function TriggerMenuRows() {
	const [picked, setPicked] = createSignal('none')
	return (
		<DemoColumn width={360}>
			<div {...stylex.attrs(styles.column)}>
				<TriggerMenu
					triggers={[{ char: '@' }]}
					onSelect={(value) => void setPicked(value)}
				>
					<MessageField placeholder="Type @ to reference…" />
					<TriggerMenuStatus />
					<TriggerMenuContent>
						<TriggerMenuList>
							<TriggerMenuGroup>
								<TriggerMenuGroupLabel>People</TriggerMenuGroupLabel>
								<TriggerMenuItem
									value="hollis"
									label="Hollis Grant"
									icon={IconUser}
									description="Design lead"
								/>
								<TriggerMenuItem
									value="ines"
									label="Inès Moreau"
									icon={IconUser}
									description="On leave"
									disabled
								/>
							</TriggerMenuGroup>
							<TriggerMenuSeparator />
							<TriggerMenuGroup>
								<TriggerMenuGroupLabel>Files</TriggerMenuGroupLabel>
								<TriggerMenuItem
									value="routes"
									label="routes.ts"
									icon={IconFile}
									keywords={['router']}
								/>
								<TriggerMenuItem
									value="readme"
									label="README.md"
									icon={IconFile}
								/>
							</TriggerMenuGroup>
						</TriggerMenuList>
					</TriggerMenuContent>
				</TriggerMenu>
				<Output value={picked()} />
			</div>
		</DemoColumn>
	)
}

/** A loader: the empty line says it is loading, then what was not found. */
export function TriggerMenuLoading() {
	return (
		<DemoColumn width={360}>
			<TriggerMenu
				triggers={[{ char: '#', type: 'channel', items: searchChannels }]}
			>
				<MessageField placeholder="Type # to link a channel…" />
				<TriggerMenuStatus />
				<TriggerMenuContent>
					<TriggerMenuEmpty>
						{(state) =>
							state.loading
								? 'Loading channels…'
								: `No channels match “${state.query}”`
						}
					</TriggerMenuEmpty>
					<TriggerMenuList />
				</TriggerMenuContent>
			</TriggerMenu>
		</DemoColumn>
	)
}

/** A single-line `<input>`: nothing highlighted until an arrow key. */
export function TriggerMenuSingleLine() {
	return (
		<DemoColumn width={360}>
			<TriggerMenu
				triggers={[{ char: '@', items: people }]}
				autoHighlight={false}
				loop={false}
			>
				<MessageField
					label="Task"
					placeholder="Type @ to assign someone…"
					input
				/>
				<TriggerMenuStatus />
				<TriggerMenuContent />
			</TriggerMenu>
		</DemoColumn>
	)
}

/** A long list scrolls inside the room below the caret. */
export function TriggerMenuLong() {
	const many = Array.from({ length: 40 }, (_, i) => ({
		value: `person-${i + 1}`,
		label: `Person ${i + 1}`,
	}))
	return (
		<DemoColumn width={360}>
			<TriggerMenu triggers={[{ char: '@', items: many }]}>
				<MessageField />
				<TriggerMenuStatus />
				<TriggerMenuContent />
			</TriggerMenu>
		</DemoColumn>
	)
}

/** `open` / `onOpenChange` owned by the page; Control+J reopens. */
export function TriggerMenuControlled(props: Partial<TriggerMenuProps>) {
	const [open, setOpen] = createSignal(false)
	const [log, setLog] = createSignal('closed')
	return (
		<DemoColumn width={360}>
			<div {...stylex.attrs(styles.column)}>
				<TriggerMenu
					triggers={[{ char: '@', items: people }]}
					open={open()}
					onOpenChange={(next, details) => {
						setOpen(next)
						setLog(`${next ? 'open' : 'closed'} (${details.reason})`)
					}}
					shortcut="ctrl+j"
					{...props}
				>
					<MessageField />
					<TriggerMenuStatus />
					<TriggerMenuContent />
				</TriggerMenu>
				<Readout name="log">{log()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** `createTriggerMenuController()`: buttons open the list and insert. */
export function TriggerMenuControllerCase() {
	const menu = createTriggerMenuController()
	return (
		<DemoColumn width={360}>
			<div {...stylex.attrs(styles.column)}>
				<TriggerMenu
					triggers={[{ char: '@', items: people }]}
					controller={menu}
				>
					<MessageField />
					<TriggerMenuStatus />
					<TriggerMenuContent />
				</TriggerMenu>
				<div {...stylex.attrs(styles.stage)}>
					<button
						type="button"
						onClick={() => void menu.open({ trigger: '@' })}
						{...button({ variant: 'secondary' })}
					>
						Mention
					</button>
					<button
						type="button"
						onClick={() => {
							menu.focus()
							menu.insert('👋 ')
						}}
						{...button({ variant: 'secondary' })}
					>
						Wave
					</button>
				</div>
			</div>
		</DemoColumn>
	)
}

/** Native attributes, `class`, `style` and a handler land on the popup. */
export function TriggerMenuNativeProps() {
	const [moves, setMoves] = createSignal(0)
	return (
		<DemoColumn width={360}>
			<div {...stylex.attrs(styles.column)}>
				<TriggerMenu triggers={[{ char: '@', items: people }]}>
					<MessageField />
					<TriggerMenuStatus />
					<TriggerMenuContent
						id="native-trigger-menu"
						data-testid="native-content"
						class="app-popup"
						style={{ 'min-width': '240px' }}
						onPointerMove={() => setMoves(moves() + 1)}
					/>
				</TriggerMenu>
				<Readout name="moves">{moves() > 0 ? 'moved' : 'still'}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Right to left: the list opens at the caret, its rows read right to left. */
export function TriggerMenuRtl() {
	return (
		<div dir="rtl">
			<DemoColumn width={360}>
				<TriggerMenu triggers={[{ char: '@', items: people }]}>
					<MessageField />
					<TriggerMenuStatus />
					<TriggerMenuContent />
				</TriggerMenu>
			</DemoColumn>
		</div>
	)
}
