# Resizable

Import Resizable, ResizablePanel, ResizableHandle and createResizableController
from `@celados/glaze/resizable`. A handle sits between two panels and takes
an accessible name. UI SDK owns layout, pointer and keyboard resizing, collapse
and persistence. Glaze styles the separator and renders its grip. For custom
handle content, use `@ui-sdk/solid/resizable` with
`@celados/glaze/stylex/resizable`.

Storybook covers horizontal and vertical resizing, the controlled layout,
collapse and composition from the UI SDK parts. The two split tiles on
`/sink` also exercise the styled parts in a server-rendered route.

## Gaps

None.
