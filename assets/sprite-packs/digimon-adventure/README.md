# Digimon Adventure sprite pack

Pack ID: `digimon-adventure`  
Title: `Digimon Adventure`

This pack contains generated 4-column by 4-row sprite atlases for Agumon, Gabumon, Greymon, Biyomon, Tentomon, Palmon, Gomamon, and Tailmon. The original GIFs in `source/` are single-frame references and do not provide animated four-direction sprites. The final sheets use the supplied generated atlases in `generated/`.

## Sheet process

Each generated RGBA atlas was divided into a 4 x 4 grid using integer cell boundaries across its full source dimensions. Rows map to `up`, `down`, `left`, and `right`, in that order; columns retain the four animation frames. Each cell was resized with nearest-neighbor sampling to a consistent per-character frame size, preserving its aspect ratio, and composited onto a transparent RGBA sheet. The longest frame side is 180 pixels; no frames were dropped. The output sheets are 4 frames wide and 4 direction rows high.

## Roster and source credits

The Digimon Pixels Adventure About page says its fan art may be used in projects, should be self-hosted, and that credit is appreciated. This records the terms supplied for the original GIF source review; it does not claim ownership of the underlying Digimon characters.

- Source terms: https://thejeneral.wixsite.com/dgmnpixels/about
- Roster gallery: https://thejeneral.wixsite.com/dgmnpixels/adv-sp

| Character | Artist | Exact source URL | Downloaded file | GIF frames | Dimensions | Sheet transformation |
| --- | --- | --- | --- | ---: | --- | --- |
| Agumon | Fenrir | https://static.wixstatic.com/media/4f6f87_dd8f397e464e4864961aa7eabb4d6cea~mv2.gif | `source/agumon.gif` | 1 | 24 x 32 | Generated atlas `generated/agumon.png` (1087 x 1447); split 4 x 4, nearest-neighbor resized to 135 x 180 frames. |
| Gabumon | Fenrir | https://static.wixstatic.com/media/4f6f87_d197b2afbecc43de99c93e309f720150~mv2.gif | `source/gabumon.gif` | 1 | 36 x 40 | Generated atlas `generated/gabumon.png` (1190 x 1322); split 4 x 4, nearest-neighbor resized to 162 x 180 frames. |
| Greymon | DigiStarDBZ | https://static.wixstatic.com/media/4f6f87_6dcd43eb87404345a94293767b84d7ec~mv2.gif | `source/greymon.gif` | 1 | 74 x 79 | Generated atlas `generated/greymon.png` (1214 x 1295); split 4 x 4, nearest-neighbor resized to 169 x 180 frames. |
| Biyomon | ShuriTogemon | https://static.wixstatic.com/media/4f6f87_8f51abc6b2f442ed857bafd283475641~mv2.gif | `source/biyomon.gif` | 1 | 25 x 40 | Generated atlas `generated/biyomon.png` (1244 x 1264); split 4 x 4, nearest-neighbor resized to 177 x 180 frames. |
| Tentomon | Fenrir | https://static.wixstatic.com/media/4f6f87_2331b6fb59364eb68182b41f95973a2f~mv2.gif | `source/tentomon.gif` | 1 | 30 x 28 | Generated atlas `generated/tentomon.png` (1265 x 1244); split 4 x 4, nearest-neighbor resized to 180 x 177 frames. |
| Palmon | Fenrir | https://static.wixstatic.com/media/4f6f87_28156fdcb5c34ac78315b3f344d6c74c~mv2.gif | `source/palmon.gif` | 1 | 28 x 39 | Generated atlas `generated/palmon.png` (1064 x 1479); split 4 x 4, nearest-neighbor resized to 129 x 180 frames. |
| Gomamon | Fenrir | https://static.wixstatic.com/media/4f6f87_30bd50064cb24e6bad0f9328436071f9~mv2.gif | `source/gomamon.gif` | 1 | 29 x 31 | Generated atlas `generated/gomamon.png` (1214 x 1295); split 4 x 4, nearest-neighbor resized to 169 x 180 frames. |
| Tailmon | Fenrir | https://static.wixstatic.com/media/4f6f87_35f3e0d8e0864e90871d13e7a12d85b5~mv2.gif | `source/tailmon.gif` | 1 | 43 x 36 | Generated atlas `generated/tailmon.png` (1247 x 1261); split 4 x 4, nearest-neighbor resized to 178 x 180 frames. |

## Archive contents

`digimon-adventure.zip` contains exactly `manifest.json` and eight root-level PNG sheets: `agumon.png`, `gabumon.png`, `greymon.png`, `biyomon.png`, `tentomon.png`, `palmon.png`, `gomamon.png`, and `tailmon.png`. The archive contains no source files or extra metadata.
