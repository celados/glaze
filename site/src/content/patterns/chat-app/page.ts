import source0 from '~/patterns/agents/chat-app.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`ChatApp\` is the Sidebar pattern's \`SidebarProvider\` framed as one panel: \`Sidebar\` and \`SidebarInset\` go inside it, and the inset holds the header, a \`MessageScroller\` and \`InputMessage\`. While uncontrolled, the sidebar closes when the frame gets narrower than \`collapseSidebarBelow\` (600px by default) and opens again when it widens; a controlled \`open\` leaves that to the app. Send a message to see the reply stream in.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
