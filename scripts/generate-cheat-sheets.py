"""Build all three local editions of each SolvePlot SAT guide.
Install npm dependencies and Poppler (pdftoppm on PATH), then run:
python -m pip install reportlab==4.4.10 fonttools==4.69.1 brotli==1.2.0 pillow==13.0.0 pypdf==6.21.4 matplotlib==3.10.7
python scripts/generate-cheat-sheets.py
"""

from io import BytesIO
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from fontTools.ttLib import TTFont as Font
from fontTools.varLib.instancer import instantiateVariableFont
from matplotlib.font_manager import FontProperties
from matplotlib.mathtext import MathTextParser
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab import rl_config
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/cheat-sheets"
DATA = ROOT / "src/components/study/library-guides.json"
W, H = 612, 792
INK, TEXT, MUTED, WHITE = "#131D2F", "#212B37", "#435169", "#FFFFFF"
BLUE, HAIR, FROST = "#1366BE", "#68AFE6", "#E7F5FF"
TEAL, RED, GOLD, PLUM = "#00765E", "#BA3D28", "#FFD75C", "#723C9F"
MATH = MathTextParser("path")
ART = ROOT / "scripts/cheat-sheet-assets"


def fonts():
    """Instance the same OFL fonts shipped in the app."""
    hand = Font(ROOT / "node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2")
    hand.flavor = None
    hand.recalcTimestamp = False
    buf = BytesIO()
    hand.save(buf)
    buf.seek(0)
    pdfmetrics.registerFont(TTFont("Hand", buf))
    for name, family, weight, subset in [
        ("Text", "inter", 430, "latin"),
        ("Strong", "inter", 650, "latin"),
        ("Greek", "inter", 500, "greek"),
    ]:
        path = (
            ROOT
            / f"node_modules/@fontsource-variable/{family}/files/{family}-{subset}-wght-normal.woff2"
        )
        font = instantiateVariableFont(Font(path), {"wght": weight})
        font.flavor = None
        font.recalcTimestamp = False
        font["name"].setName(f"{family}-{name}", 6, 3, 1, 0x409)
        buf = BytesIO()
        font.save(buf)
        buf.seek(0)
        pdfmetrics.registerFont(TTFont(name, buf))
    pdfmetrics.registerFont(
        TTFont("Symbolic", str(ROOT / "node_modules/katex/dist/fonts/KaTeX_Main-Regular.ttf"))
    )


def pieces(text, family):
    """Use Greek and KaTeX fallbacks for mathematical characters."""
    style, start = family, 0
    for i, char in enumerate(text):
        font = next(
            (
                f
                for f in (family, "Greek", "Symbolic")
                if ord(char) in pdfmetrics.getFont(f).face.charToGlyph
            ),
            None,
        )
        if font is None:
            raise ValueError(f"Missing glyph {char} in {text}")
        if style != font:
            if i > start:
                yield style, text[start:i]
            style, start = font, i
    if start < len(text):
        yield style, text[start:]


def width(text, size, font):
    return sum(pdfmetrics.stringWidth(t, f, size) for f, t in pieces(text, font))


