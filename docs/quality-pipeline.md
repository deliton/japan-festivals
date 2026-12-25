# Quality pipeline

The static checks come from the owner's stations app, [jr-stations-map](https://github.com/deliton/jr-stations-map), with the same limits. They run on Linux, at the same time, on every pull request and on `main`.

## The checks

`scripts/verify.sh NAME` runs one of them. Without a name it runs all that your branch needs.

| Check | Name | Tool | Fails when | Runs when |
| --- | --- | --- | --- | --- |
| Scripts and workflows | `scripts` | ruff, lizard, `unittest`, shellcheck, actionlint | lint or format of any Python file, a function over complexity 10, 40 lines or 5 parameters, a file over 300 lines, a failing test of the quality scripts, a shell or workflow problem | always |
| Repository rules | `repository` | our own scripts | a private file, a photo or video file outside `public/photos`, a photo there with no row of its author and open licence, made from another page than that row, over 300 KB or not in the list of copies, a path of someone's computer, a file that would switch a check off, a code comment, a photo or text without a licence, a text of a place or of a kind of festival without its sources or in one language only, anything but the name, date and place from a source without an open licence (a text of our own may rest on facts of its page), anything at all from a site that forbids reproduction, a text of the app missing in one language | always |
| Secrets | `secrets` | gitleaks 8.24.3 | a secret in the commits of the pull request or in the files | always |
| Duplication | `duplication` | jscpd 5.4.4 | a repeated block of 60 tokens and 6 lines or more, in Swift, TypeScript, JavaScript, Python, CSS or SQL | always |
| Website lint | `website` | TypeScript 7.1, oxlint 1.99, Prettier 3.10, knip 6.58 | a type error, a lint rule, a difference from the format, an unused file, export or package | the website, its tests or `bench/` changed |
| Swift format | `swift-format` | `swift format lint --strict`, Swift 6.1 | any difference from `.swift-format` | `ios/` changed |
| SwiftLint | `swift-lint` | SwiftLint 0.59.1, `--strict` | any rule in `.swiftlint.yml` | `ios/` changed |
| Swift complexity | `swift-complexity` | lizard 1.26.2 | a function over complexity 10, 40 lines or 5 parameters, a file over 300 lines | `ios/` changed |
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

## The website's rules

`.oxlintrc.json` turns on every rule that oxlint calls correctness or suspicious, for TypeScript with type information, React and its hooks, accessibility, Next.js, imports, promises and Vitest. On top of them come the limits of the stations app (complexity 10, 40 lines per function, 5 parameters, 300 lines per file), no `any`, no `!` after a value that may be missing (the same as no force unwrap in Swift), and four rules of our own in `quality/oxlint-plugin.mjs`:

- `no-comments`: no code comments.
- `same-languages`: an object with `ja` has `en` too, with the same keys inside.
- `text-in-both-languages`: words on a page, and in `aria-label`, `alt`, `placeholder` and `title`, come from such an object, not from the markup.
- `labelled-fields`: a field of a form sits in a label, or has an id or a name for screen readers.

`npm run format` writes the format, and `npm run lint -- --fix` repairs what can be repaired alone. For a value that cannot be missing, use `must(value)` from `src/lib/must.ts`, which stops with a message instead of going on with nothing.

Five rules are off, because they do not fit this project:

| Rule | Why |
| --- | --- |
| `react/react-in-jsx-scope` | Next.js needs no React import |
| `nextjs/no-img-element` | our photos already come in two light sizes, and Next.js image processing would bill for doing it again |
| `jsx-a11y/prefer-tag-over-role` | asks for an `img` element on inline drawings, where `role="img"` is right |
| `typescript/no-unsafe-type-assertion`, `typescript/no-unnecessary-type-parameters` | rows from SQLite and parsed JSON have no type of their own, and the tests check their content |

## Branch protection

The checks block a merge only once `main` requires them. In the repository settings, a rule for `main` asks for a pull request and two status checks: **Quality gate** and **Branch name and PR description**.
