import type { DocPageData } from '../types'

const page: DocPageData = {
	intro: `Glaze is the Celados component library. Its design is
[Fluid Functionalism](https://www.fluidfunctionalism.com) by Micka Touillaud:
the motion system, the fluid hover, the surfaces, the sizes, the type scale and
the look of every component it shares with FF are FF's, and so is much of the
writing on these pages. Glaze brings them to Solid 2 on
[UI SDK](https://ui-sdk.dev), which owns the behavior (state, keyboard,
focus, accessibility, forms), and gathers in the other good work it builds on
([Credits](/docs/credits)): bklit's charts, Effect UI, beUI, ramka.

What Glaze adds is the unification: one theming contract in StyleX tokens, one
set of style functions and motion for every component, server rendering, and
the components FF does not have.

Every example on this site is the real component, rendered on the server and
hydrated by the site itself. The panel on the right applies Glaze's stock
themes to the whole site.`,
	sections: [
		{
			title: 'Install',
			text: `Glaze is published to the Celados registry as \`@celados/glaze\`, with
\`solid-js\`, \`@solidjs/web\`, \`@ui-sdk/core\` and \`@ui-sdk/solid\` as peers.

\`\`\`sh
bun add @celados/glaze @ui-sdk/core @ui-sdk/solid
\`\`\`

Each component is its own module: \`import { Switch } from '@celados/glaze/switch'\`.
Load Inter with its \`opsz\` axis (\`@fontsource-variable/inter/opsz.css\`) so
labels change weight without changing width.`,
		},
		{
			title: 'For agents',
			text: `Every page has a Markdown twin: add \`.md\` to its URL. [llms.txt](/llms.txt)
lists them all.`,
		},
	],
}

export default page
