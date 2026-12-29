import { Field, FieldLabel } from '@celados/glaze/field'
import { IconBot, IconPlay, IconRotateCcw } from '@celados/glaze/icons'
import { Radio, RadioGroup } from '@celados/glaze/radio'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { Switch } from '@celados/glaze/switch'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createAgent, type AgentComponent } from '@ui-sdk/solid/agent'
import { Button } from '@ui-sdk/solid/button'
import { Input } from '@ui-sdk/solid/input'
import { elementOf } from '@ui-sdk/solid/observe'
import {
	createEffect,
	createSignal,
	createUniqueId,
	For,
	onCleanup,
	Show,
} from 'solid-js'

const teams = [
	{ value: 'research', label: 'Research' },
	{ value: 'design', label: 'Design' },
	{ value: 'platform', label: 'Platform' },
	{ value: 'growth', label: 'Growth' },
]

const roles = [
	{ value: 'viewer', label: 'Viewer' },
	{ value: 'editor', label: 'Editor' },
	{ value: 'admin', label: 'Admin' },
]

const task = 'Invite ada@engine.org to Research as an editor, with a welcome.'

const script = [
	{ label: 'Teammate email', action: 'setValue', args: ['ada@engine.org'] },
	{ label: 'Team', action: 'setValue', args: ['Research'] },
	{ label: 'Role', action: 'setValue', args: ['Editor'] },
	{ label: 'Send welcome email', action: 'setChecked', args: [true] },
	{ label: 'Send invite', action: 'press', args: [] },
]

type LogLine = {
	kind: 'task' | 'call' | 'seen' | 'done' | 'error'
	text: string
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const quoted = (value: unknown) =>
	typeof value === 'string' ? `"${value}"` : String(value)

function snapshotLine(component: AgentComponent) {
	const state =
		'checked' in component
			? quoted(component.checked)
			: 'value' in component
				? quoted(component.value)
				: null
	return [component.ref, component.component, quoted(component.label), state]
		.filter(Boolean)
		.join(' ')
}

const s = stylex.create({
	agent: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'minmax(0, 1fr) minmax(0, 1fr)',
			'@media (max-width: 640px)': 'minmax(0, 1fr)',
		},
		gridTemplateRows: {
			default: null,
			'@media (max-width: 640px)': 'auto minmax(0, 1fr)',
		},
		gap: 18,
		alignSelf: 'stretch',
		width: '100%',
		minHeight: 0,
		maxWidth: 640,
	},
	form: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'center',
		gap: 10,
		minWidth: 0,
		margin: 0,
	},
	title: {
		display: { default: null, '@media (max-width: 640px)': 'none' },
		margin: 0,
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		letterSpacing: '-0.01em',
		color: colors.cardForeground,
	},
	target: {
		margin: -6,
		padding: 6,
		borderRadius: shape.container,
		backgroundColor: {
			default: null,
			':is([data-target])': brand.soft,
		},
		boxShadow: {
			default: null,
			':is([data-target])': `inset 0 0 0 1.5px ${brand.accent}`,
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	roleLabel: {
		display: 'block',
		marginBottom: 2,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	submit: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
	},
	sent: {
		minWidth: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	console: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		minHeight: 0,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.cardForeground,
		color: colors.card,
		boxShadow: shadows.shadow2,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingBlock: 10,
		paddingInline: '14px 10px',
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: `color-mix(in oklab, ${colors.card} 14%, transparent)`,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
	headIcon: { width: 16, height: 16, flexShrink: 0 },
	run: {
		marginInlineStart: 'auto',
		backgroundColor: colors.card,
		color: colors.cardForeground,
	},
	log: {
		flex: 1,
		minHeight: 0,
		margin: 0,
		paddingBlock: '10px 14px',
		paddingInline: 14,
		listStyle: 'none',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.55,
	},
	// The log scrolls in a ScrollArea.
	logScroll: {
		display: 'flex',
		flexDirection: 'column',
		flex: 1,
		minHeight: 0,
	},
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },

	line: {
		paddingBlock: 1,
		overflowWrap: 'anywhere',
		animationName: {
			default: stylex.keyframes({
				from: { opacity: 0, translate: '0 3px' },
			}),
			'@media (prefers-reduced-motion: reduce)': null,
		},
		animationDuration: motion.moderateDuration,
		animationTimingFunction: 'ease-out',
		marginTop: {
			default: null,
			':is([data-kind="call"])': 6,
			':is([data-kind="done"])': 8,
		},
		marginBottom: { default: null, ':is([data-kind="task"])': 6 },
		paddingInlineStart: { default: null, ':is([data-kind="seen"])': 12 },
		fontFamily: {
			default: null,
			':is([data-kind="task"], [data-kind="done"], [data-kind="hint"])':
				font.sans,
		},
		fontSize: {
			default: null,
			':is([data-kind="task"], [data-kind="done"], [data-kind="hint"])':
				typography.fontSize4,
		},
		color: {
			default: null,
			':is([data-kind="call"])': `color-mix(in oklab, ${colors.card} 60%, ${brand.accent})`,
			':is([data-kind="seen"], [data-kind="hint"])': `color-mix(in oklab, ${colors.card} 70%, transparent)`,
			':is([data-kind="error"])': danger.text,
		},
	},
})

