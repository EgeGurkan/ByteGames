"""
Zero-dependency pure-Python PNG icon & splash generator for Byte Games (5-in-1 All-in-One Game Hub).
Generates:
- assets/icon.png (1024x1024)
- assets/icon-foreground.png (1024x1024)
- assets/icon-background.png (1024x1024)
- assets/splash.png (2732x2732)
- assets/icon-512.png (512x512)
- assets/icon-192.png (192x192)
"""
import os
import struct
import zlib

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
os.makedirs(OUT_DIR, exist_ok=True)


def write_png(path, width, height, rows_rgba):
    def chunk(tag, data):
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    raw = b"".join(b"\x00" + row for row in rows_rgba)
    idat = zlib.compress(raw, 6)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", idat))
        f.write(chunk(b"IEND", b""))


class Canvas:
    def __init__(self, w, h, bg=(0, 0, 0, 0)):
        self.w = w
        self.h = h
        pixel = bytes(bg)
        self.buf = [bytearray(pixel * w) for _ in range(h)]

    def fill_rounded_rect(self, x0, y0, x1, y1, r, color):
        x0, y0, x1, y1, r = int(x0), int(y0), int(x1), int(y1), int(r)
        cr, cg, cb, ca = color
        px_bytes = bytes((cr, cg, cb, ca))
        r2 = r * r
        for y in range(max(0, y0), min(self.h, y1)):
            row = self.buf[y]
            dy = 0
            if y < y0 + r:
                dy = (y0 + r) - y
            elif y >= y1 - r:
                dy = y - (y1 - r - 1)

            if dy == 0:
                xs, xe = max(0, x0), min(self.w, x1)
                if xs < xe:
                    row[xs * 4 : xe * 4] = px_bytes * (xe - xs)
            else:
                dx_max = int((max(0, r2 - dy * dy)) ** 0.5)
                xs = max(0, (x0 + r) - dx_max)
                xe = min(self.w, (x1 - r) + dx_max)
                if xs < xe:
                    row[xs * 4 : xe * 4] = px_bytes * (xe - xs)

    def fill_circle(self, cx, cy, r, color):
        self.fill_rounded_rect(cx - r, cy - r, cx + r, cy + r, r, color)

    def fill_diamond(self, cx, cy, rx, ry, color):
        cx, cy, rx, ry = int(cx), int(cy), int(rx), int(ry)
        px_bytes = bytes(color)
        for y in range(max(0, cy - ry), min(self.h, cy + ry)):
            row = self.buf[y]
            frac = 1.0 - abs(y - cy) / max(1, ry)
            hw = int(rx * frac)
            xs, xe = max(0, cx - hw), min(self.w, cx + hw)
            if xs < xe:
                row[xs * 4 : xe * 4] = px_bytes * (xe - xs)

    def fill_triangle_right(self, x0, y0, x1, ym, y1, color):
        x0, y0, x1, ym, y1 = int(x0), int(y0), int(x1), int(ym), int(y1)
        px_bytes = bytes(color)
        for y in range(max(0, y0), min(self.h, y1)):
            row = self.buf[y]
            if y <= ym:
                frac = (y - y0) / max(1, ym - y0)
            else:
                frac = (y1 - y) / max(1, y1 - ym)
            xe = min(self.w, int(x0 + (x1 - x0) * frac))
            xs = max(0, x0)
            if xs < xe:
                row[xs * 4 : xe * 4] = px_bytes * (xe - xs)

    def draw_bitmap_text(self, cx, cy, text, scale, color):
        GLYPHS = {
            "2": ["01110", "10001", "00010", "00100", "01000", "11111"],
            "0": ["01110", "10001", "10001", "10001", "10001", "01110"],
            "4": ["00010", "00110", "01010", "11111", "00010", "00010"],
            "8": ["01110", "10001", "01110", "10001", "10001", "01110"],
            "9": ["01110", "10001", "01111", "00001", "00010", "01100"],
            "1": ["00100", "01100", "00100", "00100", "00100", "01110"],
        }
        gw, gh, gap = 5, 6, 1
        total_w = (len(text) * gw + (len(text) - 1) * gap) * scale
        total_h = gh * scale
        start_x = int(cx - total_w // 2)
        start_y = int(cy - total_h // 2)
        r = max(1, scale // 4)
        for idx, ch in enumerate(text):
            g = GLYPHS.get(ch)
            if not g:
                continue
            ox = start_x + idx * (gw + gap) * scale
            for ry, line in enumerate(g):
                for rx, bit in enumerate(line):
                    if bit == "1":
                        bx = ox + rx * scale
                        by = start_y + ry * scale
                        self.fill_rounded_rect(bx, by, bx + scale, by + scale, r, color)

    def save(self, path):
        write_png(path, self.w, self.h, self.buf)


def build_emblem_canvas(size, include_bg=True, safe_scale=1.0):
    c = Canvas(size, size, (0, 0, 0, 0))
    if include_bg:
        pad = int(size * 0.025)
        c.fill_rounded_rect(pad, pad, size - pad, size - pad, int(size * 0.22), (22, 27, 42, 255))

    cx, cy = size // 2, size // 2
    q_size = int(size * 0.32 * safe_scale)
    q_gap = int(size * 0.032 * safe_scale)
    q_rad = int(q_size * 0.22)

    # 1. Top-Left: 2048 (Warm Amber/Orange)
    tl_x0, tl_y0 = cx - q_gap - q_size, cy - q_gap - q_size
    tl_x1, tl_y1 = cx - q_gap, cy - q_gap
    c.fill_rounded_rect(tl_x0, tl_y0, tl_x1, tl_y1, q_rad, (235, 134, 42, 255))
    c.draw_bitmap_text(
        (tl_x0 + tl_x1) // 2 - int(q_size * 0.04),
        (tl_y0 + tl_y1) // 2 - int(q_size * 0.04),
        "2048",
        max(2, int(q_size * 0.036)),
        (255, 255, 255, 255),
    )

    # 2. Top-Right: Solitaire (Coral Red + Playing Card + Diamond)
    tr_x0, tr_y0 = cx + q_gap, cy - q_gap - q_size
    tr_x1, tr_y1 = cx + q_gap + q_size, cy - q_gap
    c.fill_rounded_rect(tr_x0, tr_y0, tr_x1, tr_y1, q_rad, (232, 96, 96, 255))
    ccx, ccy = (tr_x0 + tr_x1) // 2 + int(q_size * 0.04), (tr_y0 + tr_y1) // 2 - int(q_size * 0.04)
    cw, ch = int(q_size * 0.40), int(q_size * 0.56)
    c.fill_rounded_rect(ccx - cw // 2, ccy - ch // 2, ccx + cw // 2, ccy + ch // 2, int(cw * 0.18), (255, 255, 255, 255))
    c.fill_diamond(ccx, ccy, int(cw * 0.28), int(ch * 0.24), (232, 96, 96, 255))

    # 3. Bottom-Left: Minesweeper (Classic Blue + White Flag)
    bl_x0, bl_y0 = cx - q_gap - q_size, cy + q_gap
    bl_x1, bl_y1 = cx - q_gap, cy + q_gap + q_size
    c.fill_rounded_rect(bl_x0, bl_y0, bl_x1, bl_y1, q_rad, (104, 138, 196, 255))
    fcx, fcy = (bl_x0 + bl_x1) // 2 - int(q_size * 0.04), (bl_y0 + bl_y1) // 2 + int(q_size * 0.04)
    pole_x = fcx - int(q_size * 0.13)
    pole_top = fcy - int(q_size * 0.25)
    pole_bot = fcy + int(q_size * 0.25)
    pw = max(2, int(q_size * 0.055))
    c.fill_rounded_rect(pole_x, pole_top, pole_x + pw, pole_bot, pw // 2, (255, 255, 255, 255))
    c.fill_triangle_right(
        pole_x + pw,
        pole_top + int(q_size * 0.01),
        fcx + int(q_size * 0.22),
        pole_top + int(q_size * 0.145),
        pole_top + int(q_size * 0.28),
        (255, 255, 255, 255),
    )

    # 4. Bottom-Right: Sudoku (Emerald Green + 2x2 Number Circles shifted clear of center badge)
    br_x0, br_y0 = cx + q_gap, cy + q_gap
    br_x1, br_y1 = cx + q_gap + q_size, cy + q_gap + q_size
    c.fill_rounded_rect(br_x0, br_y0, br_x1, br_y1, q_rad, (68, 174, 108, 255))
    scx, scy = (br_x0 + br_x1) // 2 + int(q_size * 0.055), (br_y0 + br_y1) // 2 + int(q_size * 0.055)
    cr = int(q_size * 0.13)
    off = int(q_size * 0.16)
    for dx, dy, txt, col in [
        (-off, -off, "", (115, 200, 148, 255)),
        (off, -off, "9", (255, 255, 255, 255)),
        (-off, off, "1", (255, 255, 255, 255)),
        (off, off, "", (115, 200, 148, 255)),
    ]:
        c.fill_circle(scx + dx, scy + dy, cr, col)
        if txt:
            c.draw_bitmap_text(scx + dx, scy + dy, txt, max(1, int(cr * 0.22)), (45, 138, 82, 255))

    # 5. Center Overlay: 1010! Polyomino Core Badge
    c_size = int(size * 0.25 * safe_scale)
    c_rad = int(c_size * 0.26)
    border = max(2, int(c_size * 0.038))
    c_x0, c_y0 = cx - c_size // 2, cy - c_size // 2
    c_x1, c_y1 = cx + c_size // 2, cy + c_size // 2
    c.fill_rounded_rect(c_x0 - border, c_y0 - border, c_x1 + border, c_y1 + border, c_rad + border, (255, 255, 255, 255))
    c.fill_rounded_rect(c_x0, c_y0, c_x1, c_y1, c_rad, (30, 36, 54, 255))

    palette = [
        [(247, 201, 72, 255), (240, 147, 73, 255), (65, 55, 78, 255)],
        [(84, 183, 224, 255), (143, 209, 79, 255), (235, 108, 139, 255)],
        [(121, 134, 203, 255), (78, 205, 196, 255), (247, 201, 72, 255)],
    ]
    inner_pad = int(c_size * 0.18)
    grid_span = c_size - 2 * inner_pad
    cell_gap = int(c_size * 0.04)
    cell_w = (grid_span - 2 * cell_gap) // 3
    for r in range(3):
        for col_i in range(3):
            bx0 = c_x0 + inner_pad + col_i * (cell_w + cell_gap)
            by0 = c_y0 + inner_pad + r * (cell_w + cell_gap)
            c.fill_rounded_rect(bx0, by0, bx0 + cell_w, by0 + cell_w, max(2, int(cell_w * 0.22)), palette[r][col_i])

    return c


def main():
    print("Generating Byte Games PNG assets...")
    icon_1024 = build_emblem_canvas(1024, include_bg=True, safe_scale=1.0)
    icon_1024.save(os.path.join(OUT_DIR, "icon.png"))
    icon_1024.save(os.path.join(OUT_DIR, "icon-only.png"))
    build_emblem_canvas(512, include_bg=True, safe_scale=1.0).save(os.path.join(OUT_DIR, "icon-512.png"))
    build_emblem_canvas(192, include_bg=True, safe_scale=1.0).save(os.path.join(OUT_DIR, "icon-192.png"))
    build_emblem_canvas(1024, include_bg=False, safe_scale=0.72).save(os.path.join(OUT_DIR, "icon-foreground.png"))

    bg = Canvas(1024, 1024, (22, 27, 42, 255))
    bg.save(os.path.join(OUT_DIR, "icon-background.png"))

    # Splash screen (2732x2732 required by @capacitor/assets)
    splash = Canvas(2732, 2732, (22, 27, 42, 255))
    emblem = build_emblem_canvas(680, include_bg=False, safe_scale=0.95)
    ox, oy = (2732 - 680) // 2, (2732 - 680) // 2
    for y in range(680):
        src_row = emblem.buf[y]
        dst_row = splash.buf[oy + y]
        for x in range(680):
            if src_row[x * 4 + 3] > 0:
                dst_row[(ox + x) * 4 : (ox + x + 1) * 4] = src_row[x * 4 : (x + 1) * 4]
    splash.save(os.path.join(OUT_DIR, "splash.png"))
    splash.save(os.path.join(OUT_DIR, "splash-dark.png"))
    print("All Byte Games PNG assets generated in:", OUT_DIR)


if __name__ == "__main__":
    main()
