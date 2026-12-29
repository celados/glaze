export const worktreeRoot: string
export const worktreeId: string
export const portSlots: {
	readonly storybook: 0
	readonly storybookStatic: 1
	readonly ssrHydration: 6
	readonly ssrHydrationHmr: 7
}
export function worktreePort(slot: keyof typeof portSlots): number
