# Washington Stay Collector Extension

Load this folder as an unpacked Chrome extension:

1. Open `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select `/Users/dimitri/git/ai/youtube_transcriber/vacation/codex/extension`

Use it like this:

1. Open a bunch of Airbnb and/or VRBO tabs.
2. Click the extension icon.
3. Click `Scan Open Tabs`.
4. Review the aggregated JSON.
5. Click `Send To Planner` to write the stays into the local planner repo mirror at `http://127.0.0.1:4173/api/saved-stays`, or use `Copy JSON` / `Download JSON`.

Notes:

- The planner dev server should be running locally if you want `Send To Planner` to work.
- This is DOM-based extraction, so Airbnb or VRBO markup changes can require selector updates.
