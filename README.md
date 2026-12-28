<div align="center">
  <img src="extension/icons/favicon.png" alt="CyberKeyGen" width="100"/>
  <h1>CyberKeyGen</h1>
  <p><strong>Generate passwords, passphrases and PINs in your browser.</strong></p>

  <p><a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/karthik558/CyberKeyGen?style=flat-square&amp;labelColor=333333&amp;color=000000"></a> <a href="https://password.karthiklal.in"><img alt="Website status" src="https://img.shields.io/website?url=https%3A%2F%2Fpassword.karthiklal.in&amp;style=flat-square&amp;labelColor=333333&amp;up_color=000000&amp;down_color=666666"></a> <a href="https://github.com/karthik558/CyberKeyGen"><img alt="GitHub stars" src="https://img.shields.io/github/stars/karthik558/CyberKeyGen?style=flat-square&amp;labelColor=333333&amp;color=000000"></a></p>
</div>

<p align="center">
  <a href="https://password.karthiklal.in"><strong>Open the web app</strong></a> ·
  <a href="#browser-extension">Install the extension</a> ·
  <a href="#local-development">Run locally</a>
</p>

CyberKeyGen helps you avoid password reuse by creating a different password for each account. Set the length and character rules to match the website. Generation happens locally in your browser.

![CyberKeyGen in light mode with a generated password and customization controls](docs/screenshots/generator.png)

## Generate a password

[Open CyberKeyGen](https://password.karthiklal.in) to get a random 16-character password immediately. Choose **Copy** to use it or **Generate** for a new one. Save it in your password manager before leaving the page.

| Mode | What you can customize |
| --- | --- |
| Random | Choose 8–128 characters, select character types, avoid repeats or ambiguous characters, or make the result pronounceable. |
| Passphrase | Combine 4–10 random words with your choice of separator and capitalization. |
| From text | Enter a starting phrase and press Enter to transform it. Avoid names and personal details. |
| PIN | Generate 4–12 digits. Choose up to 10 for unique digits. |

- **Site rules** let you require a leading letter, set minimum counts for digits and symbols, or restrict punctuation.
- **Batch** generates 5, 10 or 20 random passwords using the same rules.
- **Presets** let you save named settings in this browser. Passwords and starting phrases are excluded.

| Mobile in dark mode | Site rules | Extension popup |
| --- | --- | --- |
| <img src="docs/screenshots/mobile-passphrase.png" alt="Mobile passphrase generator with bottom navigation" width="280"> | <img src="docs/screenshots/site-rules.png" alt="Site rules requiring a leading letter, three digits and two symbols" width="280"> | <img src="docs/screenshots/extension.png" alt="Extension popup with Generate, Copy and Fill controls" width="280"> |

## Privacy and storage

CyberKeyGen uses the browser’s Web Crypto API for randomness. **Analyze** estimates password strength.

- **Web app** — History and Saved clear when you reload or close the tab. Filter by type or category, set a timer to clear the current result, or pause automatic history in **Tools**.
- **Extension** — History and saved passwords remain in the local browser profile until removed or replaced by newer entries.
- **Backups and QR codes** — Both contain readable passwords. Keep exported JSON files private and only show a QR code to someone you trust.

## Browser extension

1. Download the extension ZIP from [GitHub Releases](https://github.com/karthik558/CyberKeyGen/releases) and extract it.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`.

Use **Random**, **From text** or **PIN** in the popup, then choose **Copy** or **Fill**. Right-click an editable field to generate a password or PIN. The default shortcuts are `Alt+P` to open the popup and `Alt+Shift+G` to generate and fill. On macOS, use Option instead of Alt.

## Local development

The web app uses React, TypeScript, Vite and Tailwind CSS. The [Manifest V3 extension](extension/) runs from plain HTML, CSS and JavaScript.

Recommended setup is Node.js 24.15+ (24.x) with npm 12.2.3. Node.js 22.22.2+ (22.x) also works.

```sh
git clone https://github.com/karthik558/CyberKeyGen.git
cd CyberKeyGen
npm ci
npm run dev
```

Open the local URL printed by Vite. For extension development, load the [extension folder](extension/) directly in Chrome.

| Command | Purpose |
| --- | --- |
| `npm test` | Run generator and preset tests |
| `npm run typecheck` and `npm run lint` | Check types and code quality |
| `npm run build` | Build the web app in `dist/` |
| `npm run build:extension` | Package `dist/CyberKeyGen_extension.zip` |

## Credits and license

Created by [Karthik Lal](https://karthiklal.in) ([@karthik558](https://github.com/karthik558)). Released under the [MIT License](LICENSE).

- **Passphrases** use the 2,048-word English BIP39 list from [@scure/bip39](https://github.com/paulmillr/scure-bip39), credited to Patricio Palladino and Paul Miller under the MIT License.
- **Typography** uses [Inter](https://rsms.me/inter/) by The Inter Project Authors under the [SIL Open Font License 1.1](extension/shared/Inter-LICENSE.txt).
- **Interface** credits include [shadcn/ui](https://ui.shadcn.com/), [Radix UI](https://www.radix-ui.com/), [Lucide](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/) and [qrcode.react](https://github.com/zpao/qrcode.react). See [package.json](package.json) for all dependencies.

[Report an issue or suggest a feature](https://github.com/karthik558/CyberKeyGen/issues)
