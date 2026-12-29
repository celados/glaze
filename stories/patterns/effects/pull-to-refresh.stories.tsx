import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Pull to Refresh' } satisfies Meta

export default meta

/** Pull down the activity feed and release to load the latest updates. */
export const Default = previewStory(() => (
	<GesturePreview id="pull-to-refresh" />
))
