# Third-party skills

Copied unmodified from public MIT-licensed repositories. Not written by this project.

| Skill | Source | Commit |
|---|---|---|
| watch | https://github.com/bradautomates/claude-video (skills/watch) | 03ceb42 |
| ui-ux-pro-max | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (.claude/skills/ui-ux-pro-max, tests folder left out) | babcba7 |
| minimal-code-discipline, ai-slop-cleaner | https://github.com/Yeachan-Heo/oh-my-claudecode (skills/) | 8f42a8c |
| brainstorming, dispatching-parallel-agents, executing-plans, finishing-a-development-branch, receiving-code-review, requesting-code-review, subagent-driven-development, systematic-debugging, test-driven-development, using-git-worktrees, verification-before-completion, writing-plans, writing-skills | https://github.com/obra/superpowers (skills/, version 7.1.0; left out using-superpowers and diagnosing-superpowers; license in _licenses/) | v7.1.0 |

Limits when used as plain skills (not as plugins): the plugins' hooks and runtimes do not run.
`watch` needs yt-dlp and ffmpeg; its optional engines need API keys kept in .env, never committed.
