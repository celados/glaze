import type { DocPageData } from '../types'

import Combo from './examples/combo'
import combo from './examples/combo.tsx?code'
import InText from './examples/in-text'
import inText from './examples/in-text.tsx?code'
import Inverted from './examples/inverted'
import inverted from './examples/inverted.tsx?code'
import Key from './examples/key'
import key from './examples/key.tsx?code'
import Listen from './examples/listen'
import listen from './examples/listen.tsx?code'

const page: DocPageData = {
	intro: `Key caps on native \`<kbd>\` elements, one cap per key: ⌘ and K are two caps,
held in an outer \`<kbd>\`. \`KeyCaps\` (\`@celados/glaze/kbd\`) draws a whole
shortcut from one string; the style functions (\`@celados/glaze/stylex/kbd\`)
are for caps you lay out yourself. Menu, Command and Button shortcuts draw
the same cap.`,
	sections: [
		{
			title: 'Key',
			text: '`kbd()` styles one cap. A symbol key takes `kbdGlyph()`, which draws it in the sans face at letter size.',
			example: { Component: Key, code: key },
		},
		{
			title: 'Combo',
			text: "One string per shortcut, in UI SDK's syntax. `mod` is ⌘ on a Mac and Ctrl elsewhere, so the same code draws the right keys for each reader.",
			example: { Component: Combo, code: combo },
		},
		{
			title: 'In text',
			text: 'The caps sit on the text baseline, so a hint reads inline. On a control that announces its shortcut through `aria-keyshortcuts`, give the caps `aria-hidden` so it is not read twice.',
			example: { Component: InText, code: inText },
		},
		{
			title: 'On a dark surface',
			text: 'A primary button draws its `shortcut` in the inverted cap. `kbdInverted()` is that cap for a dark surface of your own (a tooltip, a toast): a light tint with the page color as its ink.',
			example: { Component: Inverted, code: inverted },
		},
		{
			title: 'Listen for it',
			text: "UI SDK's `useShortcut` reads the same string, so the cap you show and the key you handle never disagree. A combo with a modifier runs inside text fields too; here a `scope` keeps it to the draft while focus is inside.",
			example: { Component: Listen, code: listen },
		},
	],
	design: `- Every cap is one look: 18px high, 2px corners, a foreground tint at 8% and no outline, the mono face at 11px for letters and the sans face for glyphs (⌘ ↵ ←) so they draw at letter size.
- The corners and type stay the same under every shape and size setting; only the scaling factor scales them.
- Caps in a combination sit 2px apart; a wide key (Esc, Ctrl) grows from the 18px minimum with 4px side padding.
- A shortcut is written once, in the syntax Command and Menu use: \`mod+shift+p\` draws ⌘⇧P on a Mac and Ctrl Shift P elsewhere, and \`useShortcut\` listens for the same string.
- The server can't see the platform: the server and the first client render draw the same keys, and each cap updates to the reader's platform after mount, so hydration matches.
- The inverted cap swaps to a 15% tint of the page color with the page color as its ink, so it reads on any dark fill.`,
	api: [
		{
			name: 'KeyCaps',
			description:
				'A shortcut as one cap per key in an outer `<kbd>`, which takes the native attributes and handlers.',
			props: [
				{
					name: 'keys',
					type: 'string',
					description:
						"The shortcut in UI SDK's syntax (`mod+shift+p`), one cap per key, formatted for the platform.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the outer `<kbd>`, composed after Glaze's.",
				},
				{
					name: 'capStyles',
					type: 'StyleArg',
					description: "StyleX overrides for each cap, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Ignored: the caps are drawn from `keys`.',
				},
			],
		},
		{
			name: 'kbd(...styles)',
			description:
				'One key cap as spreadable `class` and `style`: `<kbd {...kbd()}>K</kbd>`. Extra StyleX styles compose after the recipe and win conflicts.',
			props: [],
		},
		{
			name: 'kbdGlyph(...styles)',
			description: 'The cap for a symbol key (⌘ ⇧ ↵ ↑), in the sans face.',
			props: [],
		},
		{
			name: 'kbdInverted(...styles)',
			description: 'The same cap on a dark surface.',
			props: [],
		},
		{
			name: 'kbdGroup(...styles)',
			description:
				"The row that holds a combination's caps, on an outer `<kbd>`.",
			props: [],
		},
	],
}

export default page
