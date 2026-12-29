import source0 from '~/patterns/blocks/signup-form?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Each field validates once it was left (\`validate\` replaces the built-in rules) and takes its error on a reserved line, so nothing below moves; a valid field shows a tick. The password shows a four-step strength meter, and one eye shows or hides both passwords. \`onSubmit\` gets the values: while its Promise runs the button reads Creating account, a rejection shows \`errorMessage\` and Try again, success shows Account created. \`values\` / \`onValuesChange\` and \`status\` control it from outside. The fields are Glaze's \`Field\`, \`PasswordInput\` and \`Checkbox\`. This example rejects \`taken@example.com\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
