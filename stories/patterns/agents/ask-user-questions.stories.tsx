import type { JSX } from '@solidjs/web'
import type { Meta } from 'storybook-solidjs-vite'

import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, For, Show } from 'solid-js'

import {
	AskUserQuestions,
	type AskUserAnswers,
} from '../../../patterns/agents/ask-user-questions'
import { Readout } from '../../fluid/input-story'
import { previewStory } from '../../previews/preview-story'
import {
	askUserQuestionsDocsDefaults,
	buildPlaygroundQuestions,
	chipLeftQuestions,
	freeTextQuestions,
	multipleQuestions,
	multiSelectQuestions,
	otherQuestions,
	playgroundFlowKey,
	skipQuestions,
	stackedQuestions,
	validateQuestions,
	type AskUserQuestionsDocsArgs,
	type DocsQuestion,
} from './ask-user-questions-data'

// One story per section of FF's AskUserQuestions docs page, in page order, plus
// two of Glaze's: a verdict the agent waits on, and a controlled parent that
// echoes answers back late. The site's page shows the same sections
// (site/src/content/patterns/ask-user-questions).
const meta = { title: 'Patterns/Agents/Ask User Questions' } satisfies Meta

export default meta

const s = stylex.create({
	// FF's `ComponentPreview align="bottom" min-h-[560px]` around the card's
	// 520px column: the card sits on the frame's floor, so its footer stays put
	// as the height changes.
	frame: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		alignItems: 'center',
		gap: 12,
		width: 520,
		maxWidth: '100%',
		height: 560,
	},
	verdict: { alignSelf: 'center', margin: 0, fontSize: 13 },
	echo: { display: 'flex', alignItems: 'center', gap: 12 },
})

function Frame(props: { children: JSX.Element }) {
	return (
		<div data-testid="ask-user-questions" {...stylex.attrs(s.frame)}>
			{props.children}
		</div>
	)
}

const section = (questions: DocsQuestion[]) =>
	previewStory(() => (
		<Frame>
			<AskUserQuestions questions={questions} />
		</Frame>
	))

/** FF's Playground: the controls rebuild the flow, which starts over. */
export const Playground = previewStory<AskUserQuestionsDocsArgs>(
	(_, args) => (
		<Frame>
			{/* The flow holds step and answers, so a change remounts it. */}
			<For each={[playgroundFlowKey(args)]}>
				{() => <AskUserQuestions questions={buildPlaygroundQuestions(args)} />}
			</For>
		</Frame>
	),
	{
		args: { ...askUserQuestionsDocsDefaults },
		argTypes: {
			type: { control: 'inline-radio', options: ['options', 'freeText'] },
			layout: { control: 'inline-radio', options: ['inline', 'stacked'] },
			chip: { control: 'inline-radio', options: ['right', 'left'] },
			count: { control: 'inline-radio', options: [1, 2, 3] },
		},
	},
)

export const MultipleQuestions = section(multipleQuestions)
/** Multi-select, with the first question's answer as the card reports it. */
export const MultiSelect = previewStory(() => {
	const first = multiSelectQuestions[0]!
	const [answer, setAnswer] = createSignal('none')
	return (
		<Frame>
			<AskUserQuestions
				questions={multiSelectQuestions}
				onAnswersChange={(answers) => {
					const own = answers[first.id!]
					setAnswer(
						own
							? `${own.selectedIds.join(', ') || 'none'}${own.skipped ? ' (skipped)' : ''}`
							: 'none',
					)
				}}
			/>
			<Readout name="first" label="First answer">
				{answer()}
			</Readout>
		</Frame>
	)
})
export const WithOther = section(otherQuestions)
export const FreeText = section(freeTextQuestions)
export const FreeTextValidation = section(validateQuestions)
export const Skippable = section(skipQuestions)
export const ChipOnLeft = section(chipLeftQuestions)
export const StackedLayout = section(stackedQuestions)

/** The page owns the step and the answers; finishing goes back to the start. */
export const Controlled = previewStory(() => {
	const [index, setIndex] = createSignal(0)
	const [answers, setAnswers] = createSignal<AskUserAnswers>({})
	return (
		<Frame>
			<AskUserQuestions
				questions={multipleQuestions}
				currentIndex={index()}
				onCurrentIndexChange={setIndex}
				answers={answers()}
				onAnswersChange={setAnswers}
				onComplete={() => setIndex(0)}
			/>
		</Frame>
	)
})

/**
 * A controlled parent whose store answers late and in order (a server round
 * trip): each write is queued and comes back as the card's `answers` only when
 * "Deliver next" is pressed. A late echo of an older write must not roll the
 * card back: the next write still builds on the newest answers.
 */
export const LateParent = previewStory(() => {
	const [answers, setAnswers] = createSignal<AskUserAnswers>({})
	const [queue, setQueue] = createSignal<AskUserAnswers[]>([])
	const deliver = () => {
		const [next, ...later] = queue()
		if (next) setAnswers(next)
		setQueue(later)
	}
	const summary = () => {
		const answer = answers().features
		return answer
			? `${answer.selectedIds.join(', ') || 'none'} | ${answer.otherText ?? ''}`
			: 'none'
	}
	return (
		<Frame>
			<AskUserQuestions
				questions={[
					{
						id: 'features',
						title: 'Which features should we prioritize?',
						multiSelect: true,
						allowOther: true,
						options: multiSelectQuestions[0]!.options,
					},
				]}
				answers={answers()}
				onAnswersChange={(next) => setQueue((queued) => [...queued, next])}
			/>
			<div {...stylex.attrs(s.echo)}>
				<Button
					onClick={deliver}
					disabled={queue().length === 0}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Deliver next ({queue().length})
				</Button>
				<Readout name="answers" label="Parent holds">
					{summary()}
				</Readout>
			</div>
		</Frame>
	)
})

/**
 * Glaze: a decision the agent waits on, as one question. The options are the
 * two verdicts; "other" is the way to ask for changes.
 */
export const ApprovalDecision = previewStory(() => {
	const [verdict, setVerdict] = createSignal<string | null>(null)
	return (
		<Frame>
			<Show
				when={verdict() === null}
				fallback={<p {...stylex.attrs(s.verdict)}>{verdict()}</p>}
			>
				<AskUserQuestions
					questions={[
						{
							id: 'publish',
							title: 'Publish the component update?',
							skippable: false,
							options: [
								{
									id: 'approve',
									title: 'Approve',
									description: 'The release is ready to go out.',
								},
								{
									id: 'reject',
									title: 'Reject',
									description: 'Keep it unpublished.',
								},
							],
							allowOther: true,
							otherPlaceholder: 'Request changes…',
						},
					]}
					onComplete={(result) => {
						const answer = result.publish
						setVerdict(
							answer?.selectedIds[0] === 'approve'
								? 'Publishing was approved.'
								: answer?.selectedIds[0] === 'reject'
									? 'Publishing was declined.'
									: `Changes requested: ${answer?.otherText}`,
						)
					}}
				/>
			</Show>
		</Frame>
	)
})
