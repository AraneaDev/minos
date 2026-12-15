---
layout: home
title: Minos documentation
titleTemplate: false
hero:
  name: Minos
  text: "Which prompt changed this file?"
  tagline: "Follow a Claude Code session from the request to each file diff. See what a subagent changed and which edits disappeared before the final commit."
  actions:
    - theme: brand
      text: Install
      link: /install
    - theme: alt
      text: Review a session
      link: /sessions
---

<div class="kn-frame">
<img src="./images/session.svg" alt="Minos lists the prompts, change counts and file diffs for a Claude Code session.">
</div>
<div class="kn-caption">Check the project, branch and commit in the header before comparing changes.</div>

## Reconstruct an edit

1. Open `/minos` and select the prompt that asked for a change.
2. Choose a file to read its diffs in order. Match each hunk to the time, the prompt and the type of edit.
3. If the change is missing from the final diff, check **Undone** for a later operation on the same file.

![The file view puts successive diffs and their prompts together](./images/file.svg)

## Distinguish a revert from a rewrite

An exact inverse edit is a **revert**. A later edit can also overwrite the earlier content, or a whole-file write can discard it. [Compare the three cases](./undone.md) before deciding whether to recover anything.

The live check covers Edit and Write. It can time out on long transcripts. Use the [session history](./sessions.md) to inspect earlier work and [attribution rules](./classes.md) to understand the limits of each label.

[All Minos guides](./README.md)
