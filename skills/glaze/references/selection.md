---
type: Guide
title: Choosing between nearby Glaze components
---

# Selection, panels and actions

| Need                                    | Choose                                                                  | Important distinction                                                                                                                                                                                                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One known value                         | Select (`select`)                                               | A Fluid popup list of known options.                                                                                                                                                                                                                                                               |
| Search known values                     | Combobox (`combobox`)                                           | Single field with `ComboboxInput`; several values with `multiple` and `ComboboxChips`.                                                                                                                                                                                                             |
| Create arbitrary text tags              | TagsInput (`tags-input`)                                        | Free-text creation/editing, not just selection from options.                                                                                                                                                                                                                                       |
| A compact visible value choice          | SegmentGroup (`segment-group`)                                  | Radio value semantics.                                                                                                                                                                                                                                                                             |
| Switch between content panels           | Tabs (`tabs`)                                              | One component, pick `variant`: `subtle` (default, FF Tabs) for a region's views and compact or toolbar rows, `underline` for page- or panel-level navigation (a large scope, e.g. Members / Teams / Roles above a table). A segmented control or filtering by a value (All / Owner / Admin) is SegmentGroup, not tabs. |
| A persistent pressed action             | Toggle (`toggle`) / ToggleGroup (`toggle-group`)        | Button pressed state. Use Switch (`switch`) for a setting, Checkbox (`checkbox`) for checked/mixed selection.                                                                                                                                                                      |
| Editable numeric text                   | NumberInput (`number-input`)                                    | Preserves editing state while typing, and steps with its buttons and keys.                                                                                                                                                                                                                         |
| Workflow stages                         | Steps (`steps`)                                            | Application owns async validation; it is not a quantity stepper.                                                                                                                                                                                                                                   |
| Typed date / calendar / weekly schedule | DateInput (`date-input`) and DatePicker (`date-picker`) | Date editing and date selection are different contracts. The weekly scheduler is a pattern to copy (`patterns/blocks/availability-scheduler/`), not a package export.                                                                                                                                                |

# Composition and feedback

| Need                                  | Choose                                                                                                                  | Important distinction                                                                                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Complete text input quickly           | Input (`input`)                                                                                                 | For custom label/helper/error composition use Field (`field`); group controls with Fieldset (`fieldset`).                                                                          |
| An ordinary action / async status     | Button (`button`)                                                                       | StatefulButton, MagneticButton and MetallicButton are patterns to copy (`patterns/effects/`).                                                            |
| Floating interactive content          | Popover (`popover`)                                                                                          | Tooltip (`tooltip`) supplements a label (and anchors to chart points); HoverCard (`hover-card`) supplements richer context. Essential actions cannot depend solely on hover. |
| Actions on a thing, at the pointer    | Menu (`menu`) with `MenuContextTrigger`                                                                    | A dropdown's popup opened by secondary click, long press or Shift+F10; the same rows as a trigger-opened Menu.                                                                                     |
| Waiting without a known amount        | Spinner (`spinner`)                                                                                          | A busy `button()` (`aria-busy`, which UI SDK's Button sets while its `onClick` Promise runs) draws it itself; Progress (`progress`) when the amount is known.                                                                                                |
| Blocking task or side panel           | Dialog (`dialog`) / Drawer (`drawer`)                                                           | MorphingModal (`patterns/effects/morphing-modal/`) is the expressive dialog to copy. Drawer's `swipeDirection` `down`/`up` is the mobile bottom/top sheet.                                                                |
| One disclosure / related sections     | Collapsible (`collapsible`) / BouncyAccordion (`patterns/effects/bouncy-accordion/`)          | Different grouping semantics, not merely different animations.                                                                                                                                     |
| Transient feedback / persistent cards | Toast (`toast`) / NotificationStack (`patterns/blocks/notification-stack/`, a pattern) | Toast controller versus a visible notification composition.                                                                                                                                        |
| Numeric completion / agent thinking   | Progress (`progress`) / agent loading states (`patterns/agents/loading-states.tsx`)                         | AgentProgress is activity presentation, not a replacement for numeric progress semantics.                                                                                                          |
| Markdown / a streamed assistant reply | Markdown (`markdown`) with `markdown.css` | Pass the accumulated text and `streaming`; completed blocks are never rebuilt. `patterns/agents/agent-prose` restyles HTML another renderer produced; it does not render Markdown. |

# Patterns, agent products and layer choice

Patterns are not package exports; charts are not part of Glaze at all (use the application's
chart library). Blocks, screens, effects and the agent-interface kit live in the repository
under [`patterns/`](https://github.com/celados/glaze/tree/main/patterns) (`patterns/<category>/<name>/`, the agent kit as
`patterns/agents/<name>.tsx`). Copy the source you need into the application and adapt it, the
way shadcn presets are used; from then on it is the app's code. Read their props in the repository source and the Storybook compositions;
a wallet, upload, swap, market or chat preview does not supply a backend, and the application
owns its actions.

Supporting contexts, example data and low-level helpers are listed under Supporting exports in
[the catalog](catalog.md); they are not alternative product components.

For visual customization, read the chosen entry's props type first, then
[Theming](system.md#theming). Prefer a component's public `styles`/`class` contract over copying
its implementation.
