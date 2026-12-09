<div align="center">
  <img src="docs/assets/cover.svg" alt="POSTLOGIC. Evidence first. Then what? A violet graph connects source, claim and decision." width="960">
</div>

# POSTLOGIC

**Evidence first. Then what?**

POSTLOGIC is an independent publication and software project about AI, software and computing systems. Its editorial tools help readers see which sources support a claim, which assumptions it depends on and what they could verify for themselves.

[Read the publication](https://postlogic.online/) · [Contribute to the project](CONTRIBUTING.md) · [Read the evidence method](docs/methodology.md)

[![CI](https://github.com/Grenoullie91/POSTLOGIC/actions/workflows/ci.yml/badge.svg)](https://github.com/Grenoullie91/POSTLOGIC/actions/workflows/ci.yml)

## What is here

The code implements a server-rendered journal, topic map, search and related reading, a repository catalogue, and a moderation queue for reader reports and submissions. Reading preferences are kept in the browser. The hosted edition also includes bilingual editorial releases, learning paths, quizzes and a source-linked assistant. This checkout ships a small, synthetic starter library. Some views need a larger editorial collection or reviewed records to show their full content. The hosted site is a separate service.

<img src="docs/assets/preview.webp" alt="The local POSTLOGIC preview with an interactive knowledge map and labelled links to synthetic articles." width="960">

## Run it locally

Use Node.js **22.13 or later within Node 22**, plus npm and Git.

```bash
git clone https://github.com/Grenoullie91/POSTLOGIC.git
cd POSTLOGIC
npm ci
npm run build
npm start
```

Open [the local preview](http://127.0.0.1:4173). The app binds to loopback by default, creates local SQLite files in `data/`, and starts without accounts, API credentials or paid services. Try the journal, the topic map and the [submission form](http://127.0.0.1:4173/contribute) with fictitious details. Without model credentials, the assistant offers reading suggestions from the sample library.

[Local configuration and data](docs/development.md) explains the optional moderation setup, databases and extensions. The preview is for development. Production hosting, editorial snapshots and signing credentials are maintained separately.

## How it works

<img src="docs/assets/architecture.svg" alt="The browser calls a Node.js HTTP application. It reads the editorial catalogue and writes moderated submissions to local SQLite stores." width="760">

The Node.js server renders HTML, metadata, feeds and search results from a shared content model. Small JavaScript modules add interaction to the map and reading tools. SQLite stores submissions, discussion and operational state separately from the editorial text. The [architecture notes](docs/architecture.md) describe the public and private data boundaries.

<img src="docs/assets/evidence.svg" alt="Editorial workflow from source selection to evidence assessment, versioned review and publication with a correction path." width="760">

The [methodology](docs/methodology.md) covers original sources, preprints, reproducibility, repository evaluation, uncertainty and corrections. Source links and automated checks support editorial work. The method records the limits of each claim and distinguishes it from scientific peer review.

## Tests and collaboration

```bash
npm run lint
npm run typecheck
npm test
npm run smoke
npm run check:docs
npm run check:proposals
```

See [contributing](CONTRIBUTING.md) for code, documentation, translations, corrections and source suggestions. Use the [repository proposal process](docs/repository-proposals.md) for a public software project. For a campus project, first article or experiment, use the [editorial submission form](https://postlogic.online/contribute).

The code and technical documentation are available under the [MIT License](LICENSE). Brand assets and editorial material have separate terms in the [rights notice](NOTICE.md).

[Roadmap](ROADMAP.md) · [Support](SUPPORT.md) · [Security reporting](SECURITY.md) · [Rights and credits](NOTICE.md)