/** Let the agent fill it. */
export default function AgentFill() {
	let form: HTMLFormElement | undefined
	let logList: HTMLDivElement | undefined
	let agent: ReturnType<typeof createAgent> | undefined
	let run = 0
	onCleanup(() => {
		run++
	})
	const [formKey, setFormKey] = createSignal(0)
	const [log, setLog] = createSignal<LogLine[]>([])
	const [target, setTarget] = createSignal<string | null>(null)
	const [running, setRunning] = createSignal(false)
	const [sent, setSent] = createSignal<string | null>(null)
	const roleId = createUniqueId()
	const targetOf = (label: string) => (target() === label ? '' : undefined)

	createEffect(
		() => log().length,
		() => {
			if (logList) logList.scrollTop = logList.scrollHeight
		},
	)

	async function start() {
		const id = ++run
		const say = (line: LogLine) => setLog((lines) => [...lines, line])
		const stale = () => run !== id
		setRunning(true)
		setSent(null)
		setLog([{ kind: 'task', text: task }])
		setFormKey((key) => key + 1)
		await pause(500)
		agent ??= createAgent()
		say({ kind: 'call', text: 'snapshot()' })
		await pause(350)
		const mine = new Map<string, AgentComponent>()
		const keep = (found: AgentComponent[]) => {
			for (const component of found) {
				const el = elementOf(component.ref)
				if (el && form?.contains(el) && component.label) {
					mine.set(component.label, component)
					say({ kind: 'seen', text: snapshotLine(component) })
				}
			}
		}
		const page = agent.snapshot()
		keep(page)
		const more = page.find((component) => component.ref === 'more')
		if (more) say({ kind: 'seen', text: `…${more.more} more on the page` })
		for (const { label } of script) {
			if (!mine.has(label)) {
				say({ kind: 'call', text: `query({ text: ${quoted(label)} })` })
				const found = await agent.query({ text: label })
				keep(Array.isArray(found) ? found : [])
			}
		}
		let completed = true
		for (const step of script) {
			await pause(700)
			if (stale()) return
			const ref = mine.get(step.label)?.ref ?? step.label
			setTarget(step.label)
			say({
				kind: 'call',
				text: `act ${ref}.${step.action}(${step.args.map(quoted).join(', ')})`,
			})
			const result = await agent.act({
				steps: [{ ref, action: step.action, args: step.args }],
			})
			if (!result.ok) {
				say({ kind: 'error', text: result.error?.message ?? 'Failed' })
				completed = false
				break
			}
			const changes = result.steps[0]?.changes ?? []
			say({
				kind: 'seen',
				text: changes.length
					? changes
							.map((change) => `${change.key} → ${quoted(change.value)}`)
							.join(', ')
					: 'pressed',
			})
		}
		await pause(500)
		if (stale()) return
		if (completed)
			say({ kind: 'done', text: 'Done. The invite is on its way.' })
		setTarget(null)
		setRunning(false)
	}

	return (
		<div {...stylex.attrs(s.agent)}>
			{/* A new key remounts the form, back to its defaults, before each run. */}
			<For each={[formKey()]}>
				{() => (
					<form
						ref={(el) => {
							form = el
						}}
						onSubmit={(event) => event.preventDefault()}
						{...stylex.attrs(s.form)}
					>
						<p {...stylex.attrs(s.title)}>Invite a teammate</p>
						<div
							data-target={targetOf('Teammate email')}
							{...stylex.attrs(s.target)}
						>
							<Field name="email">
								<FieldLabel>Teammate email</FieldLabel>
								{/* UI SDK's Input, not FieldControl: the agent fills only its own components. */}
								<Input
									type="email"
									placeholder="name@company.com"
									autocomplete="off"
									{...input()}
								/>
							</Field>
						</div>
						<div data-target={targetOf('Team')} {...stylex.attrs(s.target)}>
							<Field name="team">
								<FieldLabel>Team</FieldLabel>
								<Select items={teams} placeholder="Choose a team">
									<SelectTrigger />
									<SelectContent />
								</Select>
							</Field>
						</div>
						<div data-target={targetOf('Role')} {...stylex.attrs(s.target)}>
							<span id={roleId} {...stylex.attrs(s.roleLabel)}>
								Role
							</span>
							<RadioGroup
								name="role"
								defaultValue="viewer"
								aria-labelledby={roleId}
								size="compact"
							>
								<For each={roles}>
									{(role, index) => (
										<Radio
											value={role.value}
											label={role.label}
											index={index()}
										/>
									)}
								</For>
							</RadioGroup>
						</div>
						<div
							data-target={targetOf('Send welcome email')}
							{...stylex.attrs(s.target)}
						>
							<Switch name="welcome" label="Send welcome email" />
						</div>
						<div
							data-target={targetOf('Send invite')}
							{...stylex.attrs(s.target, s.submit)}
						>
							<Button
								onClick={() => {
									const data = new FormData(form)
									const email = String(data.get('email') ?? '')
									setSent(email ? `Sent to ${email}` : 'Add an email first')
								}}
								{...button({ size: 'compact' })}
							>
								Send invite
							</Button>
							<span aria-live="polite" {...stylex.attrs(s.sent)}>
								{sent()}
							</span>
						</div>
					</form>
				)}
			</For>
			<section aria-label="Agent" {...stylex.attrs(s.console)}>
				<header {...stylex.attrs(s.head)}>
					<IconBot aria-hidden="true" {...stylex.attrs(s.headIcon)} />
					<span>Scripted agent</span>
					<button
						type="button"
						disabled={running()}
						onClick={start}
						{...button({ variant: 'secondary', size: 'compact' }, s.run)}
					>
						<Show
							when={log().length}
							fallback={
								<IconPlay aria-hidden="true" {...buttonStyle().icon()} />
							}
						>
							<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
						</Show>
						{running() ? 'Running' : log().length ? 'Run again' : 'Run'}
					</button>
				</header>
				<ScrollArea styles={s.logScroll}>
					<ScrollAreaViewport
						ref={(el) => {
							logList = el
						}}
						styles={s.fill}
					>
						<ScrollAreaContent>
							<ol dir="ltr" aria-live="polite" {...stylex.attrs(s.log)}>
								<For
									each={log()}
									fallback={
										<li data-kind="hint" {...stylex.attrs(s.line)}>
											Run reads the form with snapshot(), then fills it with
											act().
										</li>
									}
								>
									{(line) => (
										<li data-kind={line.kind} {...stylex.attrs(s.line)}>
											{line.kind === 'call' ? '› ' : ''}
											{line.text}
										</li>
									)}
								</For>
							</ol>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</section>
		</div>
	)
}
