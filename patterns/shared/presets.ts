// Easing and spring presets the patterns share (beUI lib/ease.ts and
// component-local transitions; see docs/provenance.md). A copied pattern keeps
// the presets it reads or switches to the app's own motion vocabulary.
export const easeOut = [0.16, 1, 0.3, 1] as const
export const easeInOut = [0.77, 0, 0.175, 1] as const
export const mouseSpring = { stiffness: 200, damping: 15, mass: 0.3 } as const
// beUI lib/ease.ts: press feedback for Button and ButtonLink.
export const buttonSpring = { stiffness: 500, damping: 30, mass: 0.6 } as const
export const buttonRipple = { duration: 1.6, ease: easeOut } as const
// beUI lib/ease.ts: state text/icon slot swaps.
export const buttonSwapSpring = {
	stiffness: 460,
	damping: 30,
	mass: 0.55,
} as const
// beUI button/metallic.tsx: quiet rim drift and hover chrome shimmer.
export const metallicDrift = { duration: 8, ease: easeInOut } as const
export const metallicShimmer = { duration: 2.4, ease: easeInOut } as const
// beUI lib/ease.ts: critically damped handle/fill glide.
export const sliderGlideSpring = {
	type: 'spring',
	stiffness: 700,
	damping: 50,
	mass: 0.5,
} as const
export const tabSpring = { stiffness: 170, damping: 24, mass: 1.2 } as const
// beUI lib/ease.ts: shared-layout size and position changes.
export const layoutSpring = {
	type: 'spring',
	stiffness: 360,
	damping: 32,
	mass: 0.6,
} as const
// beUI agents/message.tsx: sent rows rise once from the live edge.
export const messagePopSpring = {
	type: 'spring',
	stiffness: 480,
	damping: 32,
	mass: 0.62,
} as const
// beUI agents/message-bubble.tsx: one restrained bubble surface overshoot.
export const bubblePopSpring = {
	type: 'spring',
	stiffness: 520,
	damping: 27,
	mass: 0.52,
} as const
export const panelSpring = {
	type: 'spring',
	stiffness: 420,
	damping: 40,
	mass: 0.5,
} as const
export const contentEnter = { duration: 0.24, ease: easeOut } as const
export const contentExit = { duration: 0.16, ease: easeOut } as const
export const tiltPreset = {
	max: 12,
	perspective: 1000,
	spring: mouseSpring,
} as const
export type TiltPreset = {
	max: number
	perspective: number
	spring: { stiffness: number; damping: number; mass: number }
}
