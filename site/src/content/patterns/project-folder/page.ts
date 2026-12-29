import source0 from '~/patterns/blocks/project-folder?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`previews\` are the files (\`id\` and \`content\`, the first five shown); \`title\`, \`description\`, \`count\` and \`itemLabel\` fill the folder's front. Hover or focus fans the files out (\`open\` / \`onOpenChange\`); pressing the folder opens UI SDK's \`Dialog\` (\`expanded\` / \`onExpandedChange\`) and the files fly from the fan into its grid and back on close. The folder is the dialog's trigger: Escape, an outside press or the ✕ close it and focus returns to the folder. The flying copies sit in a layer UI SDK keeps above the modal (\`bindPersistentLayer\`).`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
