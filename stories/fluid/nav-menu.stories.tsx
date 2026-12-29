import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'

// NavMenu's fixture case; its story lived with the deleted Sidebar's.
const meta = { title: 'Fluid/Nav menu' } satisfies Meta

export default meta

export const Default = fluidStory('fluid-nav-menu', 'default')
