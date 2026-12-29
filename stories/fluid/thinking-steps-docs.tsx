import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, Show } from 'solid-js'

import {
	IconBrain,
	IconCheck,
	IconCircle,
	IconCircleAlert,
	IconGlobe,
	IconLoader,
	IconImage,
	IconSearch,
} from '../../src/components/icons'
import {
	ThinkingStep,
	ThinkingStepDetails,
	ThinkingStepImage,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
	ThinkingStepSource,
	ThinkingStepSources,
	type StepStatus,
} from '../../src/components/thinking-steps'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import {
	thinkingStepsBasicDetails,
	thinkingStepsDocsFrames,
	thinkingStepsDocsImage,
	thinkingStepsFullDetails,
	thinkingStepsStreamingDescriptions,
	thinkingStepsStreamingLabels,
} from '../../verification/fluid/docs-data/thinking-steps'
import { DemoColumn } from '../previews/demo-column'

// FF's ThinkingSteps docs page (app/docs/thinking-steps/page.tsx), every section
// but the API reference: the page's demos, rebuilt in Solid (the reference cases
// are the removed FF reference app's docs/thinking-steps.tsx). The page has no
// playground. Its streaming demos run on a `useSequencedSteps` timer; here they
// always play from mount, without the page's play/pause button.

const s = stylex.create({
	// Streaming Text: `className="w-full px-8"`.
	wide: { width: '100%', paddingInline: 32 },
	// `text-body text-muted-foreground leading-snug`.
	streamed: {
		fontSize: size.body,
		lineHeight: 1.375,
		color: colors.mutedForeground,
	},
})

/**
 * `useSequencedSteps` with `playing` always true: how many of `delays`
 * (absolute ms from mount) have fired. The hook's own accounting is kept,
 * including its quirk: every effect cleanup adds the time since the timer was
 * scheduled to `elapsed`, a step's firing included, so the sequence runs faster
 * than the nominal delays say (FF's Streaming Text takes about a third less).
 * The beats are the same on every render because of it.
 */
function createSequencedSteps(delays: readonly number[]) {
	const [fired, setFired] = createSignal(0)
	let elapsed = 0
	createEffect(fired, (count) => {
		if (count >= delays.length) return
		const started = Date.now()
		const target = delays[count]!
		const timer = setTimeout(
			() => {
				elapsed = target
				setFired(count + 1)
			},
			Math.max(0, target - elapsed),
		)
		return () => {
			clearTimeout(timer)
			elapsed += Date.now() - started
		}
	})
	return fired
}

/** `getStatus`: complete once every step has fired, else by position. */
function statusOf(fired: number, total: number, index: number): StepStatus {
	if (fired >= total) return 'complete'
	return index < fired - 1
		? 'complete'
		: index === fired - 1
			? 'active'
			: 'pending'
}

/** "Basic". */
export function ThinkingStepsBasicExample() {
	return (
		<DemoColumn width={320}>
			<ThinkingSteps>
				<ThinkingStepsHeader />
				<ThinkingStepsContent>
					<ThinkingStep icon={IconSearch} label="Searched the web" />
					<ThinkingStep icon={IconGlobe} label="Read 3 sources">
						<ThinkingStepDetails
							summary="Explored 6 files"
							details={thinkingStepsBasicDetails}
						/>
					</ThinkingStep>
					<ThinkingStep icon={IconCheck} label="Done" isLast />
				</ThinkingStepsContent>
			</ThinkingSteps>
		</DemoColumn>
	)
}

/** "Minimal". */
export function ThinkingStepsMinimalExample() {
	return (
		<DemoColumn width={320}>
			<ThinkingSteps>
				<ThinkingStepsHeader />
				<ThinkingStepsContent>
					<ThinkingStep showIcon={false} label="Ran a command" />
					<ThinkingStep showIcon={false} label="Done" isLast />
				</ThinkingStepsContent>
			</ThinkingSteps>
		</DemoColumn>
	)
}

/**
 * "Streaming". `held` keeps every step pending (the sequence never starts): the
 * state before the first step, which a test can read without racing it.
 */
