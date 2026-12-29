import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: { default: 'column', '@media (min-width: 640px)': 'row' },
		alignItems: {
			default: 'center',
			'@media (min-width: 640px)': 'flex-start',
		},
		gap: 24,
	},
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
	box: {
		boxSizing: 'border-box',
		width: 256,
		height: 224,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	// The platform's scrollbar: hidden until you scroll on macOS, its own grey on
	// top of the design when it shows.
	// oxlint-disable-next-line glaze-repo/native-scroll -- the platform's bar, shown on purpose as the problem ScrollArea solves (data-native-scrollbar-demo exempts it from tests/native-scrollbars.ts)
	native: { overflowY: 'auto' },
	rows: { display: 'flex', flexDirection: 'column', padding: 12 },
	row: { paddingInline: 12, paddingBlock: 8, whiteSpace: 'nowrap' },
	label: { textAlign: 'center' },
})

const releases = Array.from(
	{ length: 24 },
	(_, i) => `v1.${23 - i}.0 — maintenance release`,
)

function Rows() {
	return (
		<div {...stylex.props(s.rows)}>
			<For each={releases}>
				{(release) => <div {...text({}, s.row)}>{release}</div>}
			</For>
		</div>
	)
}

export default function ScrollbarsProblem() {
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.column)}>
				<div
					tabindex="0"
					role="region"
					aria-label="Releases, native scrollbar"
					data-native-scrollbar-demo
					{...stylex.props(s.box, s.native)}
				>
					<Rows />
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					<span aria-hidden="true">❌</span> The native scrollbar hides until
					you scroll, so the list looks cut off
				</span>
			</div>
			<div {...stylex.props(s.column)}>
				<ScrollArea styles={s.box}>
					<ScrollAreaViewport
						role="region"
						aria-label="Releases"
						fade="vertical"
					>
						<ScrollAreaContent>
							<Rows />
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					<span aria-hidden="true">✅</span> ScrollArea shows its scrollbar on
					hover and fades the edges
				</span>
			</div>
		</div>
	)
}
