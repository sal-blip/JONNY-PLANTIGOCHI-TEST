# Working on Plantigochi

Start with the [developer guide](docs/development/README.md). It maps tasks to the files that own the behavior and the tests that exercise it. The [player guide](README.md) describes what a player should experience.

- Use the normal entry point for the feature. A watering change reaches the simulation through the toy controls. A placement change reaches the room through both iSEED and the garden.
- Check existing gardens and fresh installs when changing save or setup behavior. The save guide explains how transactions, backup imports and older open windows interact.
- For this garden and iSEED redesign, group three assets per pass. Show each at phone scale and in close-up. Track approval by item and integrate the exact version the player saw. Scope includes the room, shop and iSEED interface. Toy artwork belongs to a separate area. The [sprite review skill](.agents/skills/plantigochi-sprite-review/SKILL.md) contains the tools and an approved example.
- For every plant or pot, follow the [four-layer garden art and placement specification](docs/development/interface-and-art.md#pot-and-plant-composition).

- Use Node.js 24 and `npm ci` for the game. Run the relevant `node --test tests/<file>.test.js` tests while iterating, then `npm test` and `npm run build` for a gameplay release.
- When implementation or design decisions change, update the corresponding [handoff record](docs/development/README.md#where-to-record-a-change). Keep roadmap ideas identified as proposed or deferred.

## Work tracking in Codex Cloud

Use Beads for actionable work across gameplay, the shop and economy, asset and audio review, saves, releases, performance, device testing, and community playtests. From the repository root on a fresh Cloud checkout, run:

```sh
./scripts/bd bootstrap --yes
./scripts/bd dolt pull
./scripts/bd ready
```

On later visits pull the tracker and review ready work. Find an existing bead before creating another. Use `./scripts/bd show ID` for context and `./scripts/bd update ID --claim` when starting it. Record the affected build or asset, the evidence needed to finish, and any blocker. Close completed work and push tracker changes with `./scripts/bd dolt push`. Keep device checks open until someone tests the actual device. Store approved design rules, source artwork and shipped release records in their existing locations and link to them from the bead. See the [tracker guide](.beads/README.md).
