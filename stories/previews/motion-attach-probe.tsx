import { createMemo, createSignal, For, Loading, Show } from 'solid-js'

import { motion } from '../../src/components/motion'
import { Slider } from '../../src/components/slider'
import { Switch } from '../../src/components/switch'

function deferred<T>() {
	let resolve!: (value: T) => void
	const promise = new Promise<T>((done) => {
		resolve = done
	})
	return { promise, resolve }
}

export function MotionAttachProbe() {
	const rows = deferred<number[]>()
	const account = deferred<string>()
	const rows$ = createMemo(() => rows.promise)
	const account$ = createMemo(() => account.promise)
	const [mounted, setMounted] = createSignal(true)
	let status!: HTMLOutputElement
	let attachments = 0
	let cleanups = 0
	const report = () => {
		status.textContent = `${attachments} attached, ${cleanups} cleaned`
	}
	function Row() {
		const attach = motion((element) => {
			attachments++
			element.dataset.connectedAtAttach = String(element.isConnected)
			element.dataset.childrenAtAttach = String(element.children.length)
			report()
			return () => {
				cleanups++
				report()
			}
		})
		return (
			<div
				ref={(element) => {
					attach(element)
					queueMicrotask(() => {
						status.dataset.detached = String(!element.isConnected)
					})
				}}
				data-testid="motion-row"
			>
				<Switch checked={true} onCheckedChange={() => {}} label="Enabled" />
				<Slider defaultValue={40} label="Deferred value" variant="scrubber" />
			</div>
		)
	}
	return (
		<div>
			<button onClick={() => rows.resolve([1])}>Resolve rows</button>
			<button onClick={() => account.resolve('Ready')}>Resolve account</button>
			<button onClick={() => setMounted(false)}>Unmount pending content</button>
			<output ref={status} data-testid="motion-status">
				0 attached, 0 cleaned
			</output>
			<Show when={mounted()}>
				<Loading fallback={<span>Waiting for sources</span>}>
					<For each={rows$()}>{() => <Row />}</For>
					<span>{account$()}</span>
				</Loading>
			</Show>
		</div>
	)
}

export function MotionRefProbe() {
	const [mounted, setMounted] = createSignal(true)
	let status!: HTMLOutputElement
	let attachments = 0
	let cleanups = 0
	const report = () => {
		status.textContent = `${attachments} attached, ${cleanups} cleaned`
	}
	function Targets() {
		let first!: HTMLDivElement
		let second!: HTMLDivElement
		const attach = motion((element) => {
			attachments++
			element.dataset.active = 'true'
			report()
			return () => {
				cleanups++
				delete element.dataset.active
				report()
			}
		})
		return (
			<div>
				<div
					ref={(element) => {
						first = element
						attach(element)
					}}
					data-testid="first-target"
				>
					First
				</div>
				<div ref={second} data-testid="second-target">
					Second
				</div>
				<button onClick={() => attach(first)}>Repeat ref</button>
				<button onClick={() => attach(second)}>Replace ref</button>
				<button onClick={() => attach(null)}>Clear ref</button>
				<button
					onClick={() => {
						attach(first)
						attach(second)
					}}
				>
					Supersede ref
				</button>
				<button
					onClick={() => {
						attach(first)
						setMounted(false)
					}}
				>
					Dispose queued ref
				</button>
			</div>
		)
	}
	return (
		<div>
			<output ref={status} data-testid="ref-status">
				0 attached, 0 cleaned
			</output>
			<Show when={mounted()}>
				<Targets />
			</Show>
		</div>
	)
}
