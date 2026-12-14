# Up-Down Town: iPad demo with Arduino Mega

Start the demo on the Mac with `npm run demo`. The terminal prints the Mac preview, the Mac audio page, and the current Wi-Fi address for the iPad. The default port is `5173`. This serves `Up-Down-Town_Fidelity-03.html` directly and does not require a Vite build.

For a fresh checkout, first run `npm ci`, `npm run setup`, and `npm run doctor`. Setup preserves an existing `.env.local`; the default diagnostic only lists USB devices. New teammates can follow the complete [team setup guide](team-setup.md).

1. On the Mac, open `http://127.0.0.1:5173/mic` in Chrome and click **Enable microphone & speaker**. Allow microphone access and leave this tab open.
2. Connect the iPad to the same Wi-Fi and open the printed iPad address in Safari. **Play** starts the game. **Try Ask Momo** jumps to an example question. The bottom row shows whether Mac audio and the USB board are ready. Game actions such as **Review my choices** sit above it.
3. Ask in English. Click **Start recording** and speak into the Mac. Click again to send, or wait up to eight seconds. The answer appears on the iPad and plays through the Mac speakers. The server reads its Gemini key from `.env.local`.
4. You can play without the board. The game's on-screen controls work while its status reads **Board simulation**.

## Add the board

1. Open `hardware/MomoTown_Mega/MomoTown_Mega.ino` in Arduino IDE. Select **Arduino Mega or Mega 2560** and the USB port. The sketch uses **FastLED** and **MFRC522**, plus the AVR core's SPI library. The pin map and power notes are at the top of the sketch. RC522 VCC is 3.3 V. The LED supply and Mega share ground.
2. Upload the sketch with the demo disconnected from USB. Close Serial Monitor after the upload. Connect the board to the Mac and press **Connect Mega** in the iPad's bottom status bar.
3. Use **Card setup** on the game's home screen to register the RFID cards in order. The iPad saves the mappings for its current URL. Tag a card, choose a lot, and stack floors. Arrows and the D24 arcade button use the same paths as the on-screen controls. On the town map and result screens, flick the joystick up and speak to Momo on the board. Release the joystick, then flick up again to send. The iPad shows the listening, thinking, and answer captions while the Mac handles the sound.
4. The server first looks for a Mega whose USB ID matches the Arduino AVR core's Mega list. If none is found, it accepts a single macOS USB serial port with the compatible board's `1a86:7523` bridge ID, or a USB serial port whose driver omits USB IDs. It confirms the uploaded sketch by waiting for `READY` or valid `LOTS` data before enabling board commands. Bluetooth, audio and debug ports are excluded from this fallback.
5. If several USB boards are connected or your board uses another USB ID, set `MOMO_MEGA_PORT` to the board's `/dev/cu.usbmodem…` or `/dev/cu.usbserial…` path before launching. For example:

   ```bash
   MOMO_MEGA_PORT=/dev/cu.usbserial-2140 npm run dev
   ```

   Use the port shown for your board in Arduino IDE; the suffix can change when the USB connection changes. Restart the Node server after changing the setting or updating the server code, then press **Connect Mega** again.

To check the uploaded sketch separately, disconnect the game from the board, close Serial Monitor, and run `npm run doctor -- --board`. It waits for `READY` or valid `LOTS` at 115200 bps and releases the port afterwards. The ordinary `npm run doctor` does not open the board.

The iPad uses a same-origin Socket.IO WebSocket on `/mega-demo/socket.io`. The Mac's Node process owns the USB port at 115200 bps, receives `READY`, `TAG`, `JOY`, `BTN` and `LOTS`, and sends `C`, `B`, and `M` with the sketch's `~` wake byte. A single game tab owns hardware input at a time. Close that tab to move the board to another screen. For direct USB control, open the standalone HTML in desktop Chrome and use **Connect Arduino** through Web Serial. Disconnect the relay before opening the same port in Chrome or Arduino IDE.

## Saved cards and the light-alert scenario

Card setup saves automatically to `.local-state/cards.json` on the Mac running the demo. Wait for **Saved on this Mac** before closing the setup. The next browser, iPad address, or server restart reads that registration from the same Mac. Existing browser registrations are imported when the Mac has no saved setup. **Reset** clears the saved registration as well as the current browser's cache. The standalone HTML still uses browser storage.

The state folder is local and ignored by Git. To move the same physical cards to another Mac, copy `cards.json` into that Mac's `.local-state/` folder while its demo server is stopped. Otherwise register its cards once through Card setup.

During morning investing, the small **Light alert** button beside the next action starts a manual attention scenario: the board's top panel, joystick ring, and underglow blink red at one cycle per second for six seconds. **Stop alert** ends it early. The original lighting returns afterwards; prices, coins, predictions, and floors remain as the player chose them. There is no app alert dialog or simulated trade loss.

After the red light, open **Ask Momo** and say **“What happened?”**, **“What happen?”**, or **“Why the red light?”**. On the town map, flicking the joystick up also starts recording. In a shop's investment controls, use Ask Momo so the joystick still controls floors and predictions. A **Why the red light?** example question appears in the dialog after an alert.

Momo remembers that alert through the rest of its round, including after the six-second flash stops. Gemini selects up to three grounded facts: the market mood and adverse shop headlines visible at the alert, exposure in currently owned floors or the unconfirmed plan, and the plan's coin budget. It tells a short, connected story in about 55–90 words: notice the red glow, follow a real town clue, connect it to the player's buildings or plan, and finish with a gentle question. Momo speaks as a calm neighborhood guide; the light is the town's cue to look closer. Positive clues stay positive, and the story distinguishes owned floors from pending choices without inventing a loss, a new event, or a future price. The server checks the selected evidence, story length, quantities and named shops before speaking; an invalid or unavailable story uses a prepared explanation from the same game facts. The same text appears on screen and plays through the Gemini/Mac speech path. A new game or round removes the old alert context. Ordinary cash and holdings questions still work.

Configure `GEMINI_API_KEY` in the demo Mac's `.env.local` for Gemini interpretation, prioritization and speech, then restart `npm run dev`. If Gemini is unavailable, a labeled explanation from the same game facts remains available for typed questions. This scenario uses the game's market clues, not a live financial news feed.

This feature needs the updated Mega sketch once. The sketch announces `CAPS,ALERT`, accepts `A,1` / `A,0`, and stops the alert itself after six seconds even if the browser disconnects. The relay also times it out and restricts it to the connected game. Older sketches show an upload prompt when Light alert is pressed.

If Safari cannot reach the printed address, check that both devices are on the same Wi-Fi and that the Mac firewall allows incoming Node connections. After changing Wi-Fi networks, use the current Mac address. The microphone page is available only on the Mac, so the iPad's local HTTP page does not need microphone permission.
