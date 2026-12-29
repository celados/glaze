/**
 * DOM class checks that are safe where the class does not exist. Server
 * runtimes such as workerd define no `Element` or `Node`, so a bare `x
 * instanceof Element` throws a TypeError at render time. During SSR a node is
 * markup, never an element, so the answer there is `false`.
 */
export const isElement = (value: unknown): value is Element =>
	typeof Element !== 'undefined' && value instanceof Element

export const isNode = (value: unknown): value is Node =>
	typeof Node !== 'undefined' && value instanceof Node