class Page:
    """Points measured from the top-left. Labels use baseline coordinates."""

    def __init__(self, pdf, guide):
        self.pdf, self.guide = pdf, guide
        self.topic = guide["id"]
        pdf.setLineCap(1)
        pdf.setLineJoin(1)

    def label(self, x, y, text, size=10, font="Text", color=TEXT, align="left", limit=None):
        length = width(text, size, font)
        if limit is not None and length > limit + 0.1:
            raise ValueError(f"{self.guide['id']} overflow {length:.1f}>{limit} in {text}")
        x -= {"left": 0, "center": 0.5, "right": 1}[align] * length
        if x < 1 or x + length >= W or not size < y < H - 1:
            raise ValueError(f"Outside page: {text}")
        self.pdf.setFillColor(HexColor(color))
        for f, t in pieces(text, font):
            self.pdf.setFont(f, size)
            self.pdf.drawString(x, H - y, t)
            x += pdfmetrics.stringWidth(t, f, size)
        return x

    def para(self, x, y, text, max_width, size=10.2, leading=14, color=TEXT, font="Text"):
        line = ""
        for word in text.split(" "):
            candidate = (line + " " + word).strip()
            if line and width(candidate, size, font) > max_width:
                self.label(x, y, line, size, font, color, limit=max_width)
                line = word
                y += leading
            else:
                line = candidate
        self.label(x, y, line, size, font, color, limit=max_width)
        return y

    def rect(self, x, y, w, h, color, r=0):
        self.pdf.setFillColor(HexColor(color))
        self.pdf.roundRect(x, H - y - h, w, h, r, stroke=0, fill=1)

    def dot(self, x, y, r, color):
        self.pdf.setFillColor(HexColor(color))
        self.pdf.circle(x, H - y, r, stroke=0, fill=1)

    def rule(self, x, y, x2, y2, color=HAIR, thickness=0.7):
        self.pdf.setStrokeColor(HexColor(color))
        self.pdf.setLineWidth(thickness)
        self.pdf.line(x, H - y, x2, H - y2)

    def curve(self, x1, y1, x2, y2, x3, y3, x4, y4, color, thickness=1.8):
        self.pdf.setStrokeColor(HexColor(color))
        self.pdf.setLineWidth(thickness)
        self.pdf.bezier(x1, H - y1, x2, H - y2, x3, H - y3, x4, H - y4)


    def math(self, x, y, tex, size=14, color=INK, align="center", limit=None):
        """Typeset a LaTeX expression at a visual midpoint, retaining selectable glyphs."""
        font = FontProperties(size=size, math_fontfamily="stix")
        box = MATH.parse("$" + tex + "$", dpi=72, prop=font)
        if limit and box.width > limit:
            raise ValueError(f"Expression width {box.width} > {limit} for {tex}")
        x -= {"left": 0, "center": .5, "right": 1}[align] * box.width
        assert x > 0 and x + box.width < W and 0 < y < H, tex
        base = H - y - (box.height / 2 - box.depth)
        self.pdf.setFillColor(HexColor(color))
        for face, pt, code, dx, dy in box.glyphs:
            name = "Math-" + Path(face.fname).stem
            if name not in pdfmetrics.getRegisteredFontNames():
                pdfmetrics.registerFont(TTFont(name, face.fname))
            assert code in pdfmetrics.getFont(name).face.charToGlyph, (code, name)
            self.pdf.setFont(name, pt)
            self.pdf.drawString(x + dx, base + dy, chr(code))
        for dx, dy, w, h in box.rects:
            self.pdf.rect(x + dx, base + dy, w, h, fill=1, stroke=0)

    def arrow(self, x, y, x2, y2, color=BLUE, bend=0):
        """Freehand annotation with the arrowhead tangent to the curve."""
        dx, dy = x2 - x, y2 - y
        length = (dx * dx + dy * dy) ** .5
        ax, ay = x + dx * .68 - dy * bend / length, y + dy * .68 + dx * bend / length
        self.curve(x, y, ax - dx * .35, ay - dy * .35, ax, ay, x2, y2, color, 1.35)
        a, b = x2 - ax, y2 - ay
        factor = 5 / (a * a + b * b) ** .5
        for s in (.6, -.6):
            self.rule(x2, y2, x2 - (a + b*s)*factor, y2 - (b - a*s)*factor, color, 1.35)

    def buddy(self, x, y, w, tilt, surprise=False):
        p = self.pdf
        p.saveState()
        p.translate(x, H - y)
        p.rotate(tilt)
        p.scale(w / 64, w / 64)
        p.translate(-32, -H + 32)
        navy = "#123859"
        self.rect(3, 7, 58, 58, "#3A99D3", 19)
        self.rect(3, 3, 58, 58, "#94D9FF", 19)
        self.curve(21, 27, 28, 9, 32, 6, 41, 24, navy, 3.3)
        self.rule(14, 25, 48, 23, navy, 3.3)
        self.rule(10, 34, 55, 34, navy, 2.5)
        for a in [21, 43]:
            self.dot(a, 34, 10.3, navy)
            self.dot(a, 34, 7.8, WHITE)
            self.dot(a + 1.8, 33, 4 if surprise else 3.3, navy)
            self.dot(a + 2.4, 31.5, 1, WHITE)
        if surprise:
            self.dot(32, 49, 3, navy)
            for off in range(3):
                self.rule(48+5*off, 12+off*3, 48+9*off, -3+off*5, RED, 3)
        else:
            self.curve(27, 47, 31, 52, 33, 52, 37, 47, navy, 2.4)
            for a, b in [(63, 6), (73, 18)]:
                self.rule(a-5, b, a+5, b, "#F2A420", 2.7)
                self.rule(a, b-5, a, b+5, "#F2A420", 2.7)
        p.restoreState()

    def border(self, x, y, w, h, color="#B8C8D9", r=7):
        self.pdf.setStrokeColor(HexColor(color))
        self.pdf.setLineWidth(.8)
        self.pdf.roundRect(x, H-y-h, w, h, r, stroke=1, fill=0)

    def header(self, serial):
        g = self.guide
        subject = "READING AND WRITING" if self.english else "MATH WITH DESMOS"
        self.label(28, 30, f"SAT  /  {subject}", 10, "Strong", self.accent)
        self.label(28, 56, g["title"], 23, "Strong", INK, limit=487)
        self.label(28, 75, g["summary"], 11, "Text", MUTED, limit=483)
        self.buddy(546, 43, 50, 9)
        self.rule(28, 760, 584, 760, "#B5C3D4")
        self.label(28, 777, "SolvePlot    /    " + str(serial).zfill(2), 9, "Strong", INK)
        site = "solveplot.com/question-bank" if self.english else "desmos.com/calculator"
        label = "Practice at " if self.english else "Open "
        self.label(584, 777, label + site, 9, "Strong", self.accent, "right")
        self.pdf.linkURL("https://" + site, (385, H-782, 588, H-765), relative=0, thickness=0)

    def question(self):
        g = self.guide
        # Long sentence choices need their own rows. Numeric choices fit side by side.
        cols = 1 if self.topic in ("evidence", "transitions") else 2 if self.english else 4
        end = {1: 259, 2: 220, 4: 198}[cols]
        self.rect(26, 90, 560, end-90, self.tint, 9)
        self.label(40, 111, "Worked example", 11.5, "Strong", self.accent)
        self.label(570, 111, "Pick one answer", 10, "Text", MUTED, "right")
        last = self.para(40, 131, g["exercise"], 530, 11.5, 15.5, INK)
        start = end-19-20*(4//cols-1)
        assert start - last >= 15, self.topic
        for i, option in enumerate(g["choices"]):
            x, y = 50 + (i % cols) * (530/cols), start + (i // cols) * 20
            self.dot(x, y-3.5, 7.7, WHITE)
            self.label(x, y, "ABCD"[i], 9.7, "Strong", self.accent, "center")
            self.label(x+15, y, option, 11.2, "Text", INK, limit=530/cols-28)

    def number(self, x, y, i):
        self.dot(x, y, 10, self.accent)
        self.label(x, y+3.8, str(i+1), 10.6, "Strong", WHITE, "center")

    def calculator(self):
        # These are real Desmos captures. The larger lines above them stay selectable.
        entries = {
            "intersections": [r"y=x^2-4x+7", "y=3"],
            "regression": [r"y_1\sim a b^{x_1}", r"(1.5-1)\times100"],
            "roots": [r"y=x^2-7x+10"],
            "scale": [r"\frac{10}{4}", r"12\cdot 2.5^2"],
        }[self.topic]
        for i, (title, text) in enumerate(self.guide["steps"]):
            x = 29 + i*190
            self.number(x+10, 226, i)
            self.label(x+26, 230, title, 11.6, "Strong", INK, limit=150)
            bottom = self.para(x, 251, text, 173, 10.8, 14.3)
            assert bottom <= 324, (self.topic, title, bottom)
        self.rule(28, 338, 584, 338, "#CFDBE9")
        self.label(29, 366, "Desmos", 15, "Strong", BLUE)
        for i, expr in enumerate(entries):
            x = 140 + i*221
            self.label(x, 365, f"Line {i+1}" if self.topic != "regression" else ("Model", "Percent")[i],
                       10, "Strong", MUTED)
            self.math(x+54, 361, expr, 16.6, INK, "left", 158)
        if self.topic == "roots":
            self.label(369, 368, "Look for the two zeros.", 16, "Hand", BLUE)
        if self.topic == "scale":
            self.scaling()
            return
        w = 455 if self.topic == "regression" else 546
        x = (W-w)/2
        path = ART / (self.topic + ".png")
        with Image.open(path) as img:
            h = w * img.height / img.width
        self.pdf.drawImage(str(path), x, H-387-h, width=w, height=h)
        self.border(x, 387, w, h, r=1)
        if self.topic == "intersections":
            self.label(298, 410, "One touch", 17, "Hand", BLUE)
            self.arrow(361, 405, 450, 446, BLUE, -12)
            self.label(52, 510, "Read the second number.", 15, "Hand", TEAL)
            self.math(103, 534, r"(2,\,3)\ \Rightarrow\ k=3", 17, TEAL)
        elif self.topic == "roots":
            self.label(324, 433, "Smaller", 16, "Hand", BLUE)
            self.arrow(369, 430, 420, 477, BLUE, -4)
            self.label(470, 433, "Larger", 16, "Hand", TEAL)
            self.arrow(486, 439, 490, 476, TEAL, 5)
            self.label(55, 487, "Read the first numbers.", 15, "Hand", BLUE)
            self.math(123, 514, "x=2" + r"\qquad" + "x=5", 17, BLUE)
        else:
            self.label(349, 426, "A factor of 1.5 each hour", 14, "Hand", TEAL)
            self.arrow(355, 432, 195, 533, TEAL, 28)
            self.border(163, 529, 31, 13, TEAL, 2)

    def scaling(self):
        self.pdf.drawImage(str(ART / "scale.png"), 31, H-415-128, width=263, height=128)
        self.border(31, 415, 263, 128, r=1)
        # Both outlines use the same points per foot so the change is visible.
        for x, w, label, side in [(317, 54, "4 ft", "3 ft"), (425, 135, "10 ft", "7.5 ft")]:
            h = .75*w
            self.rect(x, 528-h, w, h, FROST)
            self.border(x, 528-h, w, h, BLUE, 0)
            self.label(x+w/2, 543, label, 10.5, "Strong", INK, "center")
            self.label(x+w/2, 532-h/2, side, 11.5, "Strong", BLUE, "center")
        self.arrow(365, 469, 414, 445, TEAL, -8)
        self.label(321, 421, "Each side", 15, "Hand", TEAL)
        self.math(349, 441, r"\times 2.5", 16, TEAL)

    def language(self):
        if self.topic == "modifiers":
            self.label(28, 254, "Who examined the fossils?", 16, "Strong", INK)
            self.label(40, 299, "After examining the fossils,", 15, "Text", INK)
            self.curve(82, 305, 109, 308, 151, 303, 158, 305, PLUM, 2)
            self.label(252, 299, "the researchers", 15, "Strong", PLUM)
            self.label(391, 299, "draw", 15, "Strong", TEAL)
            self.label(434, 299, "a diagram...", 15)
            self.arrow(114, 315, 314, 309, PLUM, 46)
            self.label(197, 372, "They examined the fossils.", 16, "Hand", PLUM, "center")
            self.arrow(408, 345, 408, 307, TEAL, 4)
            self.label(442, 372, "They draw the diagram.", 16, "Hand", TEAL, "center")
        elif self.topic == "boundaries":
            self.label(28, 254, "Cover one side at a time", 16, "Strong", INK)
            for x, label, text in [(29, "First thought", "The crew had packed extra supplies."),
                                   (352, "Second thought", "A sudden storm forced them to turn back.")]:
                self.rect(x, 276, 231, 73, "#F5F6FB", 7)
                self.label(x+13, 295, label, 10.2, "Strong", MUTED)
                self.para(x+13, 315, text, 203, 12.5, 17, INK)
            self.label(306, 316, ", but", 18, "Strong", PLUM, "center")
            self.arrow(300, 361, 289, 322, PLUM, -5)
            self.label(306, 380, "Put the comma before the joining word.", 16, "Hand", PLUM, "center")
        elif self.topic == "evidence":
            self.label(28, 286, "Average seedling height", 14, "Strong", INK)
            self.label(582, 286, "Centimeters", 10, "Strong", MUTED, "right")
            for i, row in enumerate([("Light level", "Start", "After 4 weeks"),
                                     ("Bright light", "4", "14"), ("Shade", "8", "14")]):
                y = 313+i*27
                if not i:
                    self.rect(28, y-17, 556, 25, "#F5F3FC", 4)
                for j, value in enumerate(row):
                    self.label([40, 274, 469][j], y, value, 11.3, "Strong" if not i else "Text",
                               PLUM if not i else INK, "center" if j else "left")
                self.rule(28, y+8, 584, y+8, "#DCD8EA")
        else:
            self.label(28, 286, "Student notes", 14, "Strong", INK)
            self.label(582, 286, "Both maps show Bell Harbor.", 11.2, "Text", MUTED, "right")
            for i, (year, count, color) in enumerate([(1910, 12, PLUM), (1940, 5, TEAL)]):
                y = 318 + i*38
                self.label(29, y+4, f"Map of the harbor in {year}", 11, "Strong", INK)
                self.rule(212, y, 212+(count-1)*19, y, color, 1.8)
                for j in range(count):
                    self.dot(212+j*19, y, 5, color)
                    self.dot(212+j*19, y, 2.5, WHITE)
                self.label(581, y+4, str(count)+" ferry stops", 11.6, "Strong", color, "right")
            self.label(306, 388, "Each circle stands for one ferry stop.", 14, "Hand", PLUM, "center")
        top = 403
        for i, (title, text) in enumerate(self.guide["steps"]):
            y = top+i*58
            self.rule(28, y, 584, y, "#DCD8EA")
            self.number(39, y+20, i)
            self.label(56, y+24, title, 11.5, "Strong", INK, limit=143)
            bottom = self.para(203, y+17, text, 381, 10.55, 14.5)
            assert bottom < y+52, (self.topic, title, bottom)

    def review(self):
        g = self.guide
        self.rect(26, 584, 560, 64, "#E5F7F1", 8)
        choice = "ABCD"[g["correct"]]
        self.label(40, 621, "Answer " + choice, 14, "Strong", TEAL)
        self.rule(126, 599, 126, 633, "#88C9B9")
        last = self.para(142, 612, g["answer"], 430, 10.8, 14.5, INK)
        assert last < 639, self.topic
        self.label(28, 674, "Common trap", 13, "Strong", RED)
        self.label(321, 674, "Try it", 13, "Strong", self.accent)
        self.rule(305, 663, 305, 746, "#CED7E1")
        last = self.para(28, 693, g["trap"], 259, 10.9, 14.2)
        assert last < 749, self.topic
        last = self.para(321, 693, g["check"][0], 262, 10.6, 13.5)
        last = self.para(321, last+17, g["check"][1], 262, 10.1, 13.5, TEAL, "Strong")
        assert last < 752, (self.topic, last)

    def build(self, serial):
        self.english = self.guide["subject"] == "English"
        self.accent, self.tint = (PLUM, "#F3EFFC") if self.english else (BLUE, FROST)
        self.header(serial)
        self.question()
        if self.english:
            self.language()
        else:
            self.calculator()
        self.review()
        self.pdf.showPage()


def generate(guide, serial, temp):
    stem = guide["id"]
    target = temp / f"{stem}.pdf"
    pdf = canvas.Canvas(
        str(target),
        pagesize=(W, H),
        pageCompression=1,
        invariant=1,
        initialFontName="Text",
        initialFontSize=10,
    )
    pdf.setTitle(guide["title"] + " | SolvePlot")
    pdf.setAuthor("SolvePlot")
    pdf.setSubject(guide["summary"])
    Page(pdf, guide).build(serial)
    pdf.save()
    check = PdfReader(target)
    assert len(check.pages) == 1
    text = check.pages[0].extract_text()
    assert all(word in text for word in (guide["title"], "Worked example", "Common trap", "Try it"))
    run(["pdftoppm", "-singlefile", "-png", "-r", "192", str(target), str(temp / stem)], check=True)
    with Image.open(temp / f"{stem}.png") as full:
        assert full.size == (1632, 2112)
        full.resize((408, 528), Image.Resampling.LANCZOS).save(
            temp / f"{stem}-preview.png", optimize=True
        )
        full.save(temp / f"{stem}-view.png", optimize=True)
    return [target, temp / f"{stem}-preview.png", temp / f"{stem}-view.png"]


def combine(guides, folder):
    """Keep each topic independently printable and add a bookmarked study packet."""
    packet = PdfWriter()
    packet.add_metadata({"/Title": "SAT cheat sheets | SolvePlot", "/Author": "SolvePlot"})
    for guide in guides:
        packet.append(str(folder / (guide["id"] + ".pdf")), outline_item=guide["title"])
    target = folder / "solveplot-sat.pdf"
    packet.write(str(target))
    check = PdfReader(target)
    assert len(check.pages) == len(guides)
    for page, guide in zip(check.pages, guides):
        assert guide["title"] in page.extract_text()
    return target


if __name__ == "__main__":
    # Keep calculator screenshots compressed as binary streams in the PDF.
    rl_config.useA85 = 0
    fonts()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as directory:
        generated = []
        guides = json.loads(DATA.read_text(encoding="utf-8"))
        for serial, item in enumerate(guides, 1):
            generated.extend(generate(item, serial, Path(directory)))
        generated.append(combine(guides, Path(directory)))
        for file in generated:
            (OUTPUT / file.name).write_bytes(file.read_bytes())
            print(file.name, file.stat().st_size)
