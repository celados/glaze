import source0 from '~/patterns/effects/action-swap?pattern'
import source2 from '~/patterns/effects/action-swap-blur?pattern'
import source1 from '~/patterns/effects/action-swap-cascade?pattern'
import source3 from '~/patterns/effects/action-swap-roll?pattern'

import type { DocPageData } from '../../types'

import { mergeSources } from '../merge'
import Blur from './examples/blur'
import blurCode from './examples/blur.tsx?code'
import Cascade from './examples/cascade'
import cascadeCode from './examples/cascade.tsx?code'
import Roll from './examples/roll'
import rollCode from './examples/roll.tsx?code'

const page: DocPageData = {
	intro: `\`ActionSwapButton\` takes \`items\` (an \`id\`, a \`label\`, an optional \`icon\` and \`ariaLabel\`) and shows the one whose \`id\` is \`value\`; \`onValueChange\` receives the next item's id on click. The button width springs between labels. \`ActionSwapText\` and \`ActionSwapIcon\` are the same swap without the button.

The three animations are also their own folders, each a thin preset over \`action-swap/\` with \`animation\` fixed: copy the one you use with \`action-swap/\`.`,
	sections: [
		{
			title: 'Cascade',
			text: `\`action-swap-cascade\`: the new label drops in letter by letter.`,
			example: { Component: Cascade, code: cascadeCode },
		},
		{
			title: 'Blur',
			text: `\`action-swap-blur\`: the old label blurs out as the new one sharpens. With \`iconOnly\` and \`size="icon"\`, only the icon swaps.`,
			example: { Component: Blur, code: blurCode },
		},
		{
			title: 'Roll',
			text: `\`action-swap-roll\`: each letter rolls on its own slot, like a counter.`,
			example: { Component: Roll, code: rollCode },
		},
	],
	source: mergeSources(source0, source1, source2, source3),
}

export default page
