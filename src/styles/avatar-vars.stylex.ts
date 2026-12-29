import * as stylex from '@stylexjs/stylex'

// A toned avatar's initials tile, set on the root and read by the fallback.
// Unset ('initial', guaranteed-invalid), the fallback keeps FF's muted-ink
// tile resolved on itself.
export const avatarVars = stylex.defineVars({
	fill: 'initial',
	ink: 'initial',
})
