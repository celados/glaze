import { createContext } from 'solid-js'

export type MessageSide = 'start' | 'end'

export const MessageSideContext = createContext<{ side: () => MessageSide }>({
	side: () => 'start',
})
