<div align="center">

# Minos

<img src="docs/media/mark.svg" width="56" alt="">

**See the edits that disappeared from the diff.**

[Install](#install) · [Documentation](https://minos.aranea.dev/) · [Tool page](https://aranea.dev/tools/minos)

[![Release](https://img.shields.io/github/v/release/AraneaDev/minos?label=release)](https://github.com/AraneaDev/minos/releases)
[![Tool page](https://img.shields.io/badge/tool%20page-aranea.dev-0b7285)](https://aranea.dev/tools/minos)
[![CI](https://img.shields.io/github/actions/workflow/status/AraneaDev/minos/ci.yml?label=CI)](https://github.com/AraneaDev/minos/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/AraneaDev/minos?label=license&color=yellow)](./LICENSE)
[![Language](https://img.shields.io/github/languages/top/AraneaDev/minos)](https://github.com/AraneaDev/minos)
[![Last commit](https://img.shields.io/github/last-commit/AraneaDev/minos?label=last%20commit)](https://github.com/AraneaDev/minos/commits/main)
[![Platform](https://img.shields.io/badge/tested%20on-Linux%20%7C%20macOS-364fc7)](https://github.com/AraneaDev/minos/actions/workflows/ci.yml)
[![Conventional Commits](https://img.shields.io/badge/commits-conventional-fe5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![Status](https://img.shields.io/badge/status-released-2b8a3e)](#install)
[![Tests](https://img.shields.io/badge/tests-431%20passing-brightgreen)](test/)

</div>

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

[License](LICENSE) · [Changelog](CHANGELOG.md)
