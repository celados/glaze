// The slice of workerd's runtime the Worker entry (worker.ts) uses. Not
// @cloudflare/workers-types: its globals clash with the DOM lib the app is
// typed against.
declare module 'cloudflare:workers' {
	export interface ExecutionContext {
		waitUntil(promise: Promise<unknown>): void
	}
	export interface WorkerVersionMetadata {
		readonly id: string
		readonly tag: string
		readonly timestamp: string
	}
	export abstract class WorkerEntrypoint<Env = unknown> {
		protected ctx: ExecutionContext
		protected env: Env
		constructor(ctx: ExecutionContext, env: Env)
	}
}
