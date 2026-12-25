"""What every painted map needs: noise, warm colour ramps, a ground painted as light + ramp and quantised with an ordered
dither, soft organic shapes from a tile layout, blue dusk shadows, and helpers for placing sprites with depth.

The method follows the Polish game's scripts/art/mapkit.py (light first, then a short ramp); the palette is our own:
October dusk, where the darkest step of every ground ramp leans ink blue, so shade reads as blue evening air.
Everything takes the builder's seeded generator, so a map rebuilds pixel for pixel.
"""
import math

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

T = 16  # art pixels per tile
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47


def ramp(*hexes):
    return np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in hexes], float)


# Dark to light. Ground ramps start in blue shadow and end in low warm sun.
RAMPS = {
    "meadow": ramp("1f2438", "2a3139", "3a4236", "4f5837", "686c3b", "857f42", "a1914b", "bca45c", "d4b871"),
    "moss": ramp("1a2236", "223034", "2c3f36", "3a503a", "4e6440", "667a48", "829052"),
    "earth": ramp("221d2e", "352a33", "4c3a3a", "644c42", "7c5f4a", "967453", "b08b60", "c8a271"),
    "bank": ramp("1a1626", "2a2030", "3d2d35", "54403e", "6c5446"),
    "water": ramp("141c34", "1a2a48", "22405e", "2e5874", "3f7186", "5a8e96", "86b0aa", "c4d8c6"),
    "glow": ramp("6e5a62", "a87e70", "d8a47e", "f1cf9c", "f7e2bc"),  # the evening sky caught in the water
    "leaf": ramp("5a1f1a", "8a3420", "b8542a", "d8823a", "f0a848"),
    "gold": ramp("5a3c1a", "8a6024", "b88a30", "d8b048", "f0d070"),
    "stone": ramp("262c34", "3a424a", "4f5a5e", "6c787a", "93a09a", "bcc4b4"),
}
SHADOW_RGB = np.array([28, 34, 56])  # dusk shadow: ink blue, never black


def value_noise(h, w, cell, rng):
    gh, gw = max(1, round(h / cell)), max(1, round(w / cell))
    g = rng.random((gh + 1, gw + 1))
    y = np.linspace(0, gh, h, endpoint=False)
    x = np.linspace(0, gw, w, endpoint=False)
    yi, xi = y.astype(int), x.astype(int)
    fy, fx = y - yi, x - xi
    fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
    a, b = g[yi][:, xi], g[yi][:, xi + 1]
    c, d = g[yi + 1][:, xi], g[yi + 1][:, xi + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(h, w, cell, rng, octaves=3):
    total, amp, out = 0.0, 1.0, np.zeros((h, w))
    for _ in range(octaves):
        out += amp * value_noise(h, w, max(cell, 1), rng)
        total += amp
        amp *= 0.5
        cell /= 2
    return out / total


class Layout:
    """An ASCII layout: one character per tile."""

    def __init__(self, rows):
        rows = [r for r in rows if r]
        self.GH, self.GW = len(rows), len(rows[0])
        assert all(len(r) == self.GW for r in rows), "every layout row must be the same length"
        self.grid = np.array([list(r) for r in rows])
        self.H, self.W = self.GH * T, self.GW * T
        self.yy, self.xx = np.mgrid[0:self.H, 0:self.W]
        self.dither = BAYER[self.yy % 4, self.xx % 4]

    def cells(self, chars):
        return np.isin(self.grid, list(chars))

    def where(self, ch):
        return [(int(x), int(y)) for y, x in np.argwhere(self.grid == ch)]

    def up(self, mask):
        return np.kron(mask.astype(float), np.ones((T, T)))

    def soft(self, mask, sigma, warp, rng, cell=9):
        """A tile mask turned into an organic shape: blurred, its edge pushed about by noise."""
        pad = np.pad(self.up(mask), T * 2, mode="edge")
        f = ndi.gaussian_filter(pad, sigma)[T * 2:-T * 2, T * 2:-T * 2]
        return f + (fbm(self.H, self.W, cell, rng, 3) - 0.5) * warp


class Ground:
    """A painted ground: light (0..1) and a ramp name per pixel, turned into colour with an ordered dither."""

    def __init__(self, L):
        self.L = L
        self.light = np.zeros((L.H, L.W))
        self.kind = np.full((L.H, L.W), "meadow", dtype=object)

    def region(self, mask, light, kind):
        self.light[mask] = light[mask] if isinstance(light, np.ndarray) else light
        self.kind[mask] = kind

    def dot(self, x, y, light, kind):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.L.W and 0 <= y < self.L.H:
            self.light[y, x] = float(np.clip(light, 0.02, 0.98))
            self.kind[y, x] = kind

    def rgb(self, dither=0.55):
        out = np.zeros((self.L.H, self.L.W, 3), np.uint8)
        d = self.L.dither * dither
        for name, cols in RAMPS.items():
            sel = self.kind == name
            if sel.any():
                step = np.clip(np.round(self.light * (len(cols) - 1) + d), 0, len(cols) - 1).astype(int)
                out[sel] = cols[step[sel]]
        return out


def darken(L, img, amount, strength=0.62):
    """Pulls the picture towards the dusk shadow colour in five dithered steps."""
    k = 1 - np.round(np.clip(amount, 0, 1) * 5 + L.dither * 0.8) / 5 * strength
    img[..., :3] = (img[..., :3] * k[..., None] + SHADOW_RGB * (1 - k[..., None])).astype(np.uint8)


def oval_shadow(L, items, sizes):
    """Contact shadows under everything that stands: hard-stepped ovals, a little down and to the right."""
    shadow = np.zeros((L.H, L.W))
    for name, x, y in items:
        rx = sizes[name]
        if rx <= 0:
            continue
        ry, cx, cy = max(2.0, rx * 0.4), x + rx * 0.25, y - 1
        ys = slice(max(0, int(cy - ry) - 1), min(L.H, int(cy + ry) + 2))
        xs = slice(max(0, int(cx - rx) - 1), min(L.W, int(cx + rx) + 2))
        d = ((L.xx[ys, xs] - cx) / rx) ** 2 + ((L.yy[ys, xs] - cy) / ry) ** 2
        shadow[ys, xs] = np.maximum(shadow[ys, xs], np.clip(1.3 - d, 0, 1) * 0.75)
    return shadow


def sway(img, phase, amp, start=0.15):
    """Leans a sprite by whole pixels, more towards the top: wind without blurred pixels."""
    h = img.shape[0]
    out = np.zeros_like(img)
    for y in range(h):
        k = max(0.0, (h - 1 - y) / h - start)
        s = int(round(amp * k ** 1.3 * math.sin(phase + k * 1.4)))
        if s > 0:
            out[y, s:] = img[y, :-s]
        elif s < 0:
            out[y, :s] = img[y, -s:]
        else:
            out[y] = img[y]
    return out


def composite(base, sprite, x, y):
    """Pastes an RGBA sprite (numpy) with its bottom centre at (x, y)."""
    h, w = sprite.shape[:2]
    x0, y0 = int(round(x - w / 2)), int(round(y - h))
    X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(base.shape[1], x0 + w), min(base.shape[0], y0 + h)
    if X0 >= X1 or Y0 >= Y1:
        return
    s = sprite[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
    m = s[..., 3] > 0
    base[Y0:Y1, X0:X1][m] = s[..., :3][m]


def np_rgba(im):
    return np.array(im.convert("RGBA"))


def save_scaled(img, path, k=3):
    Image.fromarray(img).resize((img.shape[1] * k, img.shape[0] * k), Image.NEAREST).save(path)
