import * as stylex from '@stylexjs/stylex'
export const shaderBackgroundStyles = stylex.create({
	root: { width: '100%', height: '100%' },
	width: (width: string) => ({ width }),
	height: (height: string) => ({ height }),
})
