import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../previews/preview-story'
import { reviewStory } from './review-stage'
import {
	ThinkingStepsBasicExample,
	ThinkingStepsFullExample,
	ThinkingStepsMinimalExample,
	ThinkingStepsRunningExample,
	ThinkingStepsStreamingExample,
	ThinkingStepsStreamingTextExample,
	ThinkingStepsTraceExample,
	ThinkingStepsWithImagesExample,
} from './thinking-steps-docs'

// One story per section of FF's ThinkingSteps docs page, in its order (reference
// cases `docs-thinking-steps-<section>`). The page has no playground, so no
// story takes args. The streaming sections play from mount; reload the story to
// run them again.
const meta = { title: 'Fluid/ThinkingSteps' } satisfies Meta

export default meta

export const Basic = reviewStory(() => <ThinkingStepsBasicExample />, {
	case: 'docs-thinking-steps-basic',
})
export const Minimal = reviewStory(() => <ThinkingStepsMinimalExample />, {
	case: 'docs-thinking-steps-minimal',
})
export const Streaming = reviewStory(() => <ThinkingStepsStreamingExample />, {
	case: 'docs-thinking-steps-streaming',
})
// Not an FF section: Streaming before its first step, held there (every step
// pending), so a test reads that state without racing the 400ms timer.
export const StreamingHeld = reviewStory(
	() => <ThinkingStepsStreamingExample held />,
	{ case: 'docs-thinking-steps-streaming' },
)
export const StreamingText = reviewStory(
	() => <ThinkingStepsStreamingTextExample />,
	{ case: 'docs-thinking-steps-streaming-text' },
)
export const WithImages = reviewStory(
	() => <ThinkingStepsWithImagesExample />,
	{ case: 'docs-thinking-steps-with-images' },
)
export const FullExample = reviewStory(() => <ThinkingStepsFullExample />, {
	case: 'docs-thinking-steps-full-example',
})

export const ReasoningToolsAndPlans = reviewStory(
	() => <ThinkingStepsTraceExample />,
	{ case: 'docs-thinking-steps-reasoning-tools-and-plans' },
)

// Glaze extension: root `running` and Header `meta`.
export const Running = previewStory(() => <ThinkingStepsRunningExample />)
