import source1 from '~/patterns/effects/magnetic?pattern'
import source0 from '~/patterns/effects/magnetic-button?pattern'

import type { DocPageData } from '../../types'

import { mergeSources } from '../merge'
import Button from './examples/button'
import buttonCode from './examples/button.tsx?code'
import Wrapper from './examples/wrapper'
import wrapperCode from './examples/wrapper.tsx?code'

const page: DocPageData = {
	intro: `Two folders: \`magnetic-button\` is a \`button()\` from \`@celados/glaze/stylex/button\` with the pull built in; \`magnetic\` wraps anything.`,
	sections: [
		{
			title: 'Magnetic button',
			text: `Takes the \`button()\` options (\`variant\`, \`size\`, \`trailingIcon\`…) and native button attributes; \`strength\` (0.25 by default) is how far it follows the pointer.`,
			example: { Component: Button, code: buttonCode },
		},
		{
			title: 'Wrapper',
			text: `\`Magnetic\` pulls whatever it wraps; \`strength\` defaults to 0.35.`,
			example: { Component: Wrapper, code: wrapperCode },
		},
	],
	source: mergeSources(source0, source1),
}

export default page
