# Working in this repository

These rules apply to every agent and person who changes this repository. The checks are described in [docs/quality-pipeline.md](docs/quality-pipeline.md).

## Before every push

```sh
git commit ...
scripts/verify.sh
```

It runs the same static checks as GitHub, on what your branch changed since `origin/main`, and prints one line per check. It installs its own pinned tools in `build/quality/` and the packages of the website the first time. `npm run format` repairs the format of the website, and `build/quality/venv/bin/ruff format .` that of Python. `scripts/verify.sh duplication` runs only one check; the names are in the docs.

- Exit code 0 means every check your change needs ran and passed. Anything else means the branch is not ready.
- `NOT RUN` appears only for Swift format and SwiftLint on a machine without a Mac or Docker. Push, and read the result on GitHub.
- Run the tests of what you changed too: `npm test`, `npm run test:http`, `npm run test:data`.
- knip fails on code that nothing uses yet. Push a module together with the first place that uses it.

## Branches and pull requests

- Branch names start with `feature/`, `bug/` or `hotfix/` (lowercase, digits, `.`, `_`, `-`). Nothing else, `claude/` included.
- Every change goes through a pull request to `main`. Fill in every section of the template: Before, After, How, Verification, Not verified.
- A pull request is ready only when **Quality gate** and **Branch name and PR description** are green on its newest commit.
- Do not wait for a run to finish before you push the next change. A new push cancels the older run.

## Code

- No code comments, in any language, scripts and workflows included. Explanations go in the pull request or in `docs/`. This also means a rule cannot be switched off from inside a file.
- A function stays at or under cyclomatic complexity 10, 40 lines and 5 parameters, and a file at or under 300 lines.
- Every text exists in Japanese and English, side by side in an object with `ja` and `en`, or in the app's string catalogue.
- No duplicated block of 60 tokens and 6 lines.
- No photo or video files outside `public/photos`. That folder holds the light copies that `scripts/media/copies.py` makes, each with its row in `data/media/images`: see [its README](public/photos/README.md). For any other photo keep a link with its author, page and licence. Vector drawings of our own are fine, and so are the app icons and the pictures of the app screens listed in `quality/config.json`. A photo that shows inside an app screen is named in `src/components/landing/screen-photos.ts`, so the page credits it.
- Nothing private: no `private/` folder, no secret, no path of someone's own computer.
- Each source in `data/sources.json` says its `use`: `open`, `facts_only` or `not_allowed`. From a `facts_only` source take the name, the date with its rule and the place of a festival, and link to its page; no words and no photo, except from a photo bank whose terms `photos` in that file records. Other facts on its page may only stand behind a text of our own, in our own wording, with the page named in `data/media`. Take nothing from a `not_allowed` one. The details are in [data/README.md](data/README.md).
- Every photo and text says where it comes from and under which licence.

## What never happens

- Raising a limit, disabling a rule, adding an exception or `continue-on-error`, skipping or deleting a test, to make a check green. Fix the cause.
- Merging with a red check and an explanation. If a check cannot pass for a reason outside the code, stop and ask, with the exact error.
- Changing `quality/config.json`, the configuration files of the checks or the workflows unless the task asks for it. Such a change is named in the pull request's "How" section.
