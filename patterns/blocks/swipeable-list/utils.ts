export type SwipeSide = 'left' | 'right'
export type SwipeRelease = {
	position: number
	velocity: number
	openSide: SwipeSide | null
	leftWidth: number
	rightWidth: number
	threshold: number
}
export function swipeReleaseSide(state: SwipeRelease): SwipeSide | null {
	if (state.openSide === 'left')
		return state.position < state.leftWidth * 0.72 || state.velocity < -320
			? null
			: 'left'
	if (state.openSide === 'right')
		return Math.abs(state.position) < state.rightWidth * 0.72 ||
			state.velocity > 320
			? null
			: 'right'
	if (
		state.leftWidth > 0 &&
		(state.position > Math.max(state.threshold, state.leftWidth * 0.46) ||
			(state.velocity > 720 && state.position > 14))
	)
		return 'left'
	if (
		state.rightWidth > 0 &&
		(state.position < -Math.max(state.threshold, state.rightWidth * 0.46) ||
			(state.velocity < -720 && state.position < -14))
	)
		return 'right'
	return null
}
export const swipeReleaseVelocity = (velocity: number) =>
	Math.max(-1500, Math.min(1500, velocity))
export function swipeElasticPosition(
	position: number,
	leftWidth: number,
	rightWidth: number,
) {
	if (position > leftWidth) return leftWidth + (position - leftWidth) * 0.04
	if (position < -rightWidth)
		return -rightWidth + (position + rightWidth) * 0.04
	return position
}
