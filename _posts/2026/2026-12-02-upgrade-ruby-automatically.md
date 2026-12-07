---
title: "Upgrade Ruby Automatically"
description: "Ruby just fixed seven security holes. Upgrade now, and let a GitHub Action do it next time"
layout: article
category: ruby
date: 2026-12-02 02:00
image:
  base: "2026/upgrade-ruby-automatically"
  alt: "A robotic arm placing a red gem onto a conveyor belt"
---

On 18 November the Ruby team [fixed seven vulnerabilities](https://www.ruby-lang.org/en/news/2026/11/18/multiple-vulnerabilities-in-regexp-and-string/) in the regular expression engine and string case conversion. Several have working proofs of concept for remote code execution. Every version of Ruby before 4.0.10, 3.4.13 and 3.3.14 is affected.

If your `.ruby-version` says anything older, upgrade today. Ruby 3.2 and earlier won't get the fix at all.

Then make sure you never have to notice the next one yourself. The [Update Ruby template](https://railstemplates.org/update-ruby) on railstemplates.org adds a GitHub Actions workflow that does it for you.

## Add the workflow

```sh
rails app:template LOCATION=https://railstemplates.org/update-ruby/template
```

This creates `.github/workflows/update-ruby.yml`. Once a week it checks for the newest Ruby that `ruby/setup-ruby` can install, bumps `.ruby-version`, `Gemfile.lock` and your `Dockerfile`, runs your tests on it, and opens a pull request. Then it approves that pull request's CI run and turns on auto-merge.

Not on Rails? The workflow works for any Ruby project with a `.ruby-version`, Sinatra apps and Jekyll sites included. Copy the YAML from the [template page](https://railstemplates.org/update-ruby#not-using-rails) into `.github/workflows/update-ruby.yml` and set the two settings at the top: `CI_WORKFLOW` to your CI workflow's file name, and `TEST_COMMAND` to your test command, e.g. `bundle exec rake test` or `bundle exec jekyll build`.

Before it can merge anything, allow GitHub Actions to create and approve pull requests, allow auto-merge, and require your CI check on `main`. The [template page](https://railstemplates.org/update-ruby#prerequisites) has the details.

## Why?

Security releases get exploited after they're announced, because the fix shows attackers where to look. The gap between Ruby shipping a patch and you running it is the gap you're exposed. This closes it to a week, without anyone having to read the Ruby news.

Small upgrades are also easy upgrades. A patch release is a one-line change your tests have already checked. Six months of drift is a job someone has to plan.

It needs no secrets. The built-in `GITHUB_TOKEN` opens the pull request and approves its CI, so there's no personal access token to create, scope or renew.

## Why not?

Auto-merge is only as good as your tests. Make sure the required check is your real test suite.

The workflow approves its own CI run, skipping a check GitHub added on purpose. That's safe because the workflow wrote the change itself. Don't copy that step into anything that builds its changes from outside input.

It moves to the newest stable Ruby, minor and major releases included, so an app on 3.3 gets a pull request for 4.0, not 3.3.14. New Ruby versions ship on Christmas Day, so expect a pull request soon after. To get only the patch releases for your series, filter the version check in the workflow to your current `MAJOR.MINOR`.

`TEST_COMMAND` defaults to `bin/rails db:test:prepare test`. If you use RSpec, change it to `bundle exec rspec`.