export function ThinkingStepsStreamingExample(props: { held?: boolean }) {
	const total = 5
	const fired = props.held
		? () => 0
		: createSequencedSteps([400, 1800, 3200, 4200, 5200])
	const [open, setOpen] = createSignal(true)
	const status = (index: number) => statusOf(fired(), total, index)
	return (
		<DemoColumn width={320}>
			<ThinkingSteps open={open()} onOpenChange={setOpen}>
				<ThinkingStepsHeader />
				<ThinkingStepsContent>
					<ThinkingStep
						icon={IconSearch}
						label="Searching for micka.design"
						status={status(0)}
						isLast={fired() <= 1}
					>
						<Show when={fired() > 1}>
							<ThinkingStepSources>
								<ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
								<ThinkingStepSource delay={0.1}>google.com</ThinkingStepSource>
								<ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
							</ThinkingStepSources>
						</Show>
					</ThinkingStep>
					<ThinkingStep
						icon={IconGlobe}
						label="Reading sources"
						status={status(1)}
						isLast={fired() <= 2}
					/>
					<ThinkingStep
						icon={IconBrain}
						label="Analyzing portfolio"
						status={status(2)}
						isLast={fired() <= 3}
					/>
					<ThinkingStep
						icon={IconCheck}
						label="Complete"
						status={status(3)}
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</DemoColumn>
	)
}

/**
 * `useStreamingText`: `text` revealed three characters every 16ms while
 * `active`, whole otherwise.
 */
function StreamingDescription(props: {
	text: string
	active: boolean
	done: boolean
}) {
	const [count, setCount] = createSignal(0)
	createEffect(
		() => props.active,
		(active) => {
			if (!active) {
				setCount(0)
				return
			}
			let shown = 0
			let timer: ReturnType<typeof setTimeout>
			const tick = () => {
				shown = Math.min(shown + 3, props.text.length)
				setCount(shown)
				if (shown < props.text.length) timer = setTimeout(tick, 16)
			}
			timer = setTimeout(tick, 16)
			return () => clearTimeout(timer)
		},
	)
	const shown = () =>
		props.done || !props.active ? props.text : props.text.slice(0, count())
	return (
		<Show when={shown()}>
			<span {...stylex.props(s.streamed)}>{shown()}</span>
		</Show>
	)
}

/** "Streaming Text". */
export function ThinkingStepsStreamingTextExample() {
	const total = 7
	const fired = createSequencedSteps([
		400, 6000, 12000, 18000, 24000, 30000, 32000,
	])
	const [open, setOpen] = createSignal(true)
	const status = (index: number) => statusOf(fired(), total, index)
	return (
		<div
			style={{ width: `${thinkingStepsDocsFrames.streamingText}px` }}
			data-docs-frame
		>
			<ThinkingSteps open={open()} onOpenChange={setOpen} styles={s.wide}>
				<ThinkingStepsHeader />
				<ThinkingStepsContent>
					<For each={thinkingStepsStreamingLabels}>
						{(label, index) => (
							<ThinkingStep
								showIcon={false}
								label={label}
								status={status(index())}
								isLast={fired() <= index() + 1}
							>
								<StreamingDescription
									text={thinkingStepsStreamingDescriptions[index()]!}
									active={status(index()) === 'active'}
									done={status(index()) === 'complete'}
								/>
							</ThinkingStep>
						)}
					</For>
					<ThinkingStep
						showIcon={false}
						label="Pipeline complete"
						status={status(5)}
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</div>
	)
}

/** "With Images". */
export function ThinkingStepsWithImagesExample() {
	const total = 5
	const fired = createSequencedSteps([400, 1800, 3400, 5000, 6000])
	const [open, setOpen] = createSignal(true)
	const status = (index: number) => statusOf(fired(), total, index)
	return (
		<DemoColumn width={320}>
			<ThinkingSteps open={open()} onOpenChange={setOpen}>
				<ThinkingStepsHeader>Vision Agent</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep
						icon={IconSearch}
						label="Searching for reference"
						status={status(0)}
						isLast={fired() <= 1}
					/>
					<ThinkingStep
						icon={IconImage}
						label="Found screenshot"
						status={status(1)}
						isLast={fired() <= 2}
					>
						<Show when={fired() > 2}>
							<ThinkingStepImage
								src={thinkingStepsDocsImage}
								caption="Homepage screenshot"
							/>
						</Show>
					</ThinkingStep>
					<ThinkingStep
						icon={IconBrain}
						label="Analyzing layout"
						description="Inspecting spacing, typography scale, and color usage."
						status={status(2)}
						isLast={fired() <= 3}
					/>
					<ThinkingStep
						icon={IconCheck}
						label="Analysis complete"
						status={status(3)}
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</DemoColumn>
	)
}

