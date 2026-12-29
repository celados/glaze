import type { DocPageData } from '../types'

import Balance from './examples/balance'
import balance from './examples/balance.tsx?code'
import Markdown from './examples/markdown'
import markdown from './examples/markdown.tsx?code'
import NoGos from './examples/no-gos'
import noGos from './examples/no-gos.tsx?code'
import Numbers from './examples/numbers'
import numbers from './examples/numbers.tsx?code'
import Pretty from './examples/pretty'
import pretty from './examples/pretty.tsx?code'
import Scale from './examples/scale'
import scale from './examples/scale.tsx?code'
import Trim from './examples/trim'
import trim from './examples/trim.tsx?code'
import Weight from './examples/weight'
import weight from './examples/weight.tsx?code'

const page: DocPageData = {
	intro: `Typography is hard. Every style you add makes it clunkier, so the system is
mostly what was cut until only the essential rules remained. Those rules power
every component, and each one is simple. Applying them on every surface is what
makes it hard. In Glaze they are one style function, \`text()\`
(\`@celados/glaze/stylex/text\`), on any element.`,
	sections: [
		{
			title: 'The rules',
			text: `- 6 roles for the whole interface, from the page title to captions.
- 3 weights: regular for text, semibold for headings and selected items, bold for the page title.
- 2 text colors: foreground and muted, and red only for errors.
- 1 font family: [Inter Variable](https://rsms.me/inter/), loaded by the app with its \`opsz\` axis. Another variable family is a root theme of \`font\`.`,
		},
		{
			title: 'The no-gos',
			text: `- No uppercase: hierarchy comes from size and weight.
- No letter-spacing: Inter's optical sizing handles it.
- No eyebrows: a section starts with its title.
- No opacity for text: it's foreground or muted, never a faded step of them. Translucent text changes with whatever is behind it.
- No raw sizes: a \`fontSize: 15\` is a seventh role nobody else uses.`,
			example: { Component: NoGos, code: noGos },
		},
		{
			title: 'The scale',
			text: `Six roles, each a size and a whole-pixel line height. Pick the role by
purpose, not by the pixel size you want; the element keeps its semantics, so an
\`<h2>\` can wear \`title\`. A compact region (\`sizes.compact\`) drops every role
one notch, size and leading together.

| Role | Default | Compact | For |
| --- | --- | --- | --- |
| \`display\` | 28/34, bold | 24/30 | The page title |
| \`heading\` | 20/28, semibold | 18/24 | A section of a long page |
| \`title\` | 16/22, semibold | 15/20 | A card, dialog or panel title |
| \`subtitle\` | 14/20 | 13/18 | A lead line, a chat bubble |
| \`body\` | 13/20 | 12/18 | Everything else |
| \`caption\` | 12/16 | 11/14 | Metadata, hints, timestamps |

Body's 20px line puts a padded row on the ladder: 8 + 20 + 8 = 36px, and
5 + 18 + 5 = 28px compact.`,
			example: { Component: Scale, code: scale },
		},
		{
			title: 'Markdown',
			text: `Rendered Markdown (\`@celados/glaze/markdown\`, styled by
\`@celados/glaze/markdown.css\`) reads the same tokens: foreground and muted ink,
the semibold pair for headings and bold, the body size of the region's step,
the brand's text color for links. It keeps a reading rhythm of its own, a 1.7
line height with headings sized relative to the body, for long prose.`,
			example: { Component: Markdown, code: markdown },
		},
		{
			title: 'Spacing',
			text: `The last block carries no space below it, so streaming text never shifts:
a block that arrives opens its gap under what is already there. Gaps are in \`em\`
and scale with the text; where two meet, the larger one holds.

| Gap | \`em\` | Default | Compact |
| --- | --- | --- | --- |
| Above a level 1 heading | 2.1 | 27.3px | 25.2px |
| Above a level 2 heading | 1.75 | 22.75px | 21px |
| Above a level 3 heading | 1.54 | 20px | 18.5px |
| Above levels 4 to 6 | 1.4 | 18.2px | 16.8px |
| Below a heading, between blocks | 0.9 | 11.7px | 10.8px |
| Between list items | 0.4 | 5.2px | 4.8px |
| Around a divider | 1.5 | 19.5px | 18px |`,
		},
		{
			title: '5 tweaks',
			text: 'Small details that keep text still, snug in its box, and evenly wrapped.',
		},
		{
			title: 'Weight without reflow',
			text: `Each weight carries its own optical size, so semibold labels keep their width.
Weights are \`font.normal\`, \`font.semibold\` and \`font.bold\`: each pairs
Inter's \`wght\` with an optical size (400 at opsz 14, 550 at 18, 700 at 25), set
as \`font-variation-settings\`, never \`fontWeight\`. Load
\`@fontsource-variable/inter/opsz.css\` (the face with the optical-size axis);
without it the weights still apply and labels widen slightly. Idea from
[@lochieaxon](https://x.com/lochieaxon/status/2061631101999968701). Click a row.`,
			example: { Component: Weight, code: weight, hideHeader: true },
		},
		{
			title: 'Steady numbers',
			text: 'Changing numbers use `tabular-nums` so every digit is the same width and the words after them hold still.',
			example: { Component: Numbers, code: numbers, hideHeader: true },
		},
		{
			title: 'Trimmed labels',
			text: 'Labels use `text-box: trim-both cap alphabetic` so the padding you set is the space you see. Idea from [@jakubkrehel](https://interfaces.dev/magazine/issues/working-with-type).',
			example: { Component: Trim, code: trim, hideHeader: true },
		},
		{
			title: 'Balanced headings',
			text: 'Headings use `text-wrap: balance` so their lines come out even.',
			example: { Component: Balance, code: balance, hideHeader: true },
		},
		{
			title: 'Pretty paragraphs',
			text: 'Paragraphs use `text-wrap: pretty` so none ends on a lone word.',
			example: { Component: Pretty, code: pretty, hideHeader: true },
		},
		{
			title: "An app's own ladder",
			text: `A marketing hero or a data-dense numeral is a product token, not a seventh
role: build it in the app's own \`defineVars\` from the nine-step
\`typography.fontSize1…9\` / \`lineHeight1…9\` scale ([Theming](/docs/theming)).
Editable fields get 16px on touch screens (\`input()\` and the Field controls do
this already), because iOS Safari zooms into a focused field under 16px; never
stop the zoom with \`maximum-scale=1\`, which also blocks pinch zoom.`,
		},
	],
	design: `- Pick the role by purpose, then check its default/compact pair: a 14/13px chat bubble is \`subtitle\` at both steps.
- Every line height is a whole pixel and paired with its size, so a caption in a menu and a caption in a table share one rhythm.
- \`text()\` resets margin, letter-spacing and case on the element, and sets the family, so a role reads the same on an \`h2\`, a \`label\` or a \`time\`.
- \`tone: 'inherit'\` keeps a fill's foreground (text on a solid button or a tinted badge); \`danger\` is for errors only.
- Labels that change weight (tabs, menus, the sidebar) reserve their semibold width with a hidden copy in the same grid cell.`,
	api: [
		{
			name: 'text(options, ...styles)',
			description:
				'`@celados/glaze/stylex/text`. A role as `{ class, style }` for any element; extra StyleX styles compose after and win. `textStyleList(options, extra)` returns the ordered styles for composing with another look.',
			props: [
				{
					name: 'role',
					type: "'display' | 'heading' | 'title' | 'subtitle' | 'body' | 'caption'",
					default: "'body'",
					description: 'What the text is for.',
				},
				{
					name: 'tone',
					type: "'default' | 'muted' | 'danger' | 'inherit'",
					default: "'default'",
					description:
						"`muted` is the secondary ink; `inherit` keeps the parent's color.",
				},
				{
					name: 'weight',
					type: "'normal' | 'semibold' | 'bold'",
					description:
						"Omitted, the role's: bold for display, semibold for heading and title, normal for the rest. `semibold` marks a selected item.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins one density step; omitted, the region's size theme applies.",
				},
			],
		},
		{
			name: 'font',
			description:
				'`@celados/glaze/tokens.stylex`. A family theme (`createTheme(font, …)`) restates all five.',
			props: [
				{
					name: 'sans',
					type: 'font-family',
					default: "'Inter Variable', 'Inter', system-ui, sans-serif",
					description: 'The interface family.',
				},
				{ name: 'mono', type: 'font-family', description: 'Code.' },
				{
					name: 'normal',
					type: 'font-variation-settings',
					default: "'wght' 400, 'opsz' 14",
					description: 'Text.',
				},
				{
					name: 'semibold',
					type: 'font-variation-settings',
					default: "'wght' 550, 'opsz' 18",
					description: 'Headings and selected items.',
				},
				{
					name: 'bold',
					type: 'font-variation-settings',
					default: "'wght' 700, 'opsz' 25",
					description: 'The display role only.',
				},
			],
		},
	],
}

export default page
