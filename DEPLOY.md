# How Mahjitos is deployed

Mahjitos runs at [joshua.win/skill/mahjitos](https://joshua.win/skill/mahjitos/), as part of Josh's personal site.

## Where this code comes from

This repository is published from a private working copy by an export script. Each commit here is one export: the game's source, its scripts and build config, the Mahjitos Card, the glossary, this file and the README. The working copy's planning notes and private material never come here, and a guard in the export stops it if they would. A commit made directly here would be replaced by the next export, so changes are made in the working copy and exported.

## How it reaches the site

The site, [`jjwinskill/joshua-win`](https://github.com/jjwinskill/joshua-win), builds and deploys the game itself. This repository has no deploy step, token or hosting of its own.

1. **The pin:** the site's CI workflow (`.github/workflows/ci.yml`) pins one commit of this repository in `MAHJITOS_REF`.
2. **The build:** a `mahjitos` job checks out that commit on a runner of its own and runs `npm ci` and `npm run build`, then uploads `dist/`.
   - `npm run build` typechecks, builds with Vite, and runs `scripts/check-web-build.ts`, which fails the build if anything private got in.
   - The build's asset paths are relative, so it runs from any folder.
3. **Into the site:** the site's checks job copies that build into its own `dist/skill/mahjitos/` before uploading the site.
4. **The deploy:** the site's gate (typecheck, lint, format, tests, end-to-end tests, Lighthouse) and its deploy ship the game with the rest of the site. A Cloudflare Worker serves it, with a production smoke test after each deploy.

## Updating the game

1. Export a new commit to this repository and push it.
2. Open a pull request on the site that sets `MAHJITOS_REF` to that commit.
3. Josh reviews and merges it, which deploys. Production only changes on that merge.

To roll back, open a site pull request that sets `MAHJITOS_REF` to an earlier commit. This repository's history is never rewritten, since the site pins its commits.
