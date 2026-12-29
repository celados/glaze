# {{Title}} on UI SDK

<!--
Component card (plan §7.1) and, once the work is done, the component's record (conventions §12).
`bun scripts/migration-card.mjs {{name}}` fills the derived parts; the dispatcher fills the rest
before dispatch; the implementer keeps it as the record and fills the sections marked
"Implementer". This is the only document a component PR writes.
-->

## Card (dispatcher)

| Field            | Value                        |
| ---------------- | ---------------------------- |
| UI SDK entry     | {{entry}}                    |
| UI SDK docs page | {{docs}}                     |
| Twin             | {{twin}}                     |
| Budget           | {{size}}                     |
| Styled file      | {{styled}}                   |
| Style files      | {{styles}}                   |
| Motion files     | {{motion}}                   |
| Seam to add      | `src/primitives/{{name}}.ts` |

**Oracle** (read for what they achieve, not their structure):

- Stories: {{stories}}
- Tests: {{tests}}
- Deleted Ark-era scenarios: [inheritance](../inheritance.md), section `{{name}}`

**Call sites** to update (library files in `src/`, patterns, stories, examples; each imports
the styled module or its headless component):

{{importers}}

**Depends on / used by** (library components, with their rebuilt state, for the dispatcher's
order of work). A library component that composes this one is rebuilt on the seam in the same PR
when its coupling is small, or reported for the dispatcher to order; never kept working on a
private copy of the old mechanism.

This component composes:

{{composes}}

Composed by:

{{usedBy}}

**Known traps** (from decisions.md and pitfalls.md; the dispatcher adds what applies): …

**Layout-changing props** to answer (conventions §6): …

## Requirements (implementer)

Each row is **experience** (design, layout, feedback, motion a user sees) or **mechanism** (how
Ark/Zag delivered it). Only mechanism may be dropped; experience is met, or marked "needs
dispatcher decision" with its stories and tests parked, never deleted.

| #   | Requirement (from the old component) | Experience or mechanism | How it is met on UI SDK (or dropped / needs dispatcher decision) | Test |
| --- | ------------------------------------ | ----------------------- | ---------------------------------------------------------------- | ---- |
| R1  |                                      |                         |                                                                  |      |

## What was built (implementer)

Files (only this component's, conventions §0), withheld keys and why, DOM contract rows, call
sites updated.

## Mutations (implementer)

| Claim | Mutation | Test | Result |
| ----- | -------- | ---- | ------ |

## Commands (implementer)

| Command | Exit | Counts |
| ------- | ---- | ------ |

## Gaps

What the shared docs, gates, runner or helpers should learn from this component, one item each
with its evidence (a new pitfall, a decision to settle, an upstream draft or accepted deviation, a
gate that missed something, a helper the next component needs). The dispatcher folds them into
the shared docs. "None" is an answer.
