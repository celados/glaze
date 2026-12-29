# Inheritance of the deleted Ark/Zag-era components

The Ark/Zag-era remains were deleted on `next` (branch `next-cleanup/delete-remains`, from
`origin/next` 52416b4b). This list is the only thing kept from them: the scenario
names a rebuilt component must cover. It names states and behaviors, not structure: rebuild
from UI SDK's page for the component, then cover these. The deleted files themselves are in git
history.

Generated from the `export const` names the deletion removed from `stories/**` and the
`test(...)` titles it removed from `tests/**` and `verification/fluid/semantics*.ts` (`tests/headless/**`, which tested the deleted
headless layer itself, is left out). A spec title names its file; a story names its title.

## Components

### angle-slider

Stories:

- Fluid/Angle slider / Default
- Fluid/Angle slider / Steps
- Fluid/Angle slider / Plain
- Fluid/Angle slider / ReadOnly
- Fluid/Angle slider / Disabled
- Fluid/Angle slider / RootProvider

Specs:

- names its slider and steps by keys (storybook/angle-slider.spec.ts)
- a press springs the knob to the pressed angle and a drag follows (storybook/angle-slider.spec.ts)
- hover previews the arc to the pointer; the ring shows for keyboard focus only (storybook/angle-slider.spec.ts)
- steps snap the value; disabled ignores the pointer and keys (storybook/angle-slider.spec.ts)
- cleans up its motion when the story unmounts (storybook/angle-slider.spec.ts)

### ask-user-questions

Stories:

- Fluid/Ask User Questions / Playground
- Fluid/Ask User Questions / MultipleQuestions
- Fluid/Ask User Questions / MultiSelect
- Fluid/Ask User Questions / WithOther
- Fluid/Ask User Questions / FreeText
- Fluid/Ask User Questions / FreeTextValidation
- Fluid/Ask User Questions / Skippable
- Fluid/Ask User Questions / ChipOnLeft
- Fluid/Ask User Questions / StackedLayout
- Fluid/Ask User Questions / Controlled
- Fluid/Ask User Questions / ApprovalDecision

Specs:

- single-select answers and advances; Back keeps the answer; Skip moves on (storybook/ask-user-questions.spec.ts)
- 1-9 answer without focus and the arrows walk the rows (storybook/ask-user-questions.spec.ts)
- multi-select needs a choice, toggles, and commits with the keyboard (storybook/ask-user-questions.spec.ts)
- other row: typing selects it, Enter submits, the chip shows a submit arrow (storybook/ask-user-questions.spec.ts)
- free text focuses itself, validates on submit and clears on edit (storybook/ask-user-questions.spec.ts)
- free text: a multi-line field grows and ⌘/⌃+Enter commits (storybook/ask-user-questions.spec.ts)
- chip on the left keeps the chip and puts the submit arrow on the right (storybook/ask-user-questions.spec.ts)
- controlled: the page owns the step and the answers (storybook/ask-user-questions.spec.ts)
- playground args switch the question type and the layout (storybook/ask-user-questions.spec.ts)
- a verdict is one question: approve, reject, or request changes (storybook/ask-user-questions.spec.ts)
- compact and pill follow the toolbar without errors (storybook/ask-user-questions.spec.ts)

### avatar

Stories:

- Fluid/Avatar / Sidebar
- Fluid/Avatar / Sizes
- Fluid/Avatar / Fallback
- Fluid/Avatar / Recovery
- Fluid/Avatar / Group
- Fluid/Avatar / Toned
- Fluid/Avatar / RootProvider

Specs:

- message bubble avatars progressively group assistant rows (agents.spec.ts)
- an image avatar shows the picture with its name; initials stand in otherwise (storybook/avatar.spec.ts)
- a broken image falls back to the initials (storybook/avatar.spec.ts)
- avatars recover after a failed image URL, including the message consumer (storybook/avatar.spec.ts)
- a group overlaps its avatars and counts the rest (storybook/avatar.spec.ts)
- Avatar.RootProvider: an outside setError shows the fallback (storybook/root-provider-navigation.spec.ts)
- CarouselRootProvider: an outside scrollToIndex moves the page; the indicators follow (storybook/root-provider-navigation.spec.ts)
- MarqueeRootProvider: the machine decides direction; an outside pause holds it (storybook/root-provider-navigation.spec.ts)
- NavigationMenu.RootProvider: an outside setValue opens the submenu (storybook/root-provider-navigation.spec.ts)
- ScrollAreaRootProvider: an outside scrollToEdge scrolls the viewport (storybook/root-provider-navigation.spec.ts)
- SegmentGroup.RootProvider: an outside setValue moves the pick; the track follows the machine orientation (Glaze default) (storybook/root-provider-navigation.spec.ts)
- Steps.RootProvider: an outside setStep advances; a linear flow reads as unclickable (storybook/root-provider-navigation.spec.ts)
- Toc.RootProvider: an outside setActiveIds marks the heading; the inset follows the machine items (storybook/root-provider-navigation.spec.ts)
- ToggleGroup.RootProvider: an outside setValue presses the item (storybook/root-provider-navigation.spec.ts)
- an Avatar fallback takes its hue behind ink initials (toned.spec.ts)

### breadcrumb

Stories:

- Fluid/Breadcrumb / Default
- Fluid/Breadcrumb / Icons
- Fluid/Breadcrumb / Separator
- Fluid/Breadcrumb / Compact
- Fluid/Breadcrumb / WithMenu
- Fluid/Breadcrumb / HoverMenu
- Fluid/Breadcrumb / Truncation
- Fluid/Breadcrumb / Collapse

Specs:

- Breadcrumb server-renders the trail (ssr/solid.test.tsx)
- the trail is a Breadcrumb landmark; the current page is announced and joins the hover (storybook/breadcrumb.spec.ts)
- every crumb but the last ends in its own separator, inside the crumb (storybook/breadcrumb.spec.ts)
- separator swaps the chevron, null drops it (storybook/breadcrumb.spec.ts)
- compact pins the 24px crumbs, the default is 28px (storybook/breadcrumb.spec.ts)
- a menu step turns its chevron down on hover, focus and while open (storybook/breadcrumb.spec.ts)
- a long name truncates at 12rem and shows in full in a tooltip (storybook/breadcrumb.spec.ts)
- the collapse hook hides middle steps while the trail overflows and restores them (storybook/breadcrumb.spec.ts)
- a hover-opened menu leaves focus where it was; the keyboard still works after (storybook/breadcrumb.spec.ts)
- openOnHover opens on a resting mouse, closes on leave and a click pins it (storybook/breadcrumb.spec.ts)

### calendar

Stories:

- Fluid/Calendar / Single
- Fluid/Calendar / Range
- Fluid/Calendar / TwoMonths
- Fluid/Calendar / Stacked
- Fluid/Calendar / AutoNarrow
- Fluid/Calendar / WeekNumbers
- Fluid/Calendar / Booked
- Fluid/Calendar / DayDetail
- Fluid/Calendar / Fill
- Fluid/Calendar / Compact
- Fluid/Calendar / NoOutsideDays

Specs:

- Calendar marks today in UTC on the server (ssr/solid.test.tsx)
- a pick fills the day and keeps its regular weight (storybook/calendar.spec.ts)
- starts on the first pick and ends on the second (storybook/calendar.spec.ts)
- draws the band between the ends and fills both ends (storybook/calendar.spec.ts)
- Escape before the end puts the previous range back (storybook/calendar.spec.ts)
- Escape restores from any part of the calendar (storybook/calendar.spec.ts)
- the replaced range fades out as a ghost (storybook/calendar.spec.ts)
- picking an end, the proposed end glides with the pointer (storybook/calendar.spec.ts)
- booked days are struck through, disabled and announced (storybook/calendar.spec.ts)
- a pick across a booked day starts over without a hover (storybook/calendar.spec.ts)
- a range never spans a booked day: the second pick starts over (storybook/calendar.spec.ts)
- a day detail sits under the number and describes the day (storybook/calendar.spec.ts)
- week numbers are ISO 8601 with a Monday start (storybook/calendar.spec.ts)
- one month shows its neighbours muted (storybook/calendar.spec.ts)
- showOutsideDays={false} hides them (storybook/calendar.spec.ts)
- two months never draw a date twice (storybook/calendar.spec.ts)
- arrows cross into the next month (storybook/calendar.spec.ts)
- two months move as one grid (storybook/calendar.spec.ts)
- stacked months share one weekday row and page up and down (storybook/calendar.spec.ts)
- auto stacks two months that do not fit (storybook/calendar.spec.ts)
- fill stretches the columns, capped at the cell height (storybook/calendar.spec.ts)
- compact days are 32px (storybook/calendar.spec.ts)
- a month change slides the panels and leaves one (storybook/calendar.spec.ts)

### carousel

Stories:

- Fluid/Carousel / Default
- Fluid/Carousel / Autoplay
- Fluid/Carousel / Triggers
- Fluid/Carousel / TwoPerPage
- Fluid/Carousel / Dots
- Fluid/Carousel / DotsProgress
- Fluid/Carousel / DotsAutoplay
- Fluid/Carousel / RootProvider

Specs:

