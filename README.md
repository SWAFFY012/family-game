# Our Year

[Open the local game](http://127.0.0.1:4173/). Stick to this address. Switching to localhost creates a different browser session.

## Run on this Mac

```sh
cd family-game
npm ci
npm run build
npm start
```

Leave the terminal open. Press Ctrl+C to stop the server. After source changes run `npm run build` and refresh. On another computer use Node.js 24 and run `npm ci`, `npm run build`, then `npm start`.

## Make a gift

1. Choose **🎨 Characteristics**. In **Family**, edit names, roles, outfits, hair and skin. Each game supports 1–10 characters.
2. Open **Calendar**. Pick a year, month and day. **Add photos** accepts several JPG, PNG or WebP images for a day. Click a thumbnail to edit that day’s photos and captions. Wait for **Saved** before closing.
3. In **Finale**, choose a shape, background, track and message. A custom image or MP3 overrides its built-in setting. Use **Preview finale** to check it.
4. **Preview** starts a private playthrough of your draft. **Exit** takes you back. **Play** opens your current family and photos, saving progress in this browser.
5. In **Share**, download a private recovery key before clearing cookies. New keys replace old keys. To move editor access, use **Restore with a key** in a browser without an active draft. This signs the old browser out. Without the cookie or key, the interface cannot recover your draft.
6. **Create link** publishes a snapshot for anyone with the link. Test it in a private window on this Mac. **Update gift** resets visitor progress. **Revoke link** stops future access. Recipients can keep copies already downloaded.
7. Up to 1,000 photos and 300 MiB of media per game. Files in an older publication still count until you update or revoke it. Avoid editing in multiple tabs.

## Play

Switch languages with **TR** or **EN**. **Season** changes the opening scene. Drag the map with a mouse or finger, or use the circular map to jump along the trail. Select portraits to form a group or choose **All**. Tap the ground to move. Tap a sign to visit its month. Open thumbnails and swipe through the photos, then choose **Finish month**. Tap the celebration to skip it. All 12 months unlock the finale.

Tap a tree and wait for **Chop** to appear above it. Chopping earns three wood. A cabin costs three wood, a campfire costs one. Select a green spot, then **Place**. Red areas are blocked. **Cancel** returns to the map.

**Weather** offers a seasonal setting and six overrides. **Music** changes the soundtrack and volume. Choose from 13 instrumentals or **My MP3** after uploading a song in **Finale**. Automatic shuffles the whole calendar. Select thumbnails or upload finale-only photos to use a custom selection. Only selected finale-only photos are shared. Calendar photos remain visible in their months. Center text is independent of the letter. Pick Animated or Still for the scenery. Small albums repeat photos to complete the outline. The speaker button mutes all sound, including the completion chime.

Viewed photos and completed months persist in the guest browser. Positions, footprints, buildings and wood last for the current walk.

## Storage and tests

The app listens only on 127.0.0.1. Internet sharing requires a separate deployment with a domain, HTTPS, secure cookies, host validation, upload limits and backups. Never expose the project directory as a public web root.

The SQLite database and media are in .data/game.sqlite. Stop the server before copying the entire .data directory to a private backup. A recovery key cannot restore a lost database.

After building, run `npm test` with Chrome and ffmpeg installed. Tests use temporary directories and separate databases.
