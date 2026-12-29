# Review router

A review starts from what the change touches, not from what the reviewer remembers. The router
maps paths to the rule sets, docs and skills that govern them; a reviewer reads those before
reading the diff, and reports only against them and against proven defects.

```sh
bun run review:plan                 # the change against origin/next, uncommitted files included
bun run review:plan --base <ref>    # against another base
bun run review:plan --all           # every route
```

It prints, per route the change touches: the files, what to **read** and what to **check**. The
routes live in [review-router.json](review-router.json), the one source; `bunx vp run lint` runs
`--check`, which fails when a route reads a missing file, a glob matches nothing, or a tracked
file under `covers` has no route. So a new directory or a new rule set cannot land unrouted.

## How a review is run

1. Run `bun run review:plan` on the change and hand its output to the reviewer as the brief. The
   author runs it too: the same list is what the author must have followed.
2. One reviewer per route when the change is large; one reviewer for all when it is small. A
   reviewer reads the route's `read` list first, then the diff.
3. **Review is per pattern, not per file.** Glaze is heavily patterned: for a batch of components
   of one kind, review one representative in depth, then the others only for where they deviate
   from it. Ten components are one review, not ten.
4. A finding is a proven defect or a broken rule, with the rule's file and heading or a failing
   command. "It differs from the Ark/Zag build" is never a finding; an unreadable state, a lost
   announcement, a leaked listener, a wrong role are.
5. Findings are fixed once per batch, then the affected checks run again. There is no review
   round per component and no pull request per component.

## Cross-cutting rules

A route governs a directory; a **rule** in the router's `rules` governs a kind of code wherever it
lives, matched by `always` globs, or by `paths` globs plus an optional `contains` pattern on the file's text. `review:plan`
prints every rule a change triggers after its routes. The `solid` rule fires on any `.tsx` and any
`.ts` that imports Solid: the reviewer reads the Solid 2 guide and the reference for each kind of
Solid code in the change, then checks the change against them. Writing code, an agent may skip a
guide; reviewing it, the plan hands the guide over as the brief, so Solid code is held to the
guide at review even when it was written from memory.

## Adding a rule set

Write the rule where it belongs (a section of [conventions](ui-sdk-migration/conventions.md), a
doc of its own, a skill), then add it to the `read` list of the route whose paths it governs, or
add a route. A rule that no route reads is not enforced; delete it or route it.
