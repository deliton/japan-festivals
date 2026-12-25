# Quality pipeline

The static checks come from the owner's stations app, [jr-stations-map](https://github.com/deliton/jr-stations-map), with the same limits. They run on Linux, at the same time, on every pull request and on `main`.

## The checks

`scripts/verify.sh NAME` runs one of them. Without a name it runs all that your branch needs.

| Check | Name | Tool | Fails when | Runs when |
| --- | --- | --- | --- | --- |
| Scripts and workflows | `scripts` | ruff, `unittest`, shellcheck, actionlint | lint or format of the quality scripts, one of their tests, a shell or workflow problem | always |
| Repository rules | `repository` | our own scripts | a private file, a photo or video file, a path of someone's computer, a file that would switch a check off, a code comment, a source, festival, photo or text without a licence | always |
| Secrets | `secrets` | gitleaks 8.24.3 | a secret in the commits of the pull request or in the files | always |
| Duplication | `duplication` | jscpd 5.4.4 | a repeated block of 60 tokens and 6 lines or more, in Swift, TypeScript, JavaScript, Python, CSS or SQL | always |
| Swift format | `swift-format` | `swift format lint --strict`, Swift 6.1 | any difference from `.swift-format` | `ios/` changed |
| SwiftLint | `swift-lint` | SwiftLint 0.59.1, `--strict` | any rule in `.swiftlint.yml` | `ios/` changed |
| Swift complexity | `swift-complexity` | lizard 1.26.2 | a function over complexity 10, 40 lines or 5 parameters | `ios/` changed |
| Branch name and PR description | | `pr_meta.py` | a wrong branch prefix, a template section missing or empty | every pull request |
| Quality gate | | `gate.py` | any job above or the tests did not succeed, or a job was skipped although its files changed | always |

The tests run beside them: `Data tests` and `Website tests`.

## How it fits together

```mermaid
flowchart LR
    PR[push to a pull request] --> CH[What changed]
    PR --> A[scripts, repository, secrets, duplication]
    CH --> S[Swift checks]
    CH --> T[data and website tests]
    A --> G[Quality gate]
    S --> G
    T --> G
```

- `quality/config.json` holds the limits, the folders of each area, the accepted licences and the image rules. A file that belongs to no area runs every check, and so does a change to the checks.
- `scripts/quality/run.py` holds the command of each check. GitHub and `scripts/verify.sh` both use it. One difference stays: on a Mac, Swift format is the one inside Xcode, so use Xcode 16.4, which has the same Swift 6.1.
- Tool versions are pinned. gitleaks and the Mac build of SwiftLint are also compared with a SHA-256.
- The scripts need Python 3.12 or later. On a Mac, the one that comes with the system is older.
- Not covered yet: comments in TypeScript, lint and format of the website, and ruff and complexity on `scripts/data` and `bench`. They join as soon as the code on `main` passes them.

## Branch protection

The checks block a merge only once `main` requires them. In the repository settings, a rule for `main` asks for a pull request and two status checks: **Quality gate** and **Branch name and PR description**.
