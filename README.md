<!-- aranea-top:start -->
<div align="center">

<h1><picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/media/banner-light.svg">
  <img src="docs/media/banner.svg" alt="Minos: See the edits that disappeared from the diff." width="100%">
</picture></h1>

[Install](#install) · [Documentation](https://minos.aranea.dev) · [Tool page](https://aranea.dev/tools/minos)

[![Release](https://img.shields.io/github/v/release/AraneaDev/minos?label=release&labelColor=191d26&color=00744a)](https://github.com/AraneaDev/minos/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/AraneaDev/minos/ci.yml?branch=main&label=CI&labelColor=191d26)](https://github.com/AraneaDev/minos/actions/workflows/ci.yml)
[![Tested on Linux, macOS](https://img.shields.io/badge/tested%20on-Linux%20%7C%20macOS-5b3fe0?labelColor=191d26)](https://github.com/AraneaDev/minos/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/AraneaDev/minos?label=license&labelColor=191d26&color=5b3fe0)](LICENSE)

</div>
<!-- aranea-top:end -->

Minos connects a Claude Code prompt to the edits that followed it. When a useful change disappears, you can see which operation replaced it, even when the final Git diff is empty.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/images/session-light.svg">
  <img src="docs/images/session.svg" alt="A selected file and its edits in the Minos session pane">
</picture>

## Install

Requires Bun 1.1+ and access to local Claude Code transcripts.

<!-- aranea-install:start -->
Install from the Aranea marketplace:

```sh
claude plugin marketplace add https://github.com/AraneaDev/aranea-marketplace
claude plugin install minos@aranea
```
<!-- aranea-install:end -->

## Upgrading from 0.x

Minos 1.x reads your existing Claude Code transcripts. The live pane requires Claude Code 2.1.309 or newer. On older versions, use `/minos:report`.

## Trace an edit

Start a new session and open `/minos`. Select a prompt to see the files it touched. Select a file to read its diffs in order. Compare an edit with the operation that removed it before deciding what to recover.

[Find undone edits](docs/undone.md) · [Attribution limits](docs/classes.md)

<!-- aranea-end:start -->

---

[Documentation](https://minos.aranea.dev) · [Changelog](CHANGELOG.md) · [License](LICENSE)

See the other [Aranea tools](https://aranea.dev/tools).

<!-- aranea-end:end -->
