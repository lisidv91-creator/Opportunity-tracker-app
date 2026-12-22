import cairocffi as cairo
import math, os

NAVY = (0x1b/255, 0x36/255, 0x5f/255)
WHITE = (1, 1, 1)

def rounded_rect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi/2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi/2)
    ctx.arc(x + r, y + h - r, r, math.pi/2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 1.5*math.pi)
    ctx.close_path()

def draw(size, maskable=False, transparent_bg=False):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    ctx = cairo.Context(surf)
    s = size
    # background
    if not transparent_bg:
        if maskable:
            ctx.set_source_rgb(*NAVY)
            ctx.rectangle(0, 0, s, s)
            ctx.fill()
        else:
            ctx.set_source_rgb(*NAVY)
            rounded_rect(ctx, 0, 0, s, s, s*0.22)
            ctx.fill()
    inset = s*0.30 if maskable else s*0.20  # safe area for maskable
    cx, cy = s/2, s/2
    R = (s/2 - inset)
    # ring
    ctx.set_source_rgb(*WHITE)
    ctx.set_line_width(s*0.055)
    ctx.arc(cx, cy, R, 0, 2*math.pi)
    ctx.stroke()
    # checkmark
    ctx.set_line_width(s*0.07)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.move_to(cx - R*0.42, cy + R*0.02)
    ctx.line_to(cx - R*0.08, cy + R*0.38)
    ctx.line_to(cx + R*0.48, cy - R*0.38)
    ctx.stroke()
    return surf

os.makedirs("icons", exist_ok=True)
draw(192).write_to_png("icons/icon-192.png")
draw(512).write_to_png("icons/icon-512.png")
draw(512, maskable=True).write_to_png("icons/icon-512-maskable.png")
draw(180).write_to_png("icons/apple-touch-icon.png")
draw(32).write_to_png("icons/favicon-32.png")
print("icons written:", os.listdir("icons"))
