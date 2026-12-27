# Gift Cards

An independent add-on for Wealthfolio.
Tested with Wealthfolio 3.14.1 web.

## Install

1. Download `family-toolkit-gift-cards-0.1.0.zip` from [GitHub Releases](https://github.com/jarehart/wealthfolio-gift-cards/releases/latest), or build it from source.
2. In Wealthfolio, open **Settings → Add-ons → Install from file**.
3. Select the installable ZIP, review the permissions, and open the add-on from the sidebar.

## Use

Open **Gift Cards** and enter a merchant and starting balance, or choose **Add multiple** and paste spreadsheet rows to review them together. The wallet groups cards by merchant and tracks spending, reloads, and optional expiry dates. Currency totals stay separate.

## Access and privacy

Gift Cards requests no Wealthfolio data-access permissions.

[Privacy notes](PRIVACY.md)

## Build from source

Requires Node.js 22.18 or newer, pnpm 9.15.4, and Python 3.

```sh
pnpm install --frozen-lockfile
pnpm verify
```

The installable ZIP and SHA-256 checksum are written to `dist/`. Tests use synthetic data.

## License

[MIT](LICENSE) for the original add-on code. See the [third-party notices](THIRD_PARTY_NOTICES.md)
for bundled libraries. Wealthfolio supplies the host runtime.

[Made by Jonathan](https://jarehart.com/)
