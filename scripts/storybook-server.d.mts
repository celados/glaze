export const logFile: string
export const IDENTITY_PATH: string
export function storybookPort(): number
export function storybookDevCommand(port: number): string

export interface Identity {
	worktree: string
	mode: string
	nonce: string | null
	pid: number
}
export interface State {
	pid: number
	port: number
	startedAt: string
	nonce: string
	worktree: string
}
export interface Deps {
	root: string
	port: number
	log: string
	now(): number
	sleep(ms: number): Promise<void>
	nonce(): string
	self: { pid: number; startedAt: string }
	startedAt(pid: number): string
	spawn(port: number, nonce: string): number
	signalGroup(pid: number, signal: 'SIGTERM' | 'SIGKILL'): void
	groupAlive(pid: number): boolean
	probe(port: number): Promise<{ identity?: Identity; indexOk: boolean }>
	state: { read(): State | undefined; write(s: State): void; remove(): void }
	lock: {
		create(content: string): boolean
		read(): string | undefined
		ageMs(): number
		takeOver(seen: string | undefined): void
		remove(): void
	}
}
export function createLifecycle(d: Deps): {
	ensure(options?: {
		timeoutMs?: number
	}): Promise<{ url: string; pid: number | undefined; started: boolean }>
	stop(): Promise<string>
	status(): Promise<{
		url: string
		port: number
		up: boolean
		identity: Identity | undefined
		mine: boolean
		pid: number | undefined
	}>
}
export function ensureStorybook(options?: {
	timeoutMs?: number
}): Promise<{ url: string; pid: number | undefined; started: boolean }>
export function stopStorybook(): Promise<string>
export function storybookStatus(): ReturnType<
	ReturnType<typeof createLifecycle>['status']
>
