# Workshop Sorter

Register workshop items with the camera, scan them in to count them, and alert the manager about unknown objects.

- **Station** (`/`): live camera with Scan and Register modes and the result.
  - **Register:** capture an item; Gemini proposes its name, category, description and details, and flags items already in the catalog (scan in +1, add photo, or register as new); edit and save.
  - **Scan:** a match adds 1 to the item's count and updates its last-checked date. Space bar also works.
  - **Unknown objects:** the photo, time and Gemini's description go to the manager chat; register them from the result or from Logs.
- **Catalog** (`/catalog`): grid or list view, search, category and due filters, sorting. Items not checked in 7 days are flagged. Open an item for its photos, details, count and scan log.
- **Logs** (`/logs`): every registration, scan, unknown object and catalog change (photo, count, edit, delete, manager log cleared) with the exact time, photo and details. Filter by type, date and search; open a row to compare the capture with the item's reference photo, confidence and what Gemini saw.
- **Film** (`film/`): a 30-second 3D simulation of the robotic station. An SO-101 arm with a wrist camera picks each item, shows its barcode to the station camera, then counts it or sets it aside. See [film/README.md](film/README.md).
- **Manager** (`/phone`): phone-style chat that receives unknown-object alerts. **Clear log** removes all manager alerts on every device after confirmation; catalog items, photos and scan history are kept.

## Run

1. Add your key to `.env` in this folder:

   ```
   GEMINI_API_KEY=your-key
   ```

   Optional: `GEMINI_MODEL` (default `gemini-3.8-flash`).

2. Start:

   ```
   npm install
   npm run dev
   ```

3. Open http://localhost:3000 on the laptop with the camera.

## Manager chat on a real phone

Dev mode blocks other devices, so use the production server:

```
npm run build
npm start
```

Then open `http://<laptop-ip>:3000/phone` on a phone on the same Wi-Fi (allow Node through the Windows firewall if asked). The station itself must stay on the laptop: browsers only allow the camera on `localhost` or HTTPS.

## Data

Items, scans, alerts and photos are stored in `data/` in this folder (ignored by git). Delete the folder to start over, or set `SORTER_DATA_DIR` to use another folder (handy for testing). Each scan sends the catalog's reference photos to Gemini, which suits up to about 40 items.
