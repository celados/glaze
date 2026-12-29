import source0 from '~/patterns/blocks/upload-queue?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`value\` / \`onValueChange\` (or \`defaultValue\`) hold the queue's items: \`name\`, \`size\`, \`type\`, \`progress\` (0 to 100), \`status\` (\`queued\`, \`uploading\`, \`success\`, \`error\` with its \`error\` text) and the \`File\`, which shows as a thumbnail. Files picked, dropped or pasted on the zone join the queue as uploading items through \`onFilesAdded\`, up to \`maxFiles\`; your code uploads them and updates their progress. A failed row offers retry (\`onRetry\`), every row remove (\`onRemove\`). \`variant\` is \`centered\` or \`default\` (a row). The intake is UI SDK's \`FileInput\` drawn with \`@celados/glaze/stylex/file-input\`. This example uploads nothing; a timer fills each bar.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