/** "Full Example". */
export function ThinkingStepsFullExample() {
	const total = 7
	const fired = createSequencedSteps([400, 1600, 2800, 3800, 5000, 6200, 7200])
	const [open, setOpen] = createSignal(true)
	const status = (index: number) => statusOf(fired(), total, index)
	return (
		<DemoColumn width={320}>
			<ThinkingSteps open={open()} onOpenChange={setOpen}>
				<ThinkingStepsHeader>Research Agent</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep
						icon={IconSearch}
						label="Searching for profiles"
						status={status(0)}
						isLast={fired() <= 1}
					>
						<Show when={fired() > 1}>
							<ThinkingStepSources>
								<ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
								<ThinkingStepSource delay={0.1}>
									instagram.com
								</ThinkingStepSource>
								<ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
							</ThinkingStepSources>
						</Show>
					</ThinkingStep>
					<ThinkingStep
						icon={IconImage}
						label="Found profile photo"
						description="micka.design profile from x.com"
						status={status(1)}
						isLast={fired() <= 2}
					>
						<Show when={fired() > 2}>
							<ThinkingStepImage
								src={thinkingStepsDocsImage}
								caption="Profile card"
							/>
						</Show>
					</ThinkingStep>
					<ThinkingStep
						icon={IconGlobe}
						label="Reading portfolio"
						status={status(2)}
						isLast={fired() <= 3}
					>
						<Show when={fired() > 3}>
							<ThinkingStepDetails
								summary="Explored 4 pages"
								details={thinkingStepsFullDetails}
							/>
						</Show>
					</ThinkingStep>
					<ThinkingStep
						icon={IconSearch}
						label="Searching for recent work"
						status={status(3)}
						isLast={fired() <= 4}
					>
						<Show when={fired() > 4}>
							<ThinkingStepSources>
								<ThinkingStepSource delay={0.05}>figma.com</ThinkingStepSource>
								<ThinkingStepSource delay={0.1}>behance.net</ThinkingStepSource>
								<ThinkingStepSource delay={0.15}>google.com</ThinkingStepSource>
							</ThinkingStepSources>
						</Show>
					</ThinkingStep>
					<ThinkingStep
						icon={IconBrain}
						label="Analyzing results"
						description="Compiling findings into a summary."
						status={status(4)}
						isLast={fired() <= 5}
					/>
					<ThinkingStep
						icon={IconCheck}
						label="Research complete"
						status={status(5)}
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</DemoColumn>
	)
}

/**
 * Glaze: `running` shimmers the header and opens the list while it runs, closes
 * it when it ends; `meta` is the muted text after the label. "Finish" ends the
 * run, "Restart" starts it again.
 */
export function ThinkingStepsRunningExample() {
	const [running, setRunning] = createSignal(true)
	return (
		<DemoColumn width={320}>
			<ThinkingSteps running={running()}>
				<ThinkingStepsHeader meta={running() ? undefined : '2.4s'}>
					{running() ? 'Thinking' : 'Thought'}
				</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep icon={IconSearch} label="Searched the web" />
					<ThinkingStep
						icon={IconBrain}
						label="Analyzing"
						status={running() ? 'active' : 'complete'}
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
			<button
				type="button"
				onClick={() => setRunning((value) => !value)}
				{...button({ variant: 'secondary', size: 'compact' })}
			>
				{running() ? 'Finish' : 'Restart'}
			</button>
		</DemoColumn>
	)
}

/**
 * "Reasoning, tools and plans" (the tool and plan lists): a step's `meta`, an
 * `error` step and an `upcoming` one.
 */
export function ThinkingStepsTraceExample() {
	return (
		<DemoColumn>
			<ThinkingSteps defaultOpen data-testid="worked">
				<ThinkingStepsHeader meta="3 steps">Worked</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep
						icon={IconSearch}
						label="Searched the docs"
						meta="0.4s"
						data-step="meta"
					/>
					<ThinkingStep
						icon={IconGlobe}
						label="Read the Image component docs"
					/>
					<ThinkingStep
						icon={IconCircleAlert}
						label="Failed to run pnpm lint"
						status="error"
						data-step="error"
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
			<ThinkingSteps defaultOpen data-testid="plan">
				<ThinkingStepsHeader meta="1 of 3 done">Plan</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep
						icon={IconCheck}
						label="Replace the imports"
						data-step="complete"
					/>
					<ThinkingStep
						icon={IconLoader}
						label="Renaming the props"
						status="active"
					/>
					<ThinkingStep
						icon={IconCircle}
						label="Run the type checker"
						status="upcoming"
						data-step="upcoming"
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</DemoColumn>
	)
}
