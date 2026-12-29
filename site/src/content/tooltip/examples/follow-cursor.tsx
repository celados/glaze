import { colors, shape } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 24,
	},
	track: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.item,
		fontSize: 12,
		color: colors.mutedForeground,
		cursor: 'default',
	},
	wide: { width: 256, height: 48 },
	tall: { width: 48, height: 160 },
	turned: { rotate: '90deg', whiteSpace: 'nowrap' },
})

type Point = { x: number; y: number }

/** A tooltip on a long trigger that keeps up with the pointer along one axis. */
export default function TooltipFollowCursor() {
	const [alongX, setAlongX] = createSignal<Point | null>(null)
	const [alongY, setAlongY] = createSignal<Point | null>(null)
	return (
		<div {...stylex.attrs(s.row)}>
			<Tooltip>
				<TooltipTrigger
					render={(props) => (
						<div
							{...props}
							{...stylex.attrs(s.track, s.wide)}
							onPointerMove={(event) => {
								const box = event.currentTarget.getBoundingClientRect()
								setAlongX({ x: event.clientX, y: box.top })
							}}
						>
							Move along me
						</div>
					)}
				/>
				<TooltipContent side="top" anchor={alongX()}>
					Following x
				</TooltipContent>
			</Tooltip>
			<Tooltip>
				<TooltipTrigger
					render={(props) => (
						<div
							{...props}
							{...stylex.attrs(s.track, s.tall)}
							onPointerMove={(event) => {
								const box = event.currentTarget.getBoundingClientRect()
								setAlongY({ x: box.right, y: event.clientY })
							}}
						>
							<span {...stylex.attrs(s.turned)}>Move along me</span>
						</div>
					)}
				/>
				<TooltipContent side="right" anchor={alongY()}>
					Following y
				</TooltipContent>
			</Tooltip>
		</div>
	)
}
