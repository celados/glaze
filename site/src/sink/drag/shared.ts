import * as sand from '@celados/glaze/tokens/grays/sand.stylex'
import { region } from '@celados/glaze/tokens/regions'

/** Whether the visitor asked for less motion. Called from event handlers only, so never on the server. */
export const reduced = () =>
	matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Hardware's own ground: the patch bay is a dark panel whatever the page's
 * mode, as upstream draws it (an expressive block, docs/sink-porting.md#components).
 */
export const hardwareGround = () => region({ gray: sand, mode: 'dark' })
