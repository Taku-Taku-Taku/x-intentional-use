# Implementation Notes

This file records the working assumptions and checks to complete before starting implementation.

## Explicit Constraints

- Do not read `prompt.md` unless the user later gives explicit permission.
- Treat any requirement that only exists in `prompt.md` as unknown for now.
- Keep implementation changes scoped to the request that is actually visible in the conversation or in files that are intentionally inspected.

## Before Implementing

1. Inspect the repository structure without opening `prompt.md`.
2. Identify the intended entry points, build/test commands, and existing conventions from visible files.
3. Check `git status` before editing so unrelated user changes are not overwritten.
4. If requirements are ambiguous and cannot be inferred safely from visible files, ask a concise follow-up question instead of guessing.
5. Prefer the smallest change that satisfies the visible requirement.

## Editing Rules

- Preserve existing style, naming, and architecture.
- Avoid unrelated refactors.
- Do not revert or overwrite user changes.
- Use focused tests or validation appropriate to the change.
- Document any assumption that affects behavior.

## Validation

After implementation, run the most relevant available checks. If checks cannot be run, record why and what remains unverified.
