<div align="center">

# Minos

<img src="docs/media/mark.svg" width="56" alt="">

**See the edits that disappeared from the diff.**

[Install](#install) · [Documentation](https://araneadev.github.io/minos/) · [Tool page](https://aranea.dev/tools/minos)

[![Release](https://img.shields.io/github/v/release/AraneaDev/minos?label=release&include_prereleases)](https://github.com/AraneaDev/minos/releases)

</div>

Minos connects a Claude Code prompt to the edits that followed it. When a useful change disappears, you can see which operation replaced it, even when the final Git diff is empty.

![A selected file and its edits in the Minos session pane](docs/images/session.svg)

## Install

Pre-release. Requires Bun 1.1+ and access to local Claude Code transcripts.

<!-- aranea-install:start -->
Install from the Aranea marketplace:

```sh
claude plugin marketplace add https://github.com/AraneaDev/aranea-marketplace
claude plugin install minos@aranea
```
<!-- aranea-install:end -->

## Trace an edit

Start a new session and open `/minos`. Select a prompt to see the files it touched. Select a file to read its diffs in order. Compare an edit with the operation that removed it before deciding what to recover.

[Find undone edits](docs/undone.md) · [Attribution limits](docs/classes.md)

[License](LICENSE) · [Changelog](CHANGELOG.md)
