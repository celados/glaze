import {
	IconCheck,
	IconCircle,
	IconCircleAlert,
	IconGlobe,
	IconLoader,
	IconSearch,
} from '@celados/glaze/icons'
import {
	ThinkingStep,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
} from '@celados/glaze/thinking-steps'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

const styles = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: '100%',
		maxWidth: 360,
	},
	reasoning: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 4,
	},
	thought: {
		margin: 0,
		paddingBlock: 4,
		paddingInlineStart: 12,
		fontSize: size.text,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
	again: {
		marginInlineStart: 12,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		cursor: { default: 'pointer', ':disabled': 'default' },
		fontSize: size.caption,
		color: {
			default: colors.mutedForeground,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': colors.foreground,
			},
		},
		textDecoration: 'underline',
		textUnderlineOffset: 2,
		opacity: { default: 1, ':disabled': 0.5 },
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': `0 0 0 1px ${colors.ring}` },
	},
})

export default function ThinkingStepsTrace() {
	// Reasoning: open while it runs, closed after, until the reader toggles it.
	const [streaming, setStreaming] = createSignal(false)
	let timer: ReturnType<typeof setTimeout> | undefined
	onSettled(() => () => clearTimeout(timer))
	const run = () => {
		clearTimeout(timer)
		setStreaming(true)
		timer = setTimeout(() => setStreaming(false), 2400)
	}
	return (
		<div {...stylex.props(styles.stack)}>
			<div {...stylex.props(styles.reasoning)}>
				<ThinkingSteps running={streaming()}>
					<ThinkingStepsHeader meta={streaming() ? undefined : '12s'}>
						{streaming() ? 'Thinking' : 'Thought'}
					</ThinkingStepsHeader>
					<ThinkingStepsContent>
						<p {...stylex.props(styles.thought)}>
							The build is slow because image optimization runs on every deploy:
							its cache key includes the commit hash, so nothing is ever reused.
						</p>
					</ThinkingStepsContent>
				</ThinkingSteps>
				<button
					type="button"
					onClick={run}
					disabled={streaming()}
					{...stylex.props(styles.again)}
				>
					Think again
				</button>
			</div>
			{/* Tool calls: a duration, a source, a step that failed. */}
			<ThinkingSteps>
				<ThinkingStepsHeader meta="3 steps">Worked</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep
						icon={IconSearch}
						label="Searched the docs"
						meta="0.4s"
					/>
					<ThinkingStep
						icon={IconGlobe}
						label="Read the Image component docs"
					/>
					<ThinkingStep
						icon={IconCircleAlert}
						label="Failed to run pnpm lint"
						status="error"
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
			{/* A plan: what is done, what is under way, what waits its turn. */}
			<ThinkingSteps>
				<ThinkingStepsHeader meta="1 of 3 done">Plan</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep icon={IconCheck} label="Replace the imports" />
					<ThinkingStep
						icon={IconLoader}
						label="Renaming the props"
						status="active"
					/>
					<ThinkingStep
						icon={IconCircle}
						label="Run the type checker"
						status="upcoming"
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</div>
	)
}
