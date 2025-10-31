# Unison setup GitHub Action

A GitHub Action to install the [Unison Codebase Manager](https://www.unison-lang.org/).

## Features

- runs on platform: Linux, MacOS

## Inputs

- `disableCache` (optional): 'true'
  - Set to true to prevent this action to cache the UCM codebase between runs.

### Example with custom inputs

```yml
  steps:
    - uses: neandertech/unison-setup@v1
    - run: ucm transcript path/to/transcript.md
```

## Outputs

- `ucm-version`: version of the installed UCM (should be the latest available)
