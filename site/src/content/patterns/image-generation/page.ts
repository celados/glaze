import source0 from '~/patterns/agents/image-generation.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'
import Failed from './examples/failed'
import failedCode from './examples/failed.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`children\` is the image (an \`img\`, \`svg\` or \`canvas\`; it is stretched to fill the frame). \`status\` walks \`queued\`, \`generating\`, \`refining\` and \`complete\`: while active the frame is a dither field that leans toward the pointer (\`interactive={false}\` stills it) and the media sits blurred and desaturated behind it, sharpening as it refines. \`label\` names the frame as an image; without it the name is the status and \`prompt\`. \`aspectRatio\`, \`resolution\` (the corner badge), \`size\` (\`compact\` or \`fluid\`), \`statusText\` and \`showStatus\`.`,
			example: { Component: Basic, code: basicCode, replay: true },
		},
		{
			title: 'Failed',
			text: `\`status="error"\` dims the media, colors the caption and, with \`onRetry\`, adds Try again.`,
			example: { Component: Failed, code: failedCode, replay: true },
		},
	],
	design: `- The dither is a canvas of dots on a 10px grid, redrawn every frame only while the status is active; reduced motion draws one still frame.
- The status caption is a polite live region; its text rolls from phase to phase (Action Swap's roll), so each phase is announced once.
- Try again is a UI SDK Button with a 0.96 press scale.`,
	source: source0,
}

export default page
