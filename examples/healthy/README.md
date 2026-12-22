# healthy-demo

healthy-demo turns a folder of plain-text notes into a single searchable HTML page, so you can find any note in seconds without a database, an account, or a build server.

## Installation

You need Node.js 18 or newer. Then clone this repository and you are done — there is nothing to build and nothing to install globally.

```bash
git clone https://example.com/healthy-demo.git
cd healthy-demo
```

## Usage

Point the tool at a folder of notes and open the page it writes:

```bash
node healthy-demo.js ./notes --out notes.html
```

Open `notes.html` in any browser and type to search. See the [guide](docs/guide.md) for every option, including tagging and dark mode.

## Features

- Full-text search that runs entirely in the browser
- One output file you can copy anywhere
- Works offline, sends nothing anywhere

## License

MIT — see [LICENSE](LICENSE) for the full text.
