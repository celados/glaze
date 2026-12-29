import { referenceMoves } from './compare.mjs'

/** A stationary reference needs an explicit reason; a moving reference must be traced normally. */
export function motionContract(trace) {
	const moves = referenceMoves(trace.rows, trace.probes)
	const error =
		!moves && !trace.staticReason
			? 'reference probes are static'
			: moves && trace.staticReason
				? 'reference moved despite static declaration'
				: null
	return { moves, error }
}
