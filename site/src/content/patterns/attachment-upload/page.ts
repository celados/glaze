import source0 from '~/patterns/blocks/attachment-upload?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`value\` / \`onValueChange\` (or \`defaultValue\`) hold the attachments, each a \`kind\` (\`file\`, \`link\`, \`image\`, \`audio\`) with its name, size, \`href\` or \`previewUrl\`, and for audio \`currentTime\` and \`duration\`. Files picked, dropped or pasted on the zone join the list with an upload sweep and a tick; ones over \`maxFileSize\` (default 500 MB) or past \`maxFiles\` (default 12) go to \`onFilesRejected\` with the reason. A \`failed\` attachment offers retry when \`onRetry\` is given, and removal otherwise; removing one plays its exit first (\`onRemove\`). An image's thumbnail opens a UI SDK \`Dialog\` whose picture grows out of the thumbnail and shrinks back on close; \`playingId\` and \`onAudioToggle\` drive a voice note's play button.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
