import source0 from '~/patterns/blocks/availability-scheduler?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`value\` / \`onChange\` (or \`defaultValue\`, default Monday to Friday 9 to 5) hold the week: per day, \`enabled\` and its \`ranges\` of \`HH:MM\` start and end. A day's switch turns it on (with 9 to 5 when it had no range) or off; the time selects offer \`step\`-minute slots (default 30) and keep each range's end after its start; plus adds a range an hour after the last, the cross removes one. The copy button opens a popover of the other days to copy the day's hours to, or Every day. The parts are Glaze's \`Switch\`, \`Select\`, \`Popover\`, \`CheckboxGroup\` and \`Tooltip\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
