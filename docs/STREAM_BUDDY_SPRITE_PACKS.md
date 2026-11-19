# Stream Buddies sprite packs

Open **Amigos de la transmisión → Colecciones importadas**, choose a ZIP, and click **Importar colección**. Use **Dirección de vista previa** to inspect each row. **Guardar amigos** applies the selected collection to the live widget. Deleting the active pack switches the live collection to Dragones. Donors keep their `!pokemon` choices.

## Create a pack

For a pack with one owl, put `manifest.json` and `owl.png` directly at the ZIP root. Name each PNG after its character ID. Save the manifest in UTF-8.

```json
{
  "version": 1,
  "id": "woods",
  "name": "Woodland",
  "characters": [{
    "id": "owl",
    "name": "Night owl",
    "frame_width": 32,
    "frame_height": 48,
    "frames": 3,
    "directions": ["left", "down", "up", "right"]
  }]
}
```

For this example, export a **96 × 192 pixel** PNG. Each row has three 32 × 48 frames in walking order, starting at the left edge. The top row faces left, followed by front, back, and right. At zero speed the widget shows the first front-facing (`down`) frame. Live movement uses the left and right rows. The browser preserves the cell aspect ratio.

## Version 1 limits

- Each character declares its own frame size, column count, and top-to-bottom row order. Include each of `up`, `down`, `left`, and `right` once. Use a contiguous grid with no gutters or outer padding.
- Export static, non-interlaced, 8-bit RGBA PNGs. Each cell is 1–512 pixels per side, with 1–128 columns. Each sheet allows up to 8,192 pixels across and 1,048,576 pixels total. All sheets together allow 4,194,304 pixels.
- Use 1–32 characters. IDs begin with a lowercase ASCII letter and contain only lowercase letters, digits, and hyphens, up to 40 characters. Character IDs must be unique within their pack. Pack IDs must be unique among installed packs. Display names use 1–80 printable characters.
- Include exactly the fields shown above and exactly the declared files. Use ZIP store or deflate, without folders, encryption, archive comments, or ZIP64. The archive and its total unpacked contents each have an 8 MiB limit. The manifest limit is 32 KiB.

TikReader stores validated sheets in `stream-buddy-packs.sqlite3` in its application data directory. To replace a pack, delete the installed collection and import the revised ZIP.
