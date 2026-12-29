import { createContext, useContext } from 'solid-js'

/**
 * True inside a Glaze dialog or drawer: a window Escape closes. UI SDK keeps
 * its dialog context private, so Glaze's content parts provide this one, and a
 * part that names the keys (`CommandFooter`'s Close Esc, as in FF's command
 * menu) reads it instead of taking a prop.
 */
export const DialogScope = createContext(false)

/** Whether this code renders inside a Glaze dialog or drawer. */
export const useInDialog = (): boolean => useContext(DialogScope)
