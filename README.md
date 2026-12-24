# RFD Thread Hider

A userscript for [RedFlagDeals Hot Deals](https://forums.redflagdeals.com/hot-deals-f9/) that automatically hides threads you don't care about and lets you configure the rules from an in-page UI.

## Features

- **Hide low-score threads** — hides threads whose vote score is below a configurable threshold (default: `-2`).
- **Hide retailer threads** — hides threads whose retailer tag matches any name in your list (default: `Real Canadian Superstore`).
- **Hide keyword threads** — hides threads whose title contains any word/phrase in your list.
- **In-page configuration** — a floating **⚙ Hide Filters** button opens a modal to edit all three lists; settings are saved in `localStorage` and persist across visits.
- **Works with dynamic loading** — re-applies rules when new thread rows are appended (infinite scroll / AJAX).

## Installation

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/).
2. Create a new script and paste the contents of `auto-hide-threads.js` into it (or open the raw file to install it).
3. Save and enable the script.
4. Visit `https://forums.redflagdeals.com/hot-deals-f*` — the floating button should appear in the bottom-right corner.

> **Requirement:** the script only works in the **Classic** forum view on [forums.redflagdeals.com](https://forums.redflagdeals.com/). The selectors it relies on (thread rows, vote counts, retailer tags, title links) are specific to Classic mode; it will not hide threads or show the settings button in the new/default view.

### Personal defaults

Built-in defaults in `auto-hide-threads.js` are empty. Put your own values in a `.env` file (gitignored):

```env
THRESHOLD=-2
RETAILERS=Real Canadian Superstore
WORDS=Android,PS5,Fitbit
```

Then run `node build.js` to generate `dist/auto-hide-threads.user.js`, which bakes those values into the defaults to install in Tampermonkey. Lists accept newlines or commas (a single keyword cannot contain a literal comma); leave `THRESHOLD` empty to disable score filtering.

## Configuration

Click **⚙ Hide Filters** in the bottom-right corner of the forum page. The modal has three fields:

![Configuration modal](public/screenshot.png)

| Field | Description | Format |
| --- | --- | --- |
| **Score threshold** | Hide threads with a score *lower* than this number. Leave empty to disable score filtering. | Integer |
| **Retailers (tags) to hide** | Hide threads whose retailer tag contains any of these names. | One per line |
| **Title keywords to hide** | Hide threads whose title contains any of these words/phrases. | One per line |

Matching is case-insensitive substring matching:

- Keywords are matched against the thread title (`a.topic_title_link`).
- Retailers are matched against the retailer tag (`a.topictitle_retailer`).

Other controls in the modal:

- **Save & Reload** — writes the settings to `localStorage` and reloads the page so the new rules apply.
- **Reset to defaults** — refills the form with the built-in defaults (nothing is saved until you click Save & Reload).
- **Cancel / Escape / clicking the backdrop** — close the modal without saving.

### Where settings are stored

Settings live in `localStorage` under the key `rfd_thread_hider_config`. To view or clear them, open the browser console on the forum page:


