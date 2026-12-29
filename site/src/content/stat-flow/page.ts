import type { DocPageData } from '../types'

import { EFFECT_UI } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Formats from './examples/formats'
import formats from './examples/formats.tsx?code'

const page: DocPageData = {
	intro: `${EFFECT_UI} The digits are \`number-flow\`'s (optional peer), through Glaze's \`NumberFlow\` binding (\`@celados/glaze/charts/number-flow\`).`,
	sections: [
		{
			title: 'Basic',
			text: 'A number and its label. When `value` changes, each digit rolls to its new value instead of the text being replaced.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Formats',
			text: "`formatOptions` are `Intl.NumberFormat` options in the reader's locale (whole numbers by default): currency, percent, compact notation. `prefix` and `suffix` add text around the number.",
			example: { Component: Formats, code: formats },
		},
	],
	design: `- Digits roll individually, so only the places that change move.
- The number is tabular and stays readable to assistive technology as one value, not a stream of digits.`,
	api: [
		{
			name: 'StatFlow',
			description:
				'Forwards native attributes (`id`, `data-*`, handlers) to its host.',
			props: [
				{ name: 'value', type: 'number', description: 'The statistic.' },
				{
					name: 'label',
					type: 'string',
					description: 'Its name, under the number.',
				},
				{
					name: 'formatOptions',
					type: 'NumberFlowFormat',
					default: '{ maximumFractionDigits: 0 }',
					description: '`Intl.NumberFormat` options.',
				},
				{
					name: 'prefix, suffix',
					type: 'string',
					description: 'Text before and after the number.',
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the number and label.',
				},
			],
		},
	],
}

export default page
