import type { Element } from 'solid-js'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'

import { tiltStyles } from './tilt'
import { attachTilt } from './tilt.motion'
export function TiltCard(props: { children: Element; preview?: boolean }) {
	return (
		<div
			data-testid="tilt-card"
			ref={motion(attachTilt)}
			{...stylex.attrs(tiltStyles.root, props.preview && tiltStyles.preview)}
		>
			{props.children}
			<div data-glare aria-hidden="true" {...stylex.attrs(tiltStyles.glare)} />
		</div>
	)
}