- carousel semantics: region, slides, dots wired to the pages (storybook/carousel.spec.ts)
- triggers page through and disable at the ends (storybook/carousel.spec.ts)
- two slides a page: one dot per page (storybook/carousel.spec.ts)
- autoplay advances, holds while the slides are hovered, and stops on unmount (storybook/carousel.spec.ts)
- autoplay does not run under reduced motion (storybook/carousel.spec.ts)
- Fluid CarouselDots: group, names, current dot, click and keyboard (verification/fluid/semantics-b2.ts)
- Fluid CarouselDots: autoplay advances and stops on unmount (verification/fluid/semantics-b2.ts)
- Fluid CarouselDots: autoplay does not move under reduced motion (verification/fluid/semantics-b2.ts)

### clipboard

Stories:

- Fluid/Clipboard / Basic
- Fluid/Clipboard / WithLabel
- Fluid/Clipboard / ButtonVariant
- Fluid/Clipboard / LeftAligned
- Fluid/Clipboard / Disabled
- Fluid/Clipboard / CopyCallback
- Fluid/Clipboard / Fixture
- Fluid/Clipboard / MachineProps
- Fluid/Clipboard / RootProvider

Specs:

- Clipboard: both variants claim their server nodes (ssr/hydration/components/clipboard.spec.ts)
- Fluid InputCopy: a denied clipboard falls back, then reports failure (verification/fluid/semantics-content.ts)

### color-picker

Stories:

- Fluid/Color picker / Default
- Fluid/Color picker / Popover
- Fluid/Color picker / WithSwatches
- Fluid/Color picker / OklchFormat
- Fluid/Color picker / Controlled
- Fluid/Color picker / RemovableTrigger
- Fluid/Color picker / Fixture
- Fluid/Color picker / Rgb
- Fluid/Color picker / Hsl
- Fluid/Color picker / Oklch
- Fluid/Color picker / Alpha
- Fluid/Color picker / FormatOpen
- Fluid/Color picker / FixturePopover
- Fluid/Color picker / PopoverOpen
- Fluid/Color picker / PopoverRight
- Fluid/Color picker / PopoverBare
- Fluid/Color picker / PopoverRemove
- Fluid/Color picker / NamedSwatches
- Fluid/Color picker / Disabled
- Fluid/Color picker / PopoverDisabled

Specs:

