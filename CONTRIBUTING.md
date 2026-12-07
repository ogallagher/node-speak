# Contributing to node-speak

Issues and pull requests are welcome at [ogallagher/node-speak](https://github.com/ogallagher/node-speak). Pull requests should describe the problem, the implementation, and the tests that cover the change.

AI tools may be used to help write issues and pull requests. [AGENTS.md](AGENTS.md) covers repository layout and how to write tests. For how this fork relates to Node.js, see [Upstream](README.md#upstream).

Changes to dialects themselves (keywords, parsing) belong in [v8-speak](https://github.com/ogallagher/v8-speak) and reach this repository through [Updating v8-speak](README.md#updating-v8-speak).

## Setup

See [Building](README.md#building) and [Testing](README.md#testing).

Before opening a pull request, run the tests for what you changed and the linters:

```sh
python3 tools/test.py speak
make lint
```
