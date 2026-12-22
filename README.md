# Visual Time Anchor

A local visual focus timer for ADHD and time blindness. The app includes visual timer vessels, focus sessions, gentle alerts, and an offline-first session journal.

## Sticker minimize / maximize requirements

- Pressing **Sticker** minimizes the app into a compact timer sticker while the timer keeps running.
- The sticker always includes a **Maximize** button that restores the complete web app with the same timer, notes, settings, and screen state, without resetting anything.
- **Desktop (Chrome/Edge):** Sticker opens as an always-on-top interactive Document Picture-in-Picture window; Maximize closes the PiP window and focuses the main app.
- **Mobile and unsupported browsers:** The whole app UI is hidden in-tab and only the draggable sticker remains; Maximize (or Close) restores the full app.
- Closing the sticker or pressing Android/browser **Back** while minimized must restore the app, never remove or close the webapp.
- Mobile browsers do not allow a normal web page to float above other apps; on mobile the sticker stays inside the browser/PWA tab.

## Run locally

**Prerequisite:** Node.js

1. Install dependencies:

   ```sh
   npm install
   ```

2. Start the local server:

   ```sh
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

The timer works locally without API keys or cloud setup. Focus sessions are stored in the local `data/focus.db` SQLite database.
