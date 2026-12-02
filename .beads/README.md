# Plantigochi development tracker

From the Plantigochi repository root in a fresh Codex Cloud checkout, run:

```sh
./scripts/bd bootstrap --yes
./scripts/bd dolt pull
./scripts/bd ready
```

The Linux launcher downloads the pinned Beads CLI from the official GitHub release, verifies its SHA-256, and caches it locally. Bootstrap restores the embedded Dolt database from this repository's `refs/dolt/data`. The first setup requires GitHub access and the checkout's usual read credentials. The same GitHub write access used to push development work enables tracker pushes. For other platforms, install the matching upstream CLI and substitute `bd` for `./scripts/bd`. [Upstream project](https://github.com/gastownhall/beads)

## During development

- **Find and claim work.** Use `./scripts/bd ready`, `./scripts/bd show ID` and `./scripts/bd update ID --claim`. On an existing checkout, pull the latest tracker changes at the start of a session.
- **Capture a playtest report.** Record the build, device and browser, reproduction steps, expected result, and any screenshot. Link the fix to its regression check or physical-device follow-up.
- **Review game art and sound.** Link the exact sprite sheet, render or audio revision. Record approval by item and identify the scene, light level, pot or transition that needs attention.
- **Plan gameplay and economy changes.** Link the proposed rule, the save paths it touches and the evidence needed for a decision. A trial can block a later pricing decision. Use `./scripts/bd dep add FOLLOWUP PREREQUISITE`.
- **Keep later ideas visible.** Use `./scripts/bd defer ID` and `./scripts/bd list --status deferred`. Leave proposed monetization, store ports and scenery experiments marked as deferred until the project reopens them.
- **Hand off and sync.** Add evidence using `./scripts/bd comments add ID "…"`, close finished items with `./scripts/bd close ID`, and run `./scripts/bd dolt push`. Git pushes share code and docs. The Dolt push shares task updates. If another session updated the tracker, pull, review the affected bead, then retry the push.

The live task list spans development branches. Include a source commit, release version or branch when it affects how another person should test an item. Gameplay specs live in the [developer guide](../docs/development/README.md), and published builds are listed in the [release record](../docs/development/releases.md).
