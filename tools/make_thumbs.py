import os
from PIL import Image, ImageOps

SRC = r"C:\Users\lijin\lianliankan-web\sucai"
OUT = os.path.join(SRC, "thumbs")
SIZE = 256


def is_image(name: str) -> bool:
    low = name.lower()
    return low.endswith((".png", ".jpg", ".jpeg", ".webp"))


def main() -> int:
    os.makedirs(OUT, exist_ok=True)

    made = 0
    for name in os.listdir(SRC):
        if name == "thumbs":
            continue
        if not is_image(name):
            continue

        in_path = os.path.join(SRC, name)
        out_path = os.path.join(OUT, name)

        try:
            im = Image.open(in_path)
            im = im.convert("RGBA")

            fitted = ImageOps.contain(im, (SIZE, SIZE), method=Image.LANCZOS)
            canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
            x = (SIZE - fitted.width) // 2
            y = (SIZE - fitted.height) // 2
            canvas.paste(fitted, (x, y))

            canvas.save(out_path, format="PNG", optimize=True)
            made += 1
            print(f"thumb {name} -> {out_path}")
        except Exception as e:
            print(f"ERR {name}: {e}")

    print(f"done: {made} thumbs in {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