- a disabled panel dims, ignores input and leaves the tab order (storybook/color-picker.spec.ts)
- a named swatch shows its name and marks the selected cell (storybook/color-picker.spec.ts)
- the remove control is a real button in a two-segment field (storybook/color-picker.spec.ts)
- a disabled popover trigger and swatch stay inert (storybook/color-picker.spec.ts)
- Fluid ColorPicker: roles, names and the starting value (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: the square by keyboard and pointer (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: the hex field drafts, commits on blur and drops what is not a color (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: alpha is a whole percent in every format (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: numeric channels nudge, clamp, wrap and commit on blur (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: a hue field wraps past 360 and Chroma steps by hundredths (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: a drag on a channel scrubs it, a press edits it (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: the format menu re-emits the same color in the new format (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: swatches set the color, named colors resolve, the eyedropper hides without support (verification/fluid/semantics-color.ts)
- Fluid ColorPicker: channel tooltips name the fields (verification/fluid/semantics-color.ts)
- Fluid ColorPickerPopover: opens a panel, shows the hex without alpha, closes on Escape (verification/fluid/semantics-color.ts)
- Fluid ColorPickerPopover: the remove glyph acts without opening the panel (verification/fluid/semantics-color.ts)
- Fluid ColorPicker releases its listeners, layers and springs on unmount (verification/fluid/semantics-color.ts)

### combobox

Stories:

- Fluid/Combobox / Playground
- Fluid/Combobox / Basic
- Fluid/Combobox / WithIcons
- Fluid/Combobox / MultipleSelection
- Fluid/Combobox / CreateFromTheQuery
- Fluid/Combobox / HidePickedRows
- Fluid/Combobox / Variants
- Fluid/Combobox / LongList
- Fluid/Combobox / ErrorAndDisabled
- Fluid/Combobox / Single
- Fluid/Combobox / Fixture
- Fluid/Combobox / Empty
- Fluid/Combobox / Clearable
- Fluid/Combobox / Borderless
- Fluid/Combobox / Error
- Fluid/Combobox / Create
- Fluid/Combobox / Multiple
- Fluid/Combobox / MultipleHide
- Fluid/Combobox / Callbacks
- Fluid/Combobox / ReadOnly
- Probes / ComboboxDefaults
- Probes / ComboboxStateDefaults
- Probes / ComboboxHighlight

Specs:

- a scrollable Combobox list has the scroll-fade mask on its viewport (storybook/combobox.spec.ts)
- a single Combobox has a visible label and clears its selection (storybook/combobox.spec.ts)
- onOpenChange / onInputValueChange report Ark details; closeOnSelect={false} keeps it open (storybook/combobox.spec.ts)
- an uncontrolled Combobox keeps the user pick when defaultValue changes (storybook/combobox.spec.ts)
- an uncontrolled Combobox keeps its field and closed state when its defaults change (storybook/combobox.spec.ts)
- Combobox highlight: a controlled row survives the open unreported (storybook/combobox.spec.ts)
- Combobox highlight: a list that starts open reports its first row (storybook/combobox.spec.ts)
- a Combobox keeps its popup height while nothing matches (storybook/popup-held-height.spec.ts)
- TableEmpty holds the height of three rows (storybook/popup-held-height.spec.ts)
- a read-only Combobox never opens or changes its value (storybook/read-only.spec.ts)
- Fluid Combobox: keyboard model, filtering, loop through the input and revert (verification/fluid/semantics.ts)
- Fluid Combobox: pointer pick, chevron toggle, outside press and clear (verification/fluid/semantics.ts)
- Fluid Combobox: create row and hidden selected items (verification/fluid/semantics.ts)
- Fluid Combobox multiple: chips, Backspace into chips, merged selection (verification/fluid/semantics.ts)
- Fluid Combobox releases its work on unmount (verification/fluid/semantics.ts)

### command-menu

Stories:

- Fluid/Command menu / Playground
- Fluid/Command menu / Basic
- Fluid/Command menu / DescriptionsShortcutsDisabledRows
- Fluid/Command menu / Suggestions
- Fluid/Command menu / Tabs
- Fluid/Command menu / Filters
- Fluid/Command menu / DialogAndTriggerShortcut
- Fluid/Command menu / FooterHints
- Fluid/Command menu / CustomRows
- Fluid/Command menu / Fixture
- Fluid/Command menu / FixtureTabs
- Fluid/Command menu / Short
- Fluid/Command menu / FixtureDialog

Specs:

- CommandMenuPlatform sets the server-drawn shortcut glyphs (ssr/solid.test.tsx)
- Fluid CommandMenu: roles, names, groups and the first highlighted row (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: arrows skip disabled rows and wrap, Home and End, Enter runs (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: filtering, the empty state and the caret keys (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: an IME composition keeps its keys (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: the pointer lights rows, picks, keeps the field focused (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: tabs under the field switch with the arrows (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: the short list has no footer and follows its rows (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: scroll keeps the highlighted row in view (verification/fluid/semantics-command.ts)
- Fluid CommandMenuDialog: Mod+K toggles, names the dialog, picks close it (verification/fluid/semantics-command.ts)
- Fluid CommandMenuDialog: the combo is released on unmount (verification/fluid/semantics-command.ts)
- Fluid CommandMenu releases layers, observers and springs on unmount (verification/fluid/semantics-command.ts)
- Fluid CommandMenu: the list ends its bottom hairline when no footer follows (verification/fluid/semantics-command.ts)

### date-input

Stories:

- Fluid/Date input / Default
- Fluid/Date input / Empty
- Fluid/Date input / Range
- Fluid/Date input / Invalid
- Fluid/Date input / Disabled
- Fluid/Date input / Details
- Fluid/Date input / RootProvider

Specs:

- segments are labelled spinbuttons edited by the keyboard (storybook/date-input.spec.ts)
- a press in the box focuses the first segment (storybook/date-input.spec.ts)
- range shows two groups; error and disabled reach the segments (storybook/date-input.spec.ts)
- Ark callbacks pass through with their details (storybook/date-input.spec.ts)

### date-picker

Stories:

- Fluid/Date picker / Default
- Fluid/Date picker / Empty
- Fluid/Date picker / Open
- Fluid/Date picker / Range
- Fluid/Date picker / RangeOpen
- Fluid/Date picker / Presets
- Fluid/Date picker / Time
- Fluid/Date picker / TimeRange
- Fluid/Date picker / Clock24
- Fluid/Date picker / AmbientLocale
- Fluid/Date picker / StaysOpen
- Fluid/Date picker / Narrow
- Fluid/Date picker / Ghost
- Fluid/Date picker / NotClearable
- Fluid/Date picker / Compact
- Fluid/Date picker / Stacked
- Fluid/Date picker / BookedPrices
- Fluid/Date picker / Invalid
- Fluid/Date picker / Disabled
- Fluid/Date picker / InAForm
- Fluid/Date picker / MultipleInAForm
- Fluid/Date picker / OpenTimeRange
- Fluid/Date picker / Korean
- Fluid/Date picker / Today
- Fluid/Date picker / Months
- Fluid/Date picker / Composition
- Fluid/Date picker / RangeInline
- Fluid/Date picker / RootProvider

Specs:

- reads the date as Wed Sep 16 after its aria-label (storybook/date-picker.spec.ts)
- a range reads Sep 30 → Oct 6; empty, the placeholder (storybook/date-picker.spec.ts)
- the date keeps one width whatever the date (storybook/date-picker.spec.ts)
- opens with focus on the selected day; a pick holds 200ms, then closes and returns focus (storybook/date-picker.spec.ts)
- closeOnSelect false never closes on a pick, as in Ark (storybook/date-picker.spec.ts)
- no locale prop: the date and the time read the ambient locale (storybook/date-picker.spec.ts)
- Escape closes and returns focus to the trigger (storybook/date-picker.spec.ts)
- clear empties the value and leaves with it (storybook/date-picker.spec.ts)
- a clear is not a pick: a close in the same task is not held (storybook/date-picker.spec.ts)
- disabled: the trigger is inert, no clear (storybook/date-picker.spec.ts)
- an error marks the field invalid and shows under it (storybook/date-picker.spec.ts)
- ghost has no border and no calendar icon (storybook/date-picker.spec.ts)
- two clicks pick a range across two months, then it closes (storybook/date-picker.spec.ts)
- the keyboard picks a range and closes after the hold (storybook/date-picker.spec.ts)
- a new pick during the hold cancels the close (storybook/date-picker.spec.ts)
- Escape mid-pick restores the range; the next one closes (storybook/date-picker.spec.ts)
- closing mid-pick puts the previous range back (storybook/date-picker.spec.ts)
- presets sit beside the calendar, set the range and show as pressed (storybook/date-picker.spec.ts)
- stacked months put the presets under the calendar (storybook/date-picker.spec.ts)
- composition: a trigger, the panel, calendar and Zag presets (storybook/date-picker.spec.ts)
- typing 1130 lights the nearest slot; Enter commits the typed time (storybook/date-picker.spec.ts)
- arrows walk the slots and keep focus in the field (storybook/date-picker.spec.ts)
- a walked slot commits on blur as a value (storybook/date-picker.spec.ts)
- a click on a slot picks it; Escape drops a draft (storybook/date-picker.spec.ts)
- moving the start keeps the duration; the end list shows durations (storybook/date-picker.spec.ts)
- the duration hides while the end is edited, keeping its width (storybook/date-picker.spec.ts)
- the field submits ISO 8601 with its times (storybook/date-picker.spec.ts)
- multiple submits every date, comma-joined (storybook/date-picker.spec.ts)
- Enter commits only a time the user gave (storybook/date-picker.spec.ts)
- an end at or before the start reverts and keeps editing (storybook/date-picker.spec.ts)
- with no start the end list is the whole day; a morning end commits (storybook/date-picker.spec.ts)
- the field is as wide as the widest time of its locale (storybook/date-picker.spec.ts)
- too narrow for one row, the time moves under the date (storybook/date-picker.spec.ts)

### dialog

Stories:

- Fluid/Dialog / Basic
- Fluid/Dialog / Sizes
- Fluid/Dialog / WithASidebar
- Fluid/Dialog / Fixture
- Fluid/Dialog / Lg
- Fluid/Dialog / Xl
- Fluid/Dialog / Top
- Fluid/Dialog / Menu
- Fluid/Dialog / Nested
- Fluid/Dialog / Contained
- Fluid/Dialog / SheetRight
- Fluid/Dialog / SheetLeft
- Fluid/Dialog / Uninterruptible
- Fluid/Dialog / ExternalMachine
- Fluid/Dialog / NonModal
- Fluid/Nested overlays / MenuInDialog
- Fluid/Nested overlays / PopoverInDialog
- Fluid/Nested overlays / SelectInDialog
- Fluid/Select / InDialog

Specs:

- opens from a thumbnail into a labelled modal dialog with focus inside (image-viewer.spec.ts)
- focus stays trapped in the dialog (image-viewer.spec.ts)
- closeOnEscape / closeOnInteractOutside off: only the dialog controls close it (storybook/dialog.spec.ts)
- DialogRootProvider: a machine held outside the tree opens and reports the dialog (storybook/dialog.spec.ts)
- modal={false}: no scrim; a modal dialog keeps one (storybook/dialog.spec.ts)
- the project folder dialog restores focus (storybook/folders.spec.ts)
- in a modal Dialog: the list opens above it, picks, and the dialog stays open (storybook/select.spec.ts)
- in a modal Dialog: Escape closes only the list (storybook/select.spec.ts)
- the shell opens its menus, switches rows and opens a dialog without diagnostics (storybook/shell-diagnostics.spec.ts)
- Dialog placement="right": a full-height sheet on the right edge (verification/fluid/semantics-overlays.ts)
- Fluid Dialog: name, focus trap, scroll lock, Escape, scrim and focus return (verification/fluid/semantics.ts)
- Fluid Dialog sits on a surface step and lifts what opens inside it (verification/fluid/semantics.ts)
- Fluid Dialog releases focus trap, scroll lock and parts when unmounted open (verification/fluid/semantics.ts)

### drawer

Stories:

- Fluid/Mobile drawer / Default
- Fluid/Mobile drawer / NoEscape
- Fluid/Mobile drawer / Swipe
- Fluid/Mobile drawer / SnapPoints
- Fluid/Mobile drawer / RootProvider
- Fluid/Mobile drawer / Presence
- Fluid/Mobile drawer / Sheet
- Fluid/Mobile drawer / SheetSnapPoints
- Fluid/Nested overlays / MenuInDrawer
- Fluid/Nested overlays / PopoverInDrawer
- Fluid/Nested overlays / SelectInDrawer

Specs:

- Drawer: a short swipe snaps back, a swipe past the threshold closes (storybook/mobile-drawer.spec.ts)
- Drawer snapPoints: a half drag settles at half, the controlled snapPoint follows (storybook/mobile-drawer.spec.ts)
- Sheet: docks to the bottom edge, full width, with a handle; swipe down closes, a short drag snaps back (storybook/mobile-drawer.spec.ts)
- Sheet: scrolling the list does not drag the sheet (storybook/mobile-drawer.spec.ts)
- Sheet snapPoints [0.5, 1]: settles at half the viewport, then back to full (storybook/mobile-drawer.spec.ts)
- Sheet with reduced motion: no settle transition, the sheet snaps back at once (storybook/mobile-drawer.spec.ts)
- DrawerRootProvider: a machine held outside the tree opens and reports the drawer (storybook/root-provider-drawer.spec.ts)
- Drawer and DrawerRootProvider report onEnterComplete and onExitComplete (storybook/root-provider-drawer.spec.ts)
- Fluid Mobile drawer: Navigation name, Escape, scrim, selection and focus return (verification/fluid/semantics.ts)

### editable

Stories:

- Fluid/Editable / Default
- Fluid/Editable / Placeholder
- Fluid/Editable / DoubleClick
- Fluid/Editable / InGroup
- Fluid/Editable / Invalid
- Fluid/Editable / ReadOnly
- Fluid/Editable / Disabled
- Fluid/Editable / TwoStatePlaceholder
- Fluid/Editable / RootProvider
- Patterns/Blocks/Data Table / Editable

Specs:

- cells, headers and rows are editable (storybook/data-table.spec.ts)
- edits in place: focus edits, Enter saves, Escape restores (storybook/editable.spec.ts)
- double-click activation ignores a single click (storybook/editable.spec.ts)
- read-only never edits; disabled dims and is inert; an error describes (storybook/editable.spec.ts)
- placeholder shows one text at rest and another while editing (storybook/editable.spec.ts)
- a rejected submit shows the server message and stays editable (storybook/signup-form.spec.ts)

### fieldset

Stories:

- Fluid/Field / NestedFieldset
- Fluid/Fieldset / Default
- Fluid/Fieldset / Invalid
- Fluid/Fieldset / Disabled
- Fluid/Fieldset / RootProvider

Specs:

- is a named group with its description (storybook/fieldset.spec.ts)
- an error marks the group invalid and describes it (storybook/fieldset.spec.ts)
- disables every composed control inside, each dimmed once (storybook/fieldset.spec.ts)

### file-upload

Stories:

- Fluid/File upload / Default
- Fluid/File upload / Empty
- Fluid/File upload / List
- Fluid/File upload / Disabled
- Fluid/File upload / RootProvider
- Fluid/File upload / DisableClick
- Fluid/File upload / RejectedFiles

Specs:

- file upload: dropzone button, tiles, remove (storybook/file-upload.spec.ts)
- the picker adds files; the hidden input carries them (storybook/file-upload.spec.ts)
- keyboard: Enter on the dropzone opens the picker; the badge is reachable (storybook/file-upload.spec.ts)
- dragging files over the dropzone marks it and swaps the title (storybook/file-upload.spec.ts)
- list layout: name, size and a remove button per row; trigger opens the picker (storybook/file-upload.spec.ts)
- disabled: dimmed, out of the tab order, no picker (storybook/file-upload.spec.ts)
- unmount releases object URLs and motion (storybook/file-upload.spec.ts)
- ListboxItem highlightOnHover={false} ignores the pointer (storybook/forms-parts.spec.ts)
- RadioItem invalid marks only that row (storybook/forms-parts.spec.ts)
- FileUploadDropzone disableClick does not open the picker (storybook/forms-parts.spec.ts)
- FileUploadItemGroup type="rejected" lists the files accept turned away (storybook/forms-parts.spec.ts)
- a hover-revealed control is shown at rest (storybook/touch-states.spec.ts)
- packed tabs grow to 44px themselves and do not overlap (storybook/touch-states.spec.ts)
- a remove button revealed on hover is shown at rest (storybook/touch-states.spec.ts)
- a tap leaves no hover fill, and a small button grows a 44px hit area (storybook/touch-states.spec.ts)
- a mouse keeps the hover reveal and adds no hit area (storybook/touch-states.spec.ts)

### hover-card

Stories:

- Fluid/Hover card / Default
- Fluid/Hover card / Open
- Fluid/Hover card / Top
- Fluid/Hover card / Profile
- Fluid/Hover card / OpenChangeDetails
- Fluid/Hover card / RootProvider

Specs:

- pointer rest opens the card; leaving closes it and hides it after the exit (storybook/hover-card.spec.ts)
- keyboard focus opens the card and Escape closes it (storybook/hover-card.spec.ts)
- the card opens on the side it is placed on (storybook/hover-card.spec.ts)
- re-hovering during the exit reverses it to the open pose (storybook/hover-card.spec.ts)
- HoverCardRootProvider: a machine held outside the tree opens the card (storybook/root-provider-overlays.spec.ts)
- TooltipRootProvider: a machine held outside the tree shows the label (storybook/root-provider-overlays.spec.ts)
- MenuRootProvider: a machine held outside the tree opens the menu; rows report their Ark value (storybook/root-provider-overlays.spec.ts)

### input-message

Stories:

- Fluid/Input Message / Playground
- Fluid/Input Message / Basic
- Fluid/Input Message / Suggestions
- Fluid/Input Message / Attachments
- Fluid/Input Message / QueuedMessages
- Fluid/Input Message / LeftSlotOnly
- Fluid/Input Message / RightSlotOnly
- Fluid/Input Message / SendHandler
- Fluid/Input Message / Disabled
- Fluid/Input Message / QueueRows

Specs:

- typing enables send, Enter sends and clears, Shift+Enter breaks the line (storybook/input-message.spec.ts)
- the textarea grows with its lines up to maxRows and then scrolls (storybook/input-message.spec.ts)
- the ghost placeholder shows a Tab keycap and Tab fills it without sending (storybook/input-message.spec.ts)
- suggested prompts: arrows move a highlight, focus stays, Enter fills (storybook/input-message.spec.ts)
- history: ArrowUp recalls the sent message, ArrowDown restores the draft (storybook/input-message.spec.ts)
- attachments: the picker adds files, unaccepted and duplicate ones are dropped, a tile removes (storybook/input-message.spec.ts)
- streaming: Queue enqueues, rows edit, delete, move and reorder, and the head dispatches when the response ends (storybook/input-message.spec.ts)
- the send button is Stop with an empty draft while streaming (storybook/input-message.spec.ts)
- disabled: the textarea, send and drag-and-drop are off (storybook/input-message.spec.ts)
- the playground args switch slots, rows and the queue wiring (storybook/input-message.spec.ts)

### listbox

Stories:

- Fluid/Listbox / Default
- Fluid/Listbox / Groups
- Fluid/Listbox / Multiple
- Fluid/Listbox / DisabledItem
- Fluid/Listbox / Disabled
- Fluid/Listbox / Labelled
- Fluid/Listbox / Highlight
- Fluid/Listbox / HoverHighlight
- Probes / MotionListboxInputs

Specs:

- a disabled segment lights nothing; an enabled one lights (storybook/fluid-hover-targets.spec.ts)
- a disabled listbox row lights nothing; its neighbour does not light either (storybook/fluid-hover-targets.spec.ts)
- listbox semantics: name, options, selection and the checked background (storybook/listbox.spec.ts)
- pointer: the first row lights and a press on it picks it (storybook/listbox.spec.ts)
- keyboard: one tab stop, arrows move the highlight and the ring, Enter selects (storybook/listbox.spec.ts)
- multiple selection toggles rows and merges contiguous backgrounds (storybook/listbox.spec.ts)
- groups are named by their headings (storybook/listbox.spec.ts)
- disabled rows and a disabled list (storybook/listbox.spec.ts)
- a visible label names the list (storybook/listbox.spec.ts)
- unmount releases the overlays (storybook/listbox.spec.ts)
- onHighlightChange reports the highlighted value; loopFocus wraps (storybook/listbox.spec.ts)

### marquee

Stories:

- Fluid/Marquee / Default
- Fluid/Marquee / Reverse
- Fluid/Marquee / Vertical
- Fluid/Marquee / Paused
- Fluid/Marquee / RootProvider

Specs:

- marquee: a named region, copies hidden and inert, scrolling content (storybook/marquee.spec.ts)
- marquee pauses on hover and focus, resumes on leave (storybook/marquee.spec.ts)
- reverse, vertical and paused stories (storybook/marquee.spec.ts)
- reduced motion holds the content still (storybook/marquee.spec.ts)
- unmount leaves nothing behind (storybook/marquee.spec.ts)

### menu

Stories:

- Fluid/Context menu / Default
- Fluid/Context menu / Shortcuts
- Fluid/Context menu / CheckboxAndRadio
- Fluid/Context menu / Folder
- Fluid/Context menu / DeleteFromRow
- Fluid/Dropdown / Playground
- Fluid/Dropdown / Basic
- Fluid/Dropdown / Groups
- Fluid/Dropdown / TriggeredMenu
- Fluid/Dropdown / MultipleSelection
- Fluid/Dropdown / SearchableMenu
- Fluid/Dropdown / SearchableMultipleSelection
- Fluid/Dropdown / CreateFromTheQuery
- Fluid/Dropdown / Fixture
- Fluid/Dropdown / Multi
- Fluid/Dropdown / Search
- Fluid/Dropdown / SearchMulti
- Fluid/Dropdown / Shortcuts
- Fluid/Dropdown / CheckboxAndRadio
- Fluid/Dropdown / Descriptions
- Fluid/Dropdown / Hints
- Fluid/Dropdown / HintsNarrow
- Fluid/Dropdown / Links
- Fluid/Dropdown / Submenus
- Fluid/Dropdown / StaysOpen
- Fluid/Dropdown / RootProvider

Specs:

- the drag handle opens a Move menu that reorders from the keyboard (storybook/drag-and-drop.spec.ts)
- delete from the row context menu (after toggling its checkable rows) (storybook/menu-row-teardown.spec.ts)
- delete from a submenu of the row context menu (storybook/menu-row-teardown.spec.ts)
- delete from the row dropdown with a search field and a submenu (storybook/menu-row-teardown.spec.ts)
- delete from a popover the row hosts (storybook/menu-row-teardown.spec.ts)
- shortcut rows announce their keys and draw caps (storybook/menu.spec.ts)
- a destructive row takes the destructive ink and highlight (storybook/menu.spec.ts)
- checkbox rows toggle in place and radio rows pick one (storybook/menu.spec.ts)
- a description sits under the label and describes the row (storybook/menu.spec.ts)
- the context menu carries the same rows (storybook/menu.spec.ts)
- a context menu on an object opens from the keyboard and reports the pick (storybook/menu.spec.ts)
- link rows are anchors with menu semantics and activate from the keyboard (storybook/menu.spec.ts)
- a render-prop link row runs the app router and closes the menu (storybook/menu.spec.ts)
- submenus open and close with the keyboard and keep focus (storybook/menu.spec.ts)
- submenus open on hover intent, nest, and select with the pointer (storybook/menu.spec.ts)
- a hint truncates at mid width while labels stay on one line (storybook/menu.spec.ts)
- a hint with no room disappears and the label stays whole (storybook/menu.spec.ts)
- Escape right after arrowing through the menu returns focus to the trigger (storybook/menu.spec.ts)
- MenuContent onKeyDown runs before Zag: a digit picks a row, not typeahead (storybook/native-props.spec.ts)
- a controlled Banner mounted open and toggled reads its props tracked (storybook/strict-reads.spec.ts)
- a reactive checkedIndices list is read in the effect compute phase (storybook/strict-reads.spec.ts)
- a render-composed sidebar row follows isActive and reads its props tracked (storybook/strict-reads.spec.ts)
- Context menu: opens at the pointer, picks a row, skips a disabled one (verification/fluid/semantics-overlays.ts)
- Context menu: Shift+F10 and the ContextMenu key open it and focus returns (verification/fluid/semantics-overlays.ts)
- Context menu: a touch long press opens it (verification/fluid/semantics-overlays.ts)
- Context menu releases its popup and animations on unmount (verification/fluid/semantics-overlays.ts)

### navigation-menu

Stories:

- Fluid/Navigation menu / Default
- Fluid/Navigation menu / Open
- Fluid/Navigation menu / OpenNarrow
- Fluid/Navigation menu / NoViewport
- Fluid/Navigation menu / DisabledItem
- Fluid/Navigation menu / Centered
- Fluid/Navigation menu / Readout
- Fluid/Navigation menu / RootProvider

Specs:

- a trigger opens its submenu from the keyboard; Escape closes it and leaf links stay reachable (storybook/navigation-menu.spec.ts)
- the pointer moves between submenus through one resizing viewport (storybook/navigation-menu.spec.ts)
- the viewport resizes between submenus on the moderate tier, and not under reduced motion (storybook/navigation-menu.spec.ts)
- a disabled trigger takes no pointer input (storybook/navigation-menu.spec.ts)
- without a viewport the submenu opens in place on the popup surface (storybook/navigation-menu.spec.ts)
- unmount removes the bar layers and the viewport (storybook/navigation-menu.spec.ts)
- a submenu in columns lights the link under the pointer, not the last of its row (storybook/navigation-menu.spec.ts)
- a hover opens the viewport in place; moving to the next trigger glides it across (storybook/navigation-menu.spec.ts)
- a mouse click right after a hover keeps the submenu open; a later click closes it (storybook/navigation-menu.spec.ts)
- the keyboard still toggles a trigger a hover opened (storybook/navigation-menu.spec.ts)
- a tap toggles a trigger (storybook/navigation-menu.spec.ts)

### number-input

Stories:

- Fluid/Number input / Default
- Fluid/Number input / Stepper
- Fluid/Number input / Currency
- Fluid/Number input / Channels
- Fluid/Number input / Invalid
- Fluid/Number input / Disabled
- Fluid/Number input / Locale
- Fluid/Number input / RootProvider

Specs:

- is a labelled spinbutton stepped by the keyboard (storybook/number-input.spec.ts)
- a press without travel edits as text with everything selected (storybook/number-input.spec.ts)
- dragging sideways scrubs the value (storybook/number-input.spec.ts)
- stepper buttons step and stop at the bounds (storybook/number-input.spec.ts)
- disabled turns off typing and scrubbing (storybook/number-input.spec.ts)
- locale formats the value and onValueInvalid reports an overflow (storybook/number-input.spec.ts)

### password-input

Stories:

- Fluid/Password input / Default
- Fluid/Password input / Visible
- Fluid/Password input / InGroup
- Fluid/Password input / Invalid
- Fluid/Password input / Disabled
- Fluid/Password input / InForm
- Fluid/Password input / ForgotPassword
- Fluid/Password input / ForgotPasswordHiddenLabel
- Fluid/Password input / RootProvider

Specs:

- names the input, toggles visibility without losing value or focus (storybook/password-input.spec.ts)
- submits under its name, keeps the value across visibility and resets (storybook/password-input.spec.ts)
- error marks the input invalid and shows the message (storybook/password-input.spec.ts)
- disabled keeps the value and the toggle inert (storybook/password-input.spec.ts)
- a story switch unmounts cleanly (storybook/password-input.spec.ts)
- a label action sits beside the label, outside the name, before the input (storybook/password-input.spec.ts)
- a label action stays when the label is hidden (storybook/password-input.spec.ts)

### pin-input

Stories:

- Fluid/Pin input / Default
- Fluid/Pin input / Filled
- Fluid/Pin input / Invalid
- Fluid/Pin input / Mask
- Fluid/Pin input / Disabled
- Fluid/Pin input / InvalidCharacter
- Fluid/Pin input / RootProvider

Specs:

- onValueInvalid reports a character the numeric cell refuses (storybook/pin-input.spec.ts)
- PinInput: typing moves across cells, Backspace and completion (verification/fluid/semantics-forms.ts)
- PinInput: invalid, masked and disabled states (verification/fluid/semantics-forms.ts)

### radio-group

Stories:

- Fluid/Radio group / Basic
- Fluid/Radio group / Fixture
- Fluid/Radio group / MachineProps
- Fluid/Radio group / RootProvider
- Fluid/Radio group / InvalidItem

Specs:

- RadioGroup: defaultValue, orientation, required and the details callback (storybook/form-controls.spec.ts)
- Clipboard: defaultValue, timeout and onStatusChange(details) (storybook/form-controls.spec.ts)
- RadioGroupRootProvider: an outside call selects the held group (storybook/root-provider-forms.spec.ts)
- ClipboardRootProvider: an outside copy reports on the held field (storybook/root-provider-forms.spec.ts)
- FieldsetRootProvider: the held fieldset marks the legend and shows its message (storybook/root-provider-forms.spec.ts)
- FileUploadRootProvider: an outside setFiles lists the file in the group (storybook/root-provider-forms.spec.ts)
- PasswordInputRootProvider: an outside setVisible reveals the held field (storybook/root-provider-forms.spec.ts)
- Fluid RadioGroup: roles, single selection, arrow keys and roving tab stop (verification/fluid/semantics-lists.ts)
- Fluid RadioGroup releases layers on unmount (verification/fluid/semantics-lists.ts)

### rating-group

Stories:

- Fluid/Rating group / Default
- Fluid/Rating group / Half
- Fluid/Rating group / ReadOnly
- Fluid/Rating group / Disabled
- Fluid/Rating group / Ten
- Fluid/Rating group / InForm
- Fluid/Rating group / RootProvider
- Fluid/Rating group / RootProviderFieldset

Specs:

- is a labelled radio group driven by keys, pointer and preview (storybook/rating-group.spec.ts)
- half steps follow the pointer within a star (storybook/rating-group.spec.ts)
- read-only keeps its value; disabled dims and leaves the tab order (storybook/rating-group.spec.ts)
- submits its value under its name (storybook/rating-group.spec.ts)
- AngleSliderRootProvider: setValue from outside turns the dial (storybook/root-provider-values.spec.ts)
- RatingGroupRootProvider: setValue from outside lights the stars (storybook/root-provider-values.spec.ts)
- NumberInputRootProvider: increment from outside changes the field (storybook/root-provider-values.spec.ts)
- PinInputRootProvider: setValue from outside fills the cells (storybook/root-provider-values.spec.ts)
- TagsInputRootProvider: addValue from outside adds a chip (storybook/root-provider-values.spec.ts)
- EditableRootProvider: edit from outside opens the input (storybook/root-provider-values.spec.ts)
- DatePickerRootProvider: setOpen and setValue from outside drive the parts (storybook/root-provider-values.spec.ts)
- DateInputRootProvider: setValue from outside fills the segments (storybook/root-provider-values.spec.ts)
- Fieldset disabled reaches machines held through Glaze hooks (storybook/root-provider-values.spec.ts)

### segment-group

Stories:

- Fluid/SegmentGroup / Default
- Fluid/SegmentGroup / Disabled
- Fluid/SegmentGroup / RootProvider

Specs:

- the segment group track owns its padding and has no outer spacing (layout-contract.spec.ts)
- the selected pill paints under the checked segment (${story}) (storybook/segment-group.spec.ts)
- SegmentGroup: radios, click, arrow keys, disabled, pills cleaned up (verification/fluid/semantics-controls.ts)

### sidebar

Stories:

- Fluid/Nested overlays / MenuInSidebarSheet
- Fluid/Nested overlays / PopoverInSidebarSheet
- Fluid/Nested overlays / SelectInSidebarSheet
- Fluid/Sidebar / Playground
- Fluid/Sidebar / LayoutsSidebar
- Fluid/Sidebar / LayoutsFloating
- Fluid/Sidebar / LayoutsInset
- Fluid/Sidebar / NestingSection
- Fluid/Sidebar / ActionsAndBadges
- Fluid/Sidebar / HeaderAndFooterVertical
- Fluid/Sidebar / HeaderAndFooterHorizontal
- Fluid/Sidebar / CalloutsStackedInlines
- Fluid/Sidebar / CalloutsStackedBanners
- Fluid/Sidebar / ResizeCollapsePeekOnHover
- Fluid/Sidebar / ResizeCollapsePeekOnClick
- Fluid/Sidebar / InsideADialog
- Fluid/Sidebar / NoIconRailVersion
- Fluid/Sidebar / FunctionalAndPerfectlyAligned
- Fluid/Sidebar / Fixture
- Fluid/Sidebar / Floating
- Fluid/Sidebar / Inset
- Fluid/Sidebar / Right
- Fluid/Sidebar / InsetBreakpoint
- Fluid/Sidebar / Static
- Fluid/Sidebar / Collapsed
- Fluid/Sidebar / Peek
- Fluid/Sidebar / PeekClick
- Fluid/Sidebar / IconRail
- Fluid/Sidebar / IconRailCompact
- Fluid/Sidebar / IconRailTooltip
- Fluid/Sidebar / IconRailDark
- Fluid/Sidebar / IconRailExpanded
- Fluid/Sidebar / TwoLineRows
- Fluid/Sidebar / TwoLineRowsDark
- Fluid/Sidebar / IconRailTwoLine
- Fluid/Sidebar / Parts
- Fluid/Sidebar / Short
- Fluid/Sidebar / ShortPlatform
- Fluid/Sidebar / NavMenu
- Probes / SidebarRows
- Probes / SidebarRowHeights

Specs:

- Sidebar collapsible="icon" server-renders the collapsed rail (ssr/solid.test.tsx)
- inset fills a phone below ${mobileBreakpoint}px (${side}) (storybook/sidebar-inset.spec.ts)
- inset stays a card on desktop at ${mobileBreakpoint}px (${side}) (storybook/sidebar-inset.spec.ts)
- Fluid Sidebar: roles, active row, tab stops and keyboard navigation (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: one fluid scope lights rows across sub-menus and freezes under a popup (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: sub-menu and group toggles keep ARIA and hide closed rows from the keyboard (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: trigger, shortcut and rail collapse and resize the desktop shell (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: the shortcut stays out of text fields and a modifier keeps the browser key (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: collapsed peek floats the rail out and puts it back (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: below the breakpoint the rail becomes a drawer with focus management (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: variants, static column and the inset card follow the sidebar (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: the icon rail keeps icons, names rows by tooltip and expands back (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: a description is the lg row's second line and accessible description, never on the rail (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: the compact icon rail is one compact row square wide (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: trailing actions, badges and the gutter they reserve (verification/fluid/semantics-b2.ts)
- Fluid Sidebar: unmounting releases the shortcut, layers and animations (verification/fluid/semantics-b2.ts)

### steps

Stories:

- Fluid/Steps / First
- Fluid/Steps / Second
- Fluid/Steps / Complete
- Fluid/Steps / Vertical
- Fluid/Steps / DisabledStep
- Fluid/Steps / RootProvider
- Patterns/Agents/Agent Activity / Steps

Specs:

- compact size steps the bubble type and padding down (storybook/chat-message.spec.ts)
- an agent turn: steps, a clarifying question, a queued follow-up, the reply (storybook/chat-patterns.spec.ts)
- landing: the hero rides spring.slow and steps a tenth apart (storybook/reveal.spec.ts)
- steps not yet reached are muted, not dimmed (storybook/steps.spec.ts)
- a disabled step dims and takes no pointer input (storybook/steps.spec.ts)
- a linear flow gives no step a hover: none of them is clickable (storybook/steps.spec.ts)
- a non-linear flow keeps the hover on every step (storybook/steps.spec.ts)
- the header discloses the steps: aria wiring, spring to 0, hidden once closed (storybook/thinking-steps.spec.ts)
- details nest a second disclosure; steps draw a connector except the last (storybook/thinking-steps.spec.ts)
- streaming: pending steps are absent, the active one shimmers and ends in an ellipsis, sources enter (storybook/thinking-steps.spec.ts)
- compact size steps the panel text and glyphs down (storybook/thinking-steps.spec.ts)
- reduced motion: steps and panels land without a spring (storybook/thinking-steps.spec.ts)
- Steps: current step, linear navigation, completion, progressbar (verification/fluid/semantics-controls.ts)

### tags-input

Stories:

- Fluid/Tags input / Default
- Fluid/Tags input / Wrapping
- Fluid/Tags input / Empty
- Fluid/Tags input / Max
- Fluid/Tags input / Invalid
- Fluid/Tags input / ReadOnly
- Fluid/Tags input / Disabled
- Fluid/Tags input / Sanitized
- Fluid/Tags input / RootProvider

Specs:

- adds, highlights and removes tags by keyboard (storybook/tags-input.spec.ts)
- a chip’s remove button deletes it (storybook/tags-input.spec.ts)
- double-click edits a chip in place; duplicates are refused (storybook/tags-input.spec.ts)
- Enter while composing (IME) leaves the text alone (storybook/tags-input.spec.ts)
- max refuses further tags (storybook/tags-input.spec.ts)
- read-only and disabled chips have no remove buttons (storybook/tags-input.spec.ts)
- sanitizeValue normalizes a tag before it is added (storybook/tags-input.spec.ts)

### toast

Stories:

- Fluid/Toast / Playground
- Fluid/Toast / Types
- Fluid/Toast / Description
- Fluid/Toast / Position
- Fluid/Toast / Offset
- Fluid/Toast / RichColors
- Fluid/Toast / CloseButton
- Fluid/Toast / Action
- Fluid/Toast / PromiseToasts
- Fluid/Toast / Expand
- Fluid/Toast / Stack

Specs:

- the stack collapses to three and fans out on hover @flaky (storybook/toast.spec.ts)
- hovering pauses the timer, leaving resumes it (storybook/toast.spec.ts)
- a swipe toward the edge dismisses; a short or wrong-way one springs back (storybook/toast.spec.ts)
- action and cancel run their callbacks and dismiss (storybook/toast.spec.ts)
- a promise toast turns into success or error in place (storybook/toast.spec.ts)
- the stack is a polite live region the hotkey focuses (storybook/toast.spec.ts)
- each position opens its own stack at its corner (storybook/toast.spec.ts)
- reduced motion keeps the layout and the fades, not the travel (storybook/toast.spec.ts)
- offset takes per-edge distances; edges left out keep 24px (storybook/toast.spec.ts)

### toc

Stories:

- Fluid/Toc / Default
- Fluid/Toc / KeyboardOpen
- Fluid/Toc / SideRight
- Fluid/Toc / Compact
- Fluid/Toc / LongList
- Fluid/Toc / Controlled
- Fluid/Toc / Scaled
- Fluid/Toc / Primitives
- Probes / TocDiagnostics

Specs:

- a Toc scrolls without diagnostics and marks only the current section when a router marks every link (storybook/toc-diagnostics.spec.ts)
- a resting mouse opens the rail after 100ms around the pointed row; leaving closes it after 150ms (storybook/toc.spec.ts)
- a pick scrolls the pane to the landing line, marks the section and closes the list (storybook/toc.spec.ts)
- keyboard: Tab opens the list, arrows move along it, Enter hands focus to the heading, Escape closes (storybook/toc.spec.ts)
- the spy and the mark follow the pane, and the last section is current at its end (storybook/toc.spec.ts)
- a long list: the rail is cut to the view, the open list scrolls in a ScrollArea, no native scrollbar (storybook/toc.spec.ts)
- a tap opens the closed rail and a press outside closes it (storybook/toc.spec.ts)
- reduced motion: the list fades in place (storybook/toc.spec.ts)
- a controlled activeId is the mark: the app moves it, the scroll does not (storybook/toc.spec.ts)
- a label cut short in the open list shows whole in a tooltip on the text side (storybook/toc.spec.ts)
- on a scaled stage the pointed row is the one lit and a pick lands the heading (storybook/toc.spec.ts)
- unmount leaves nothing behind (storybook/toc.spec.ts)

### toggle

Stories:

- Fluid/Toggle / Default
- Fluid/Toggle / IconOnly
- Fluid/Toggle / Toned

Specs:

- attachments retry, toggle audio, preview images and remove (storybook/attachment-upload.spec.ts)
- days toggle, times edit, ranges add and copy to every day (storybook/availability-scheduler.spec.ts)
- disclosure: the header is a button wired to its panel; Enter and Space toggle it and focus stays (storybook/thinking-steps.spec.ts)
- a pressed Toggle holds its color: soft tint, accent text (toned.spec.ts)
- Fluid DropdownSearch: multiple choice keeps the menu open and toggles the row you arrowed to (verification/fluid/semantics-command.ts)
- Toggle: aria-pressed, click and keys, glyph-only names (verification/fluid/semantics-controls.ts)

### toggle-group

Stories:

- Fluid/ToggleGroup / Single
- Fluid/ToggleGroup / Multiple
- Fluid/ToggleGroup / RootProvider

Specs:

- ToggleGroup: single and multiple values, roving focus (verification/fluid/semantics-controls.ts)

### tooltip

Stories:

- Fluid/Tooltip / Basic
- Fluid/Tooltip / Placement
- Fluid/Tooltip / RichContent
- Fluid/Tooltip / FollowCursor
- Fluid/Tooltip / Delay
- Fluid/Tooltip / Fixture
- Fluid/Tooltip / Open
- Fluid/Tooltip / Follow
- Fluid/Tooltip / Anchored
- Fluid/Tooltip / Delays
- Fluid/Tooltip / RootProvider

Specs:

- HoverCard onOpenChange receives Ark details (storybook/overlay-passthrough.spec.ts)
- Tooltip openDelay: the provider sets the default, a tooltip overrides it (storybook/overlay-passthrough.spec.ts)
- Menu closeOnSelect off keeps it open; onSelect and submenu onOpenChange(details) fire (storybook/overlay-passthrough.spec.ts)
- Drawer takes Ark Dialog props: closeOnEscape off, scrim closes, focus returns (storybook/overlay-passthrough.spec.ts)
- Tooltip anchoring: an external anchor point, description and Escape (verification/fluid/semantics-overlays.ts)
- Tooltip anchoring: followCursor places it at the pointer (verification/fluid/semantics-overlays.ts)
- Tooltip rich content sits on the popup surface, not the inverted label (verification/fluid/semantics-overlays.ts)
- Fluid Tooltip: hover delay, description, hoverable label and dismissal (verification/fluid/semantics-tooltip.ts)
- Fluid Tooltip opens for keyboard focus and closes on blur (verification/fluid/semantics-tooltip.ts)
- Fluid Tooltip group: the hover delay is skipped between adjacent triggers (verification/fluid/semantics-tooltip.ts)
- Fluid Tooltip forceOpen shows every label and forceOpen=false hides it (verification/fluid/semantics-tooltip.ts)
- Fluid Tooltip followCursor tracks the pointer along its axis (verification/fluid/semantics-tooltip.ts)
- Fluid Tooltip releases its label and animations on unmount (verification/fluid/semantics-tooltip.ts)

### tour

Stories:

- Fluid/Tour / Default
- Fluid/Tour / DialogStep
- Fluid/Tour / TargetStep
- Fluid/Tour / LastStep
- Fluid/Tour / Controls

Specs:

- the tour advances, goes back and returns focus to its launcher (storybook/tour.spec.ts)
- the close ✕ dismisses; the card plays its exit before unmounting (storybook/tour.spec.ts)
- a missing target reports not-found; unmounting the owner removes the tour (storybook/tour.spec.ts)
- the spotlight follows its target across viewport changes; Escape restores it (storybook/tour.spec.ts)
- actions wear Button variants by kind; dots mark the step (storybook/tour.spec.ts)

### tree-view

Stories:

- Fluid/Tree view / Default
- Fluid/Tree view / Collapsed
- Fluid/Tree view / Disabled
- Fluid/Tree view / Icons
- Fluid/Tree view / Multiple

Specs:

- tree semantics: levels, expansion and selection (storybook/tree-view.spec.ts)
- a click on a folder toggles it without selecting it; a file selects (storybook/tree-view.spec.ts)
- keyboard: one tab stop, arrows move, collapse, expand and enter folders (storybook/tree-view.spec.ts)
- disabled rows stay focusable but never activate (storybook/tree-view.spec.ts)
- unmount releases the hover layers and observers (storybook/tree-view.spec.ts)
- selectionMode="multiple" passes through to Ark: files select together, folders never (storybook/tree-view.spec.ts)

## Other deleted stories and specs

Patterns, previews, probes and cross-component suites that went with the remains.

### action-swap.spec.ts

- ${animation} action swaps preserve live slots and sample intermediate motion (action-swap.spec.ts)
- controlled action handles cancellation, disabled state, refs and stateful children (action-swap.spec.ts)

### agents-activity.spec.ts

- activity ${kind} preserves its stream and completed disclosure (agents-activity.spec.ts)

### agents-media.spec.ts

- tool approval denies and completes without leaving active controls (agents-media.spec.ts)
- image field reveals generated artwork and reduced motion starts complete (agents-media.spec.ts)
- citations stream numbered sources with matching inline anchors (agents-media.spec.ts)

### agents.spec.ts

- message rows stream into the live-edge transcript (agents.spec.ts)
- message composition exposes sender structure and typing semantics (agents.spec.ts)
- message bubble collapsible preserves disclosure semantics (agents.spec.ts)
- scroller follows growth and releases deliberate readers (agents.spec.ts)
- todo list streams task states and collapses when complete (agents.spec.ts)
- streaming response completes into feedback and source controls (agents.spec.ts)
- agent loading states preserve status and animation policies (agents.spec.ts)
- code block streams highlights and copies stable rows (agents.spec.ts)
- file and tool results collapse, reopen and retry without diagnostics (agents.spec.ts)

### border-beam-fidelity.spec.ts

- default beam paints a moving colored glow rather than a hairline border @flaky (border-beam-fidelity.spec.ts)
- beam retains inner glow and a still reduced-motion fallback in ${theme} (border-beam-fidelity.spec.ts)
- all beam variants pause and dispose their paint resources (border-beam-fidelity.spec.ts)

### button.spec.ts

- Sigil icons take the hover stroke cue through buttonIcon() (button.spec.ts)
- extra styles compose after the recipe (button.spec.ts)
- a scoped createTheme recolors one button only (button.spec.ts)
- anchors wear the look; link is text-only (button.spec.ts)
- aria-busy fades the content for the spinner slot (button.spec.ts)
- destructive is a red wash under red text, a step stronger on hover (button.spec.ts)
- the sharp shape squares the button to 1px (button.spec.ts)
- metallic drifts and its hover reflection crosses the face (button.spec.ts)
- metallic paused and reduced-motion policies stay still (button.spec.ts)
- magnetic buttons follow pointer strength and return to center (button.spec.ts)
- reduced motion disables magnetic pull (button.spec.ts)
- state transitions morph text, swap icons and preserve semantics (button.spec.ts)
- error state uses its own text and icon (button.spec.ts)
- reduced motion changes content without cascade or spinner rotation (button.spec.ts)
- unset, the primary is FF ink and follows a scoped mode (button.spec.ts)
- an app brand theme recolors primary, not the other variants (button.spec.ts)
- reads on a dark surface in ${theme} mode (button.spec.ts)

### expansion-design.spec.ts

- segment selection glides through intermediate positions @flaky (expansion-design.spec.ts)

### feedback-regressions.spec.ts

- a selected segment retains contrast on hover in ${theme} (feedback-regressions.spec.ts)
- upload spinner rotates around the SVG center (feedback-regressions.spec.ts)
- Select opens one gutter from its trigger (feedback-regressions.spec.ts)

### foundations-form.spec.ts

- settings form submits native values, resets and propagates states in ${theme} (foundations-form.spec.ts)

### foundations-status.spec.ts

- upload queue uses the progress primitive through retry, update and removal (foundations-status.spec.ts)

### image-viewer.spec.ts

- the shared element settles on the stage and hands the thumbnail back (image-viewer.spec.ts)
- arrow keys and the buttons change the picture, clamped at the ends (image-viewer.spec.ts)
- Escape closes and focus returns to the thumbnail of the shown picture (image-viewer.spec.ts)
- the close button and a tap on the empty area dismiss (image-viewer.spec.ts)
- a single picture shows no counter or arrows (image-viewer.spec.ts)
- zoom buttons, keys and wheel zoom; arrows pan while zoomed; Escape still closes (image-viewer.spec.ts)
- a horizontal swipe moves to the next picture; a short drag springs back (image-viewer.spec.ts)
- reduced motion skips the thumbnail flight but behaves the same (image-viewer.spec.ts)
- works in dark mode with the same structure (image-viewer.spec.ts)

### interactions.spec.ts

- all studies render without Solid diagnostics and retain their own structure (interactions.spec.ts)
- tilt follows pointer, returns to rest and responds to reduced motion changes (interactions.spec.ts)
- modal ${placement}: morph, focus containment, exit and restoration (interactions.spec.ts)
- closing mid-entrance and reopening leaves one live modal with no stale exits (interactions.spec.ts)
- reduced motion modal fades without translation and is inert while exiting (interactions.spec.ts)
- touch viewport disables decorative tilt and keeps modal in bounds (interactions.spec.ts)
- a view change during entrance measures layout height without inheriting the scale (interactions.spec.ts)

### layout-contract.spec.ts

- tab panels have no outer spacing and the root owns list spacing (layout-contract.spec.ts)

### message-scroller-style.spec.ts

- message composer has a coherent focus ring and truthful overflow in ${theme} (message-scroller-style.spec.ts)

### motion-attach.spec.ts

- motion accepts conditional ${kind} props across updates and remount (motion-attach.spec.ts)
- motion attaches after async content commits and disposes on unmount (motion-attach.spec.ts)
- disposing a pending owner prevents late attachment (motion-attach.spec.ts)
- ref identity, replacement, clearing and queued disposal preserve controller lifetime (motion-attach.spec.ts)

### ssr/components/select.test.tsx

- a studio ChoiceRow server-renders the chosen label of its select (ssr/components/select.test.tsx)

### storybook/attachment-upload.spec.ts

- files are validated against the size limit and a refused list revokes its object URLs (storybook/attachment-upload.spec.ts)

### storybook/chat-message.spec.ts

- user messages sit right with an accent bubble, assistant left and plain (storybook/chat-message.spec.ts)
- time is a user-only affordance; actions reveal on hover and focus (storybook/chat-message.spec.ts)
- attachments render a thumbnail above the bubble (storybook/chat-message.spec.ts)
- messages already in the transcript skip the entrance (storybook/chat-message.spec.ts)

### storybook/data-table.spec.ts

- rows are virtualized, sort, select and reorder, and columns resize (storybook/data-table.spec.ts)

### storybook/drag-and-drop.spec.ts

- a list row reorders by dragging its handle onto another row (storybook/drag-and-drop.spec.ts)

### storybook/feedback-widget.spec.ts

- a failed send offers a retry; the next send succeeds and returns focus (storybook/feedback-widget.spec.ts)

### storybook/field.spec.ts

- a nested field set takes a title legend or a label legend (storybook/field.spec.ts)

### storybook/fluid-hover.spec.ts

- one highlight glides to the hovered row and fades out on leave (storybook/fluid-hover.spec.ts)
- the highlight travels between rows instead of jumping (storybook/fluid-hover.spec.ts)
- keyboard focus lights the focused row (storybook/fluid-hover.spec.ts)
- empty space puts the highlight out and the next row fades in fresh (storybook/fluid-hover.spec.ts)
- a click in a gap lands nowhere (storybook/fluid-hover.spec.ts)
- nearest: a click in a gap goes to the nearest row (storybook/fluid-hover.spec.ts)
- a disabled row lights nothing, and its neighbour does not light (storybook/fluid-hover.spec.ts)
- nearest: axis x picks by column, axis xy by distance (storybook/fluid-hover.spec.ts)
- a table composed from table() parts shares the highlight (storybook/fluid-hover.spec.ts)
- reduced motion snaps the highlight to the row (storybook/fluid-hover.spec.ts)

### storybook/native-props.spec.ts

- TableRow carries data-* and handlers on the <tr> (storybook/native-props.spec.ts)

### storybook/nested-overlays.spec.ts

- ${child} opened inside a ${host} can be used and leaves it open (storybook/nested-overlays.spec.ts)

### storybook/pending-values.spec.ts

- once-pending control: the same root without the helper rebuilds its editor (production build) (storybook/pending-values.spec.ts). Dropped 2026-11-15 with the helper: UI SDK's roots take a pending input themselves (repack, #523), asserted by the repack's `scripts/verify.ts` and the `tests/storybook/pending-values` cases

### storybook/popup-coexistence.spec.ts

- beside a UI SDK popup, a Zag panel stays inside the width it has (storybook/popup-coexistence.spec.ts)

### storybook/reveal.spec.ts

- product: panels fade in at spring.moderate, nothing rises (storybook/reveal.spec.ts)
- reduced motion drops the rise and keeps the fade (storybook/reveal.spec.ts)
- skeletons wait, fade in, pulse, and pause once swapped out (storybook/reveal.spec.ts)
- reduced motion keeps the skeleton fade and drops the pulse (storybook/reveal.spec.ts)
- items arrive one by one (storybook/reveal.spec.ts)

### storybook/select.spec.ts

- in the availability scheduler, the list keeps its max height and scrolls (storybook/select.spec.ts)
- a popover opened right after a Select pick stays open (storybook/select.spec.ts)

### storybook/sidebar-row-heights.spec.ts

- badges and actions center on every row height (storybook/sidebar-row-heights.spec.ts)

### storybook/signup-form.spec.ts

- sign up validates, reveals passwords and submits real values (storybook/signup-form.spec.ts)
- a field error takes its reserved line: the fields below never move (storybook/signup-form.spec.ts)
- a valid name and email show the success tick (storybook/signup-form.spec.ts)

### storybook/skeleton.spec.ts

- placeholders pulse and take their shape (storybook/skeleton.spec.ts)
- reduced motion and `still` draw it without the pulse (storybook/skeleton.spec.ts)

### storybook/style-functions.spec.ts

- compose: the card is the link, the badge is a link (storybook/style-functions.spec.ts)

### storybook/text-motion.spec.ts

- number motion shares the text baseline at ${size}px (storybook/text-motion.spec.ts)
- DigitSwap keeps non-digit glyphs at their natural width (storybook/text-motion.spec.ts)

### storybook/thinking-indicator.spec.ts

- thinking indicator announces once and hides the cycling words (storybook/thinking-indicator.spec.ts)
- the glyph morphs: the path changes while it animates (storybook/thinking-indicator.spec.ts)
- showIcon off and size follow the playground args (storybook/thinking-indicator.spec.ts)
- words roll on the interval and the old word leaves the DOM (storybook/thinking-indicator.spec.ts)
- reduced motion: a static infinity glyph and the first word (storybook/thinking-indicator.spec.ts)
- a single word is its own announcement and does not cycle (storybook/thinking-indicator.spec.ts)

### storybook/thinking-steps.spec.ts

- minimal: dots instead of glyphs (storybook/thinking-steps.spec.ts)
- streaming: no step is shown while every step is pending (storybook/thinking-steps.spec.ts)
- with images: the image enters with a caption and an inset outline (storybook/thinking-steps.spec.ts)
- disclosure: the label takes the weight and the chevron turns while open; a hovered row fills and lights (storybook/thinking-steps.spec.ts)
- disclosure motion: the panel closes to 0 and opens to its content on the spring, both played to the end (storybook/thinking-steps.spec.ts)
- disclosure motion: at 1× the close lasts the moderate spring’s time, then the panel hides (storybook/thinking-steps.spec.ts)
- disclosure, reduced motion: the panel shows and hides at its height, the chevron turns without travel, the row still lights (storybook/thinking-steps.spec.ts)

### storybook/wallet-card.spec.ts

- wallet panels switch accounts, hide the balance and search (storybook/wallet-card.spec.ts)

### system-themes.spec.ts

- system bundles compute the stock light and dark values (system-themes.spec.ts)
- app tokens follow prefers-color-scheme and the class switch (system-themes.spec.ts)
- grayRoles follow the app palette in both modes (system-themes.spec.ts)

### todo-motion.spec.ts

- progress updates preserve live rows without replaying entrances (todo-motion.spec.ts)
- status paths, indeterminate rotation and completion line animate and dispose (todo-motion.spec.ts)

### verification/fluid/semantics-command.ts

- Fluid DropdownSearch: opens ready to type, lights nothing, Enter in the field picks nothing (verification/fluid/semantics-command.ts)
- Fluid DropdownSearch: arrows leave the field and come back off either end, typing on a row lands in it (verification/fluid/semantics-command.ts)
- Fluid DropdownSearch: a keyboard-lit row fades in where it is, the pointer rises from the checked row (verification/fluid/semantics-command.ts)
- Fluid DropdownSearch: the empty state and the pointer leaving a row (verification/fluid/semantics-command.ts)

### verification/fluid/semantics-content.ts

- Fluid InputCopy: names follow the state, copy, restore and fail (verification/fluid/semantics-content.ts)

### verification/fluid/semantics.ts

- Fluid Dropdown: keyboard open, roving highlight, selection and focus return (verification/fluid/semantics.ts)
- Fluid Dropdown multiple selection stays open and merges runs (verification/fluid/semantics.ts)
- Fluid primitives release motion work on unmount (verification/fluid/semantics.ts)

### visual-effects.spec.ts

- orbs draw every state, pause, resize and follow reduced motion (visual-effects.spec.ts)
- beam layers preserve controls and stop for reduced motion (visual-effects.spec.ts)
- image ${preset} reveals, regenerates and handles failure (visual-effects.spec.ts)
- image reduced motion and unavailable WebGL keep the native result (visual-effects.spec.ts)
- image stays static on software WebGL (${signal}) (visual-effects.spec.ts)
- image ignores a stale source and cancels work on unmount (visual-effects.spec.ts)
- a paused orb repaints when the Glaze theme changes (visual-effects.spec.ts)

### Fluid/Native attributes

- Fluid/Native attributes / Default

### Patterns/Agents/AI Sidebar

- Patterns/Agents/AI Sidebar / Default

### Patterns/Agents/Agent Activity

- Patterns/Agents/Agent Activity / Text
- Patterns/Agents/Agent Activity / Search
- Patterns/Agents/Agent Activity / Tools
- Patterns/Agents/Agent Activity / Mixed
- Patterns/Agents/Agent Activity / Trace

### Patterns/Agents/Chat App

- Patterns/Agents/Chat App / Default

### Patterns/Agents/Code Block

- Patterns/Agents/Code Block / Default

### Patterns/Agents/File Diff

- Patterns/Agents/File Diff / Default

### Patterns/Agents/Image Generation

- Patterns/Agents/Image Generation / Default

### Patterns/Agents/Image Reveal

- Patterns/Agents/Image Reveal / Default
- Patterns/Agents/Image Reveal / Controls

### Patterns/Agents/Message

- Patterns/Agents/Message / Default

### Patterns/Agents/Message Bubble

- Patterns/Agents/Message Bubble / Default

### Patterns/Agents/Message Bubble Avatars

- Patterns/Agents/Message Bubble Avatars / Default

### Patterns/Agents/Message Bubble Show More

- Patterns/Agents/Message Bubble Show More / Default

### Patterns/Agents/Message Scroller

- Patterns/Agents/Message Scroller / Default

### Patterns/Agents/Streaming Response

- Patterns/Agents/Streaming Response / Default

### Patterns/Agents/Tool Approval

- Patterns/Agents/Tool Approval / Default

### Patterns/Agents/Tool Result

- Patterns/Agents/Tool Result / Terminal
- Patterns/Agents/Tool Result / Request

### Patterns/Blocks/Attachment Upload

- Patterns/Blocks/Attachment Upload / Default
- Patterns/Blocks/Attachment Upload / Validation

### Patterns/Blocks/Availability Scheduler

- Patterns/Blocks/Availability Scheduler / Default

### Patterns/Blocks/Bloom Menu

- Patterns/Blocks/Bloom Menu / Default

### Patterns/Blocks/Chat

- Patterns/Blocks/Chat / AgentTurn

### Patterns/Blocks/Command Palette

- Patterns/Blocks/Command Palette / Default

### Patterns/Blocks/Data Table

- Patterns/Blocks/Data Table / Default
- Patterns/Blocks/Data Table / Async

### Patterns/Blocks/Drag and drop

- Patterns/Blocks/Drag and drop / Visuals
- Patterns/Blocks/Drag and drop / List
- Patterns/Blocks/Drag and drop / Board
- Patterns/Blocks/Drag and drop / Tree

### Patterns/Blocks/Feedback Widget

- Patterns/Blocks/Feedback Widget / Default

### Patterns/Blocks/Knockout Wheel

- Patterns/Blocks/Knockout Wheel / Default

### Patterns/Blocks/Morphing Search

- Patterns/Blocks/Morphing Search / Default

### Patterns/Blocks/Project Folder

- Patterns/Blocks/Project Folder / Default

### Patterns/Blocks/Sign Up Form

- Patterns/Blocks/Sign Up Form / Default

### Patterns/Blocks/Upload Queue

- Patterns/Blocks/Upload Queue / Default

### Patterns/Effects/Bouncy Accordion

- Patterns/Effects/Bouncy Accordion / Default

### Patterns/Effects/Cylinder Carousel

- Patterns/Effects/Cylinder Carousel / Default

### Patterns/Effects/Image Viewer

- Patterns/Effects/Image Viewer / Basic
- Patterns/Effects/Image Viewer / Gallery
- Patterns/Effects/Image Viewer / SingleImage
- Patterns/Effects/Image Viewer / Zoom

### Patterns/Effects/Morphing Modal

- Patterns/Effects/Morphing Modal / Default
- Patterns/Effects/Morphing Modal / Center

### Patterns/Effects/Parallax

- Patterns/Effects/Parallax / Default

### Patterns/Effects/Pull to Refresh

- Patterns/Effects/Pull to Refresh / Default

### Patterns/Effects/Scroll Progress

- Patterns/Effects/Scroll Progress / Default

### Patterns/Effects/Scroll Reveal

- Patterns/Effects/Scroll Reveal / Default

### Patterns/Effects/Scroll To

- Patterns/Effects/Scroll To / Default

### Patterns/Effects/Shader Background

- Patterns/Effects/Shader Background / Default

### Patterns/Effects/Smooth Scroll

- Patterns/Effects/Smooth Scroll / Default

### Patterns/Effects/Wheel Picker

- Patterns/Effects/Wheel Picker / Default

### Probes

- Probes / MotionMessageInputs
- Probes / MotionBubbleInputs
- Probes / MotionStepInputs
- Probes / MotionControlsInputs
- Probes / MotionEffectsInputs
- Probes / FieldForm
- Probes / ShellDiagnostics
- Probes / PopupCoexistence

### System/Hover

- System/Hover / Rules
