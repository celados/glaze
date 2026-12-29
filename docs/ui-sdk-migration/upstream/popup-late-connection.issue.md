---
type: Draft
title: Select stays in document flow when the Solid view connects after rendering
---

# Select stays in document flow when the Solid view connects after rendering

### Package and version

Official `@ui-sdk/core` and `@ui-sdk/solid` 0.1.0-beta.24 and 0.1.0-beta.25.

### Framework

Solid and `@solidjs/web` 2.0.5. Client-only Vite build with `@solidjs/vite-plugin` 3.0.1.

### Minimal reproduction

In a client-only Vite app with the Solid plugin, load this entry from an HTML document.
Run `vite build` and serve the build. Click **Attach view**, then press Escape.

```tsx
import { render } from '@solidjs/web'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@ui-sdk/solid/select'

const view = document.createElement('div')
const attach = document.createElement('button')
attach.textContent = 'Attach view'
document.body.append(attach)
attach.onclick = () => document.body.append(view)

render(
	() => (
		<Select defaultOpen defaultValue="en">
			<SelectTrigger aria-label="Language">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				<SelectItem value="en">English</SelectItem>
			</SelectContent>
		</Select>
	),
	view,
)
```

### Expected and actual

Expected. The Select docs say the popup uses the top layer without a portal. After the
view connects, the listbox should match `:popover-open` and Escape should close it.

Actual. The connected listbox has `data-open` and `data-presentation="popover"`, with no
`popover` attribute or positioning style. Its computed position is `static`. Escape leaves
the trigger expanded. No browser error is reported.

### Checked

- Reproduced with both UI SDK versions in Chrome for Testing on a local HTTP page.
- The popup displays and closes when the view is attached before calling `render`.
- The popup also displays and closes when `SelectContent` receives an already connected
  `container` while the view is detached.
