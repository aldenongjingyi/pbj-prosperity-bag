# AI Golden Prosperity Bag

A Pavilion Bukit Jalil Chinese New Year kiosk prototype based on the supplied campaign artwork. The standalone Django app follows the deployed MakanClaw pattern in the companion `indoorcms-sunwaymalls/makanclaw` app. Django renders the game and passes mall, kiosk and campaign configuration to the browser. The kiosk reserves inventory through the draw endpoint. A signed-in member of the event team records the manual handover through a separate staff view.

## Run locally

```sh
uv venv --python 3.12
uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver 127.0.0.1:8765
```

Open <http://127.0.0.1:8765/>. Tap the bag, choose Coins or Ang Pao, and use a test Malaysian mobile number. The keypad masks every digit and provides the +60 prefix. The kiosk clears abandoned entries after 60 seconds and returns to the welcome screen 20 seconds after a successful draw.

## Voucher desk

Open <http://127.0.0.1:8765/staff/> on a staff device. For this workspace, the local desk account details are in the owner-only file `.preview-staff`. For a new database, use `.venv/bin/python manage.py createsuperuser` and assign staff the `view_voucherdraw` and `change_voucherdraw` permissions in Django admin.

Look up the same number, check the shopper controls it, and confirm handover once. The desk records the staff account and time. A second lookup shows the collection status. Staff should see a successful confirmation before releasing the voucher. The app stores a keyed digest of each normalized number for exact lookup. Keep the same secret for the campaign as changing it breaks lookup and repeat-entry checks.

## Campaign scope

The campaign runs 9 January through 14 February 2027 inclusive in Malaysia. The local debug campaign `cny-demo` bypasses those dates for testing. Its RM 10 and RM 20 amounts and inventory are samples. The one-draw rule applies per mobile number per campaign. Staff verify ownership manually. No SMS or Ascentis issuance takes place.

This is a standalone prototype. The screen vendor handles device lockdown. For a live run, confirm the manual handover process, approved prize quantities and amounts, and deployment details. Set `FORTUNE_DEBUG=0`, a persistent private `FORTUNE_SECRET_KEY` and `FORTUNE_ALLOWED_HOSTS` for a deployed instance.

## Artwork

Generated with the built-in image generation tool. The game uses `fortune/static/fortune/prosperity-bag.webp` and `fortune/static/fortune/bag-burst.webp`.

**Prosperity bag prompt**

> Use case stylized-concept. Generate a single widescreen 3:2 key artwork for an interactive Lunar New Year prize draw website, inspired by vintage Hong Kong gold-foil red envelopes and premium studio product photography. In the exact center place a large three-dimensional cinched scarlet silk prosperity bag, ornate embroidered chrysanthemums in muted gold, braided golden drawstring and tassels, round gold medallion with the single Chinese glyph 福. The entire bag is visible with generous breathing space and takes up about 45% of image width and 72% height. On a dark oxblood seamless backdrop, luminous concentric thin gold arcs around and behind the bag, a few floating golden flecks, restrained cloud tracery, theatrical warm backlight and a little soft gold reflection on the floor. Delicate plum blossom branches at the very outer top left and bottom right corners. Luxurious, richly detailed, dramatic, sharp focal point. No other text, no lettering, no QR code, no interface, no frames, no ticket, no watermark.

**Bag burst prompt**

> Create portrait 4:5 image game panel art for the second stage of a Chinese New Year fortune draw. Visually follow the preceding generated red silk prosperity bag artwork and original reference's second panel. Open scarlet silk drawstring pouch with fine gold embroidery and small gold 福 medallion, positioned in the lower center, bursting upwards with multiple gleaming traditional Chinese gold coins with square holes and small red Ang Pao on both sides. Warm brilliant golden radiant streaks behind the burst on a deep oxblood and red vignette. Premium gold foil studio product art in saturated red and luminous gold. Full scene with no cut-off objects. Design breathing room below the pouch for HTML game buttons. Artwork only, no UI, no typography except 福 on the bag, no logos, no watermark.

**Festival backdrop prompt** (`fortune/static/fortune/festival.webp`)

> Landscape 16:9 edge-to-edge BACKGROUND art only for a premium Lunar New Year interactive campaign in a mall. Vivid yet refined photorealistic cinematic 3D art direction. Rich dark garnet-red silk matte background with warm red glow in the middle, dark oxblood edges, soft gold sparks suspended. The center 65 percent is COMPLETELY EMPTY dark red negative space from top to bottom to place a game object later. Frame ONLY THE EXTREME LEFT AND RIGHT EDGES with elegant sculptural twisting branches of flowering pink and ruby plum blossoms emerging from both upper corners, one traditional glowing red silk Chinese lantern with gold ribs and dangling golden tassel hanging at each far side near the corners at different heights. A few tiny floating gold flakes around the sides. Along the bottom 9 percent only, graceful undulating red silk waves with glimmering fine bright gold edging and some red and pink peonies nestled into the extreme bottom left and bottom right corners. Luxurious festive glow. No central objects. No border, no emblems or medallions, no icons, absolutely no typography or characters, no words, no numbers, no UI, no bag, no coins, no panels. High detail, rich, saturated, extremely sharp.

## Shareable GitHub Pages demo

Run `.venv/bin/python build_preview.py` after editing the game and commit the generated `docs/` files. GitHub Pages publishes `main:/docs`. The published preview accepts only the on-screen sample number and plays through a sample voucher reveal in the browser. The staff CMS, campaign inventory and live collection run in Django.
