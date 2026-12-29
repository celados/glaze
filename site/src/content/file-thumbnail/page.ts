import type { DocPageData } from '../types'

import Local from './examples/local'
import local from './examples/local.tsx?code'
import Remote from './examples/remote'
import remote from './examples/remote.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'

const page: DocPageData = {
	intro:
		'A read-only square preview of a file, the tile `ChatMessage` and `InputMessage` show for attachments. Images fill it; a PDF renders its first page; anything else gets a document glyph. It never shows a broken frame.',
	sections: [
		{
			title: 'Files at a URL',
			text: "`file` takes `{ url, mediaType, filename? }`, the AI SDK's file part. A remote image shows; other remote types get the glyph, because their bytes are not there to render.",
			example: { Component: Remote, code: remote },
		},
		{
			title: 'Local files',
			text: 'A `File` from an input, a drop or a paste is read in the browser: an object URL for an image, the first page for a PDF, with a spinner while it resolves. Pick an image or a PDF.',
			example: { Component: Local, code: local },
		},
		{
			title: 'Size and radius',
			text: '`size` is the side in pixels. The corners follow the shape theme; `radius` pins them for a known nested inset.',
			example: { Component: Sizes, code: sizes },
		},
	],
	design: `- Images are cropped to fill the square (\`object-fit: cover\`).
- A 1px inset outline at 10% ink (black in light, white in dark) is painted over the preview: unlike a border it costs no space, and pale edges keep their shape on any surface.
- While a preview resolves, a thin ring spins, mostly subtle with one accented quadrant, so it reads as a moving arc.
- PDF pages render through \`pdfjs-dist\`, an optional peer the app installs. Its worker loads from jsDelivr; on a strict CSP, copy \`pdfjs-dist/build/pdf.worker.min.mjs\` to your public folder and call \`setPdfWorkerSrc('/pdf.worker.min.mjs')\`.
- A corrupt PDF, an image that fails or a type with no preview all end on the same document glyph in the muted color.`,
	api: [
		{
			name: 'FileThumbnail',
			description: 'A `<div>`; native attributes and handlers land on it.',
			props: [
				{
					name: 'file',
					type: 'File | { url, mediaType, filename? }',
					description: 'A `File` from an input, or a file that lives at a URL.',
				},
				{
					name: 'size',
					type: 'number',
					description: 'Side of the square in pixels.',
				},
				{
					name: 'radius',
					type: 'number',
					description:
						"Corner radius for a known nested inset; omitted, the shape theme's image radius.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: the preview comes from `file`.',
				},
			],
		},
		{
			name: 'setPdfWorkerSrc(src)',
			description:
				'Points PDF rendering at a worker the site hosts itself, in place of the jsDelivr build.',
			props: [],
		},
	],
}

export default page
