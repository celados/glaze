import type { DocPageData } from '../types'

import Color from './examples/color'
import color from './examples/color.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Inverse from './examples/inverse'
import inverse from './examples/inverse.tsx?code'
import Links from './examples/links'
import links from './examples/links.tsx?code'
import Loading from './examples/loading'
import loading from './examples/loading.tsx?code'
import Shortcut from './examples/shortcut'
import shortcut from './examples/shortcut.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'
import Variants from './examples/variants'
import variants from './examples/variants.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro: `\`<Button>\` (\`@celados/glaze/button\`) composes UI SDK's Button with Fluid Functionalism's centered flex-row slots: \`label\`, \`leadingIcon\`, \`trailingIcon\`, \`shortcut\`, and \`loading\`. Return a Promise from \`onClick\` for built-in pending state, or pass \`render={(p) => <a {...p} href="/x" />}\` to render a link. For triggers owned by another primitive (\`MenuTrigger\`, \`PopoverTrigger\`) or custom content, use \`buttonStyle()\` or \`button()\` from \`@celados/glaze/stylex/button\`.`,
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Variants',
			text: '5 variants, inline or full width: pass a `width: 100%` style via `styles` to stretch one to its container.',
			example: { Component: Variants, code: variants },
		},
		{
			title: 'With Icons',
			text: 'Pass `leadingIcon` and `trailingIcon` to align glyphs and tighten their side padding by 4px. Omit `label` with `leadingIcon` and an `aria-label` for a square icon-only button.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Keyboard Shortcut',
			text: '`shortcut` draws display-only key caps from [Kbd](/docs/kbd) with tighter trailing padding, automatically adapting cap contrast on filled variants. Bind the shortcut yourself and set `aria-keyshortcuts` when bound.',
			example: { Component: Shortcut, code: shortcut },
		},
		{
			title: 'Loading & Disabled',
			text: "Return a Promise from `onClick` (UI SDK's built-in pending state) or pass `loading` (for async form submissions). The content fades in place without shifting width and the CSS spinner turns in the variant's text color (no image resource, so strict CSP allows it; forced colors draw in CanvasText).",
			example: { Component: Loading, code: loading },
		},
		{
			title: 'Sizes',
			text: "Omitted, `size` follows the region's size theme; set it to pin one step.",
			example: { Component: Sizes, code: sizes },
		},
		{
			title: 'Color',
			text: "The primary fill follows the region's brand; `color` picks a status, `gray` (FF's ink) or an imported brand bundle. The other variants stay neutral.",
			example: { Component: Color, code: color },
		},
		{
			title: 'Links',
			text: 'Pass `render={(p) => <a {...p} href="/x" />}` to render a link with the same slots and look. `variant="link"` is text only, with no surface, padding or fixed height.',
			example: { Component: Links, code: links },
		},
		{
			title: 'Inverse',
			text: '`inverse` is the dark-mode primary in every mode, for one action on a dark surface (imagery, a dark brand band) without retheming the region around it.',
			example: { Component: Inverse, code: inverse },
		},
	],
	design: `- Layout: the root is always a centered \`inline-flex\` row spaced by \`size.buttonGap\`, so glyphs, labels and key caps align on one axis by default (including bare glyph children on \`button()\`). The label trims its cap box on boxed buttons and clips horizontally without cutting descenders.
- Press effect: the surface (\`::before\`) sits 1px inside the button and a same-color 1px box-shadow spread fills it back to full bounds; pressing collapses the spread, so the surface shrinks exactly 1px per side at any width.
- Secondary's fill is see-through (a foreground tint, lighter on hover), so it takes on whatever surface or tinted banner it sits on, and never seams, because an outer shadow renders only outside the surface box.
- The press geometry releases slowly and presses fast: the box-shadow runs 180ms on \`cubic-bezier(0.23, 1, 0.32, 1)\` at rest and drops to 80ms while pressed; background color always runs 80ms.
- Tertiary's border is an outer 1px shadow at rest that hands off to an inset 1px shadow when pressed, so the ring moves inward with the shrinking surface.
- Icons thicken on hover instead of the label changing: stroke width 1.5 → 2 over 80ms. Icons and trailing shortcuts sit 4px closer to their edge than text (12px vs 16px padding by default).
- Loading keeps the label and icons in place at opacity 0, so the button's width never changes; the CSS spinner (\`::after\`) overlays them. At rest on coarse pointers, \`::after\` expands the hit area to 44px.
- \`active\` forces the pressed colors at full size, for a button holding a menu or popover open; a button whose menu is open (\`aria-expanded\`) holds them by itself.
- Size ladder: default 36px tall with 13px text, compact 28px with 12px text; unset, it follows the size theme.`,
	api: [
		{
			name: 'Button',
			description:
				'Styled button on `@ui-sdk/solid/button`. Accepts UI SDK Button props (`onClick`, `disabled`, `focusableWhenDisabled`, `type`, `pendingAnnouncement`, `debug`, `render`, native attributes) except `children`.',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'Visible text label. Omit with `leadingIcon` and `aria-label` for a square icon-only button.',
				},
				{
					name: 'leadingIcon',
					type: 'IconComponent',
					description:
						'Leading glyph (`aria-hidden="true"`). Also the centered glyph when `label` is omitted.',
				},
				{
					name: 'trailingIcon',
					type: 'IconComponent',
					description:
						'Trailing glyph (`aria-hidden="true"`). Ignored when `label` is omitted.',
				},
				{
					name: 'shortcut',
					type: 'string',
					description:
						'Display-only shortcut hint (`"mod+k"`). Does not bind a key listener. Ignored when `label` is omitted.',
				},
				{
					name: 'loading',
					type: 'boolean',
					default: 'false',
					description:
						'External busy state (e.g. async form submit): fades content, shows the CSS spinner, blocks presses, and keeps focus unless `disabled` or `focusableWhenDisabled={false}`.',
				},
				{
					name: 'variant',
					type: "'primary' | 'secondary' | 'tertiary' | 'ghost' | 'destructive' | 'inverse' | 'link'",
					default: "'primary'",
					description:
						'`destructive` is a red wash under red text. `inverse` is the dark-mode primary in every mode. `link` is text only.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins one size step; omitted, the size theme applies.',
				},
				{
					name: 'shape',
					type: 'ShapeName',
					description: 'Pins the corners; omitted, the shape theme applies.',
				},
				{
					name: 'active',
					type: 'boolean',
					default: 'false',
					description:
						"Pressed colors at rest, e.g. while the button's menu is open.",
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The accent of the `primary` fill and the `link` text. Omitted, the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'A step-12 fill with step-1 text; step-12 link text.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: 'StyleX overrides for the button root, composed last.',
				},
			],
		},
		{
			name: 'buttonStyle(options?) / button(options?, ...styles)',
			description:
				'Part functions (`{ root, label, icon, shortcutCap }`) and root sugar (`button(...)`) from `@celados/glaze/stylex/button` for triggers (`MenuTrigger`, `PopoverTrigger`), bare links, or custom `busyContent`.',
			props: [
				{
					name: 'iconOnly',
					type: 'boolean',
					default: 'false',
					description:
						'A square, glyph-only button. Give the element an `aria-label`.',
				},
				{
					name: 'leadingIcon',
					type: 'boolean',
					default: 'false',
					description:
						"A glyph precedes the label: its side's padding tightens by 4px.",
				},
				{
					name: 'trailingIcon',
					type: 'boolean',
					default: 'false',
					description:
						"A glyph, count or key caps follow the label: its side's padding tightens by 4px.",
				},
				{
					name: 'busyContent',
					type: 'boolean',
					default: 'false',
					description:
						'The busy state is the button\'s own content (a label that swaps to "Saving…"), so `aria-busy` keeps the text and draws no spinner.',
				},
			],
		},
	],
}

export default page
