import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'
import Limits from './examples/limits'
import limits from './examples/limits.tsx?code'
import Single from './examples/single'
import single from './examples/single.tsx?code'
import WithFiles from './examples/with-files'
import withFiles from './examples/with-files.tsx?code'

const page: DocPageData = {
	intro:
		'Choose, drop or paste files: a drop zone with a browse button, and a row per file under it with its name, size and a remove button. The value is a list of `File`s.',
	sections: [
		{
			title: 'Basic',
			text: 'Drop files on the zone, browse for them, or paste them while focus is inside it. With `multiple`, accepted files join the list; each row removes its file.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With files',
			text: 'A row per file with a glyph for its type, its name (truncated when long) and its size.',
			example: { Component: WithFiles, code: withFiles },
		},
		{
			title: 'Types and limits',
			text: "`accept` takes MIME types, wildcards and extensions (`image/*`, `.pdf`), for the picker, drops and pastes alike. `maxFiles` caps the count, `minSize` and `maxSize` the bytes per file. A refused file never joins the value: `onReject` receives it with its `reasons` (`file-type`, `file-too-large`, `too-many-files`…), so you can say why it was left out. While files are dragged over, the zone's edge turns to the danger color when their types won't be accepted.",
			example: { Component: Limits, code: limits },
		},
		{
			title: 'One file',
			text: 'Without `multiple`, a new file replaces the current one, and a refused file leaves it unchanged. `heading`, `hint`, `triggerLabel` and `listLabel` set the words.',
			example: { Component: Single, code: single },
		},
		{
			title: 'In a form',
			text: "In a `Field`, the field's label names the zone. With `name`, the files submit with the form; `required` blocks an empty submit, and Reset clears the list.",
			example: { Component: Form, code: form },
		},
		{
			title: 'Disabled',
			text: 'Dimmed, no drops, and the browse button out of reach.',
			example: { Component: Disabled, code: disabled },
		},
	],
	design: `- FF has no upload component; the look comes from the attachments of FF's InputMessage: a box on the second surface whose 1px edge recolors in place: the border color on hover, the focus blue while an accepted file is dragged over, the danger border for a file the input refuses.
- Inside the zone: a muted glyph, the heading and the hint, and the browse button, with 20px of padding top and bottom and 16px at the sides.
- Under it, a row per file at the control height: the type's glyph, the name, the size and a quiet remove button. A row is the list's focusable item; its focus ring is an outline, so nothing on it clips.`,
	api: [
		{
			name: 'FileInput',
			sdk: 'file-input',
			props: [
				{
					name: 'heading',
					type: 'string',
					default: "'Drag and drop files here'",
					description: "The zone's heading.",
				},
				{
					name: 'hint',
					type: 'string',
					description:
						'A muted line under the heading (the accepted types, a size limit).',
				},
				{
					name: 'triggerLabel',
					type: 'string',
					default: "'Browse files'",
					description: "The browse button's label.",
				},
				{
					name: 'listLabel',
					type: 'string',
					default: "'Files'",
					description: "The file list's name.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the zone and the rows to one density step; omitted, the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: Glaze renders the zone and a row per file. Another structure (image previews, an attachment composer, a page-wide drop) uses UI SDK's file input parts with `@celados/glaze/stylex/file-input`.",
				},
			],
		},
	],
}

export default page
