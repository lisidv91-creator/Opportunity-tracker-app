import cairocffi as cairo
import math, os

SIGN = (0xff/255, 0xcb/255, 0x1f/255)   # wayfinding yellow
INK = (0x14/255, 0x20/255, 0x2b/255)

def rounded_rect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi/2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi/2)
    ctx.arc(x + r, y + h - r, r, math.pi/2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 1.5*math.pi)
    ctx.close_path()

def draw(size, maskable=False):
    """A yellow direction sign with an arrow pointing up and away."""
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    ctx = cairo.Context(surf)
    s = size
    ctx.set_source_rgb(*SIGN)
    if maskable: ctx.rectangle(0, 0, s, s)
    else: rounded_rect(ctx, 0, 0, s, s, s*0.16)
    ctx.fill()
    a, b = (0.34, 0.66) if maskable else (0.28, 0.72)
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(s*(0.085 if maskable else 0.115))
    ctx.set_line_join(cairo.LINE_JOIN_MITER)
    ctx.move_to(s*a, s*b); ctx.line_to(s*b, s*a); ctx.stroke()
    ctx.move_to(s*(a+0.06), s*a); ctx.line_to(s*b, s*a); ctx.line_to(s*b, s*(b-0.06)); ctx.stroke()
    return surf

os.makedirs("icons", exist_ok=True)
draw(192).write_to_png("icons/icon-192.png")
draw(512).write_to_png("icons/icon-512.png")
draw(512, maskable=True).write_to_png("icons/icon-512-maskable.png")
draw(180).write_to_png("icons/apple-touch-icon.png")
draw(32).write_to_png("icons/favicon-32.png")
print("icons written:", os.listdir("icons"))
