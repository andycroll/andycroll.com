---
title: "Upgrade Ruby Automatically"
description: "A set-and-forget GitHub Action that gets you onto new Ruby versions the week they ship"
layout: article
category: ruby
date: 2026-11-30 02:00
image:
  base: "2026/upgrade-ruby-automatically"
  alt: "A robotic arm placing a red gem onto a conveyor belt"
---

New Ruby releases bring security fixes, bug fixes and performance improvements. The sooner you're on them, the sooner you get those, and the smaller each upgrade is.

Nobody pings you when a new Ruby ships, so let GitHub do it. Once a week, this workflow checks for a newer Ruby, opens a pull request bumping `.ruby-version` and `Gemfile.lock`, and merges it when your CI passes.

## Add the workflow

{% raw %}
```yml
# .github/workflows/update-ruby.yml

name: Update Ruby

on:
  schedule:
    - cron: "0 6 * * 1" # Mondays 06:00 UTC
  workflow_dispatch:

permissions:
  actions: write # to approve the pull request's CI run
  contents: write
  pull-requests: write

jobs:
  update-ruby:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v7

      - name: Find the latest Ruby
        id: detect
        run: |
          current=$(tr -d '[:space:]' < .ruby-version)
          latest=$(curl -fsSL https://raw.githubusercontent.com/ruby/setup-ruby/v1/ruby-builder-versions.json \
            | jq -r '.ruby[]' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1)
          echo "current=$current" >> "$GITHUB_OUTPUT"
          echo "latest=$latest" >> "$GITHUB_OUTPUT"
          newest=$(printf '%s\n%s\n' "$current" "$latest" | sort -V | tail -1)
          [ "$newest" = "$latest" ] && [ "$latest" != "$current" ] && echo "update=true" >> "$GITHUB_OUTPUT" || true

      - name: Bump .ruby-version
        if: steps.detect.outputs.update == 'true'
        run: echo "${{ steps.detect.outputs.latest }}" > .ruby-version

      - uses: ruby/setup-ruby@v1
        if: steps.detect.outputs.update == 'true'

      - name: Update Gemfile.lock
        if: steps.detect.outputs.update == 'true'
        run: |
          bundle config set --local frozen false
          bundle update --ruby

      - name: Open pull request
        id: pr
        if: steps.detect.outputs.update == 'true'
        uses: peter-evans/create-pull-request@v8
        with:
          branch: automation/update-ruby
          delete-branch: true
          add-paths: |
            .ruby-version
            Gemfile.lock
          commit-message: "Bump Ruby to ${{ steps.detect.outputs.latest }}"
          title: "Bump Ruby ${{ steps.detect.outputs.current }} → ${{ steps.detect.outputs.latest }}"

      - name: Approve CI and enable auto-merge
        if: steps.pr.outputs.pull-request-operation == 'created' || steps.pr.outputs.pull-request-operation == 'updated'
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          HEAD_SHA: ${{ steps.pr.outputs.pull-request-head-sha }}
          PR_NUMBER: ${{ steps.pr.outputs.pull-request-number }}
        run: |
          for _ in $(seq 1 30); do
            run_id=$(gh run list --workflow ci.yml --event pull_request --commit "$HEAD_SHA" \
              --json databaseId --jq '.[0].databaseId // empty')
            [ -n "$run_id" ] && break
            sleep 10
          done
          if [ "$(gh run view "$run_id" --json conclusion --jq .conclusion)" = "action_required" ]; then
            gh api -X POST "repos/$GITHUB_REPOSITORY/actions/runs/$run_id/approve"
          fi
          gh pr merge "$PR_NUMBER" --auto --merge
```
{% endraw %}

The version list comes from `ruby/setup-ruby` itself, so it never proposes a Ruby your CI can't install yet.

`ci.yml` is the CI workflow a new Rails app generates. Change it if yours is named differently.

## Change three settings

1. Settings → Actions → General: tick **Allow GitHub Actions to create and approve pull requests**.
2. Settings → General: tick **Allow auto-merge**.
3. Add a branch rule on `main` that requires your CI check to pass. Auto-merge waits for required checks, so without one it merges immediately.

## Why?

Small upgrades are easy upgrades. A patch release that lands the week it ships is a one-line change your tests have already checked. Six months of drift is a job someone has to plan.

GitHub holds CI on pull requests opened by `github-actions[bot]` until someone approves it, so without the approve step the pull request sits blocked. With it, the built-in `GITHUB_TOKEN` is enough. No personal access token to create, scope or renew.

## Why not?

Auto-merge is only as good as your tests. Make sure the required check is your real test suite.

The workflow approves its own CI run, skipping a check GitHub added on purpose. That's safe because the workflow wrote the change itself: one line in `.ruby-version` and the lockfile. Don't copy the approve step into anything that builds its changes from outside input.

It moves to the newest stable Ruby, minor and major releases included. New Ruby versions ship on Christmas Day, so expect a pull request soon after. To stay on patches, filter `latest` to your current `MAJOR.MINOR`, e.g. `grep "^${current%.*}\."`.

A merge made with `GITHUB_TOKEN` doesn't trigger `push` workflows on `main`. If you deploy on push, the new Ruby goes out with your next deploy.
