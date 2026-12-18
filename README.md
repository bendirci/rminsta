# rminsta

Browser userscript that automates unsending your own Instagram DMs (English/German UI).

> **Research tool.** Built to study browser-based DOM automation on your own account. Not affiliated with, endorsed by, or supported by Meta Platforms, Inc. or Instagram. Use at your own risk — see [Disclaimer](#disclaimer).

## What it does

Paste the script into your browser's DevTools console while a DM conversation is open. A small control panel appears in the top-right corner. It then:

1. Finds your own messages in the open conversation.
2. Opens the message menu, selects **Unsend**, and confirms the dialog if one appears.
3. Repeats with a randomized delay between messages (default 4–9 s), scrolling up to load older messages as needed.

It does **not** send messages, scrape conversations, or interact with any account other than the one you are logged into.

## Usage

1. Open Instagram in a desktop browser and log in.
2. Open the DM conversation you want to work with.
3. Open DevTools (`F12` or `Ctrl+Shift+I`) → **Console**.
4. Paste the entire contents of `rminsta.js` [View rminsta.js](rminsta.js) and press Enter.
5. The control panel appears. Configure:
   - **Max messages** — `0` for unlimited, or a small number (e.g. `1`–`5`) to test.
   - **Min delay (s)** / **Max delay (s)** — both must be ≥ 1, max ≥ min.
6. Click **Start**. Use **Pause** / **Resume** / **Close** as needed.
7. Watch the log box under the panel for progress and diagnostics.

**Recommended first run:** set Max messages to `1` and delays to `5`–`9` to confirm the script works with your current Instagram UI.

## Limitations

- Depends on Instagram's current DOM. Instagram changes markup frequently — expect breakage and check the log output when it happens.
- Only English and German UI labels are recognized.
- Unsend is **permanent**. There is no undo and no backup of the removed messages. Export or archive anything you may need later *before* running.

## Disclaimer

This script was generated with the assistance of AI and is published as-is, without warranty of any kind. It is intended for research and educational use.

- **No harmful use.** This tool is meant solely for experimenting with DOM automation on your own account. Do not use it to harass, deceive, impersonate, or harm others, to evade platform enforcement, or for any unlawful purpose. If you intend to use it for anything other than your own research, don't use it.
- **Instagram Terms of Service.** Automating actions on Instagram through browser automation is not permitted by Instagram's Terms of Service and may result in rate limits, feature restrictions, or account suspension. You use this script at your own risk.
- **No affiliation.** This project is not affiliated with, endorsed by, or supported by Meta Platforms, Inc. or Instagram.
- **No liability.** The author and the publisher are not responsible for any account action, data loss, or other consequences of using this script.
- **No copyright claim.** Because the code was AI-generated, the author makes no claim of copyright over it. It is shared for reference and personal use.
- **No warranty.** Provided "as is", without warranty of any kind, express or implied.

If you are unsure whether using this tool is appropriate for your account, don't use it.
