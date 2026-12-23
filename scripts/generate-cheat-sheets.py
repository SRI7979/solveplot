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

    def panel(self, x, y, w, h, heading):
        p = self.pdf
        self.rect(x, y, w, 23, FROST, 8)
        self.rect(x, y+12, w, 11, FROST)
        p.setStrokeColor(HexColor(HAIR))
        p.setLineWidth(.85)
        p.roundRect(x, H-y-h, w, h, 8, stroke=1, fill=0)
        self.rule(x, y+23, x+w, y+23, "#ABD7F3", .65)
        self.label(x+11, y+15.8, heading, 11.1, "Strong", INK, limit=w-22)

    def header(self, serial):
        g = self.guide
        self.buddy(49, 43, 43, 9)
        subject = {"English": "READING & WRITING", "Desmos": "MATH WITH DESMOS", "Math": "MATH"}[g["subject"]]
        self.label(306, 29, "SAT " + subject, 16, "Hand", BLUE, "center")
        title = g["title"].upper()
        size = min(29, 425 * 29 / width(title, 29, "Hand"))
        self.label(306, 59, title, size, "Hand", BLUE, "center")
        self.curve(232, 68, 278, 63, 351, 66, 374, 68, GOLD, 2.5)
        self.label(585, 38, "SolvePlot", 11, "Strong", INK, "right")
        self.label(585, 54, "SHEET  " + str(serial).zfill(2), 11, "Hand", BLUE, "right")
        self.rule(24, 765, 588, 765, HAIR, .6)
        self.label(25, 780, g["title"], 8, "Strong", MUTED)
        url = "https://www.desmos.com/calculator" if g["subject"] == "Desmos" else "https://solveplot.com/question-bank"
        link = "Open the Desmos calculator" if g["subject"] == "Desmos" else "Practice at solveplot.com/question-bank"
        self.label(587, 780, link, 8.6, "Strong", BLUE, "right")
        self.pdf.linkURL(url, (380, H-785, 589, H-768), relative=0, thickness=0)


    def desmos(self):
        tangent = self.topic == "intersections"
        self.panel(24, 81, 277, 140, "Set up the graph" if tangent else "Fit a model to a table")
        self.panel(311, 81, 277, 140, "Count the intersections" if tangent else "Read the parameters")
        if tangent:
            self.para(36, 121, "Enter each side on its own line. Click a crossing to read the coordinates. For a single equation, use the x-value. For a system, keep both values.", 253, 9.7, 13)
            self.math(162, 170, r"y=f(x)\qquad y=g(x)", 15, BLUE)
            self.para(36, 194, "If a constant is unknown, move all the variable terms to one side. Look for a maximum or minimum.", 253, 9.5, 12.5)
            self.para(323, 121, "A line touching a parabola once gives a repeated root. Subtract the equations to form a quadratic.", 253, 9.7, 13)
            self.math(450, 155, r"ax^2+bx+c=0\quad D=b^2-4ac", 14, BLUE)
            for i, (value, caption, color) in enumerate([("D>0", "Two different real solutions", TEAL), ("D=0", "One repeated real solution", PLUM), ("D<0", "No real solutions", RED)]):
                self.math(345, 177+15*i, value, 12.2, color)
                self.label(377, 180+15*i, caption, 9.4)
        else:
            self.para(36, 121, "Choose +, then Table. Enter the times and amounts. For equally spaced times, check the outputs below. Fit with a tilde (~) on a new line.", 253, 9.7, 13)
            for i, (name, tex) in enumerate([("Constant differences", r"y_1\sim m x_1+b"), ("Constant ratios", r"y_1\sim a b^{x_1}")]):
                self.label(36, 175+i*27, name, 9.5, "Strong")
                self.math(221, 171+i*27, tex, 16, BLUE)
            self.para(323, 121, "For a line, m is the slope and b is the estimate at zero. For exponential growth, a is the initial value and b is the factor per unit of time.", 253, 9.7, 13)
            self.math(450, 168, r"\mathrm{percent\ change}=100(b-1)\%", 13.5, BLUE)
            self.para(323, 191, "Subtract predicted from observed to get a residual. A positive residual means the model is too low.", 253, 9.6, 13)
        self.panel(24, 231, 564, 245, "Desmos   /   The one-point case" if tangent else "Desmos   /   Growth over equal time intervals")
        self.label(575, 247, "desmos.com/calculator", 8.2, "Text", MUTED, "right")
        w = 450
        h = w * 440 / 1030
        self.pdf.drawImage(str(ART / (self.topic + ".jpg")), 35, H-267-h, width=w, height=h)
        self.rule(493, 266, 493, 463, HAIR, .6)
        if tangent:
            self.label(540, 287, "Touch!", 16, "Hand", PLUM, "center")
            self.arrow(503, 293, 336, 387, PLUM, -25)
            self.para(504, 321, "Check the vertex in the new graph.", 76, 9.3, 12.6, INK)
            self.math(540, 377, "(3,3)", 16, PLUM)
            self.para(504, 405, "The y-value here gives k. Go back to find the original point.", 75, 9.2, 12.5)
        else:
            self.label(540, 286, "Per hour", 15, "Hand", TEAL, "center")
            self.math(540, 306, "b=1.5", 14, TEAL)
            self.para(504, 332, "Each two-hour jump uses the factor twice.", 76, 9.35, 12.6)
            self.math(540, 377, "1.5^2=2.25", 13.5, TEAL)
            self.label(540, 405, "Check it!", 15, "Hand", BLUE, "center")
            self.math(540, 433, r"\frac{202.5}{90}=\frac{90}{40}", 12, BLUE)


    def rules(self):
        rows = {
            "roots": [
                ("Start with zero on the right", "Collect like terms first. Keep the signs of the coefficients. A missing term has coefficient zero.", r"ax^2+bx+c=0,\qquad a\ne0"),
                ("Sum and product of the roots", "With roots r and s, expand a(x − r)(x − s) and compare coefficients with the standard form.", r"r+s=-\frac{b}{a}\qquad rs=\frac{c}{a}"),
                ("Squares and reciprocals", "Use the sum and product directly. The reciprocal formula requires both roots to be nonzero.", r"r^2+s^2=(r+s)^2-2rs\qquad\frac{1}{r}+\frac{1}{s}=\frac{r+s}{rs}"),
                ("How many real roots?", "A positive discriminant gives two real roots. Zero gives one repeated root. Negative gives none.", r"D=b^2-4ac\qquad x=\frac{-b\pm\sqrt{D}}{2a}"),
            ],
            "scale": [
                ("Lengths and perimeters", "Divide new length by original length to get k. Every corresponding length changes by that factor.", r"\frac{P_2}{P_1}=\frac{r_2}{r_1}=\frac{h_2}{h_1}=k"),
                ("Area and surface area", "A square unit has two dimensions. Scaling both by k multiplies every area by the square of k.", r"A_2=k^2 A_1\quad A_{\mathrm{triangle}}=\frac{bh}{2}\quad A_{\mathrm{circle}}=\pi r^2"),
                ("Volumes", "Scale radius and height together. For a cone, use the perpendicular height, measured from the base.", r"V_2=k^3 V_1\quad V_{\mathrm{cylinder}}=\pi r^2 h\quad V_{\mathrm{cone}}=\frac{\pi r^2 h}{3}"),
                ("Work backward from an area or volume", "Recover the positive length factor first. Then apply the power for the quantity the question asks for.", r"k=\sqrt{\frac{A_2}{A_1}}=\sqrt[3]{\frac{V_2}{V_1}}"),
            ],
        }
        examples = {
            "modifiers": ["Walking home, Ali spotted a hawk.", "The list of winners is on the desk.",
                          "Pia, our captain, called the play.", "Max swam, but Erin stayed on shore."],
            "evidence": ["‘Often’ leaves room for exceptions.", "Measure both groups over the same six weeks.",
                         "Could sunlight explain both results?", "Same trend, different explanations?"],
            "boundaries": ["The bell rang, so we left.", "Because the bridge closed, I took a detour.",
                           "I packed one tool: a compass.", "Sana sketched and painted."],
            "transitions": ["Rain was forecast. Nevertheless, we went.", "Many insects fly. For instance, bees use wings.",
                            "Underline the task verb and the audience.", "A lower count alone cannot explain a decline."],
        }.get(self.topic)
        for i, row in enumerate(rows.get(self.topic, self.guide["rules"])):
            x, y = 24+(i%2)*287, 81+(i//2)*108
            title, body, *formula = row
            self.panel(x, y, 277, 98, title)
            if formula:
                end = self.para(x+11, y+39, body, 255, 9.35, 12.4)
                assert end <= y+53, (self.topic, title, end-y)
                self.math(x+138, y+75, formula[0], 13.5, BLUE, limit=255)
            else:
                end = self.para(x+11, y+40, body, 255, 10.1, 13.8)
                assert end <= y+71, (self.topic, title)
                self.label(x+11, y+87, examples[i], 11.35, "Hand", BLUE, limit=255)

    def roots(self):
        self.panel(24, 297, 564, 179, "See the symmetry")
        self.math(184, 339, r"y=(x-1)(x-5)", 15)
        self.rule(55, 375, 286, 375, MUTED, 1)
        self.rule(86, 350, 86, 461, MUTED, 1)
        self.pdf.setDash(3, 3)
        self.rule(176, 350, 176, 455, PLUM, 1.3)
        self.pdf.setDash()
        # The horizontal unit is 30 points and the vertical unit is 14 points.
        self.curve(104, 350.36, 152, 457.88, 200, 457.88, 248, 350.36, BLUE, 2.2)
        for x, n in [(116, "1"), (236, "5")]:
            self.dot(x, 375, 3.6, TEAL)
            self.label(x, 365, n, 12, "Strong", TEAL, "center")
        self.dot(176, 431, 3.5, PLUM)
        self.label(190, 445, "(3, −4)", 12, "Strong", PLUM)
        self.label(43, 425, "Zeros", 14, "Hand", TEAL)
        self.arrow(58, 410, 110, 379, TEAL, -14)
        self.label(315, 349, "Halfway between the zeros", 16, "Hand", PLUM)
        self.para(315, 368, "Average the two x-intercepts to find the axis of symmetry. The vertex sits on this line.", 252, 10, 14)
        self.math(438, 410, r"x=\frac{r+s}{2}=\frac{1+5}{2}=3", 15, PLUM)
        self.para(315, 443, "Substitute 3 to find the minimum. The factors become 2 and −2, so the minimum value is −4.", 250, 9.9, 14)

    def scale(self):
        self.panel(24, 297, 564, 179, "Why doubling every side quadruples the area")
        for x, k in [(59, 1), (186, 2)]:
            a, b = 64*k, 48*k
            self.rule(x, 434, x+a, 434, BLUE, 2)
            self.rule(x, 434, x, 434-b, BLUE, 2)
            self.rule(x, 434-b, x+a, 434, BLUE, 2)
            self.rule(x, 426, x+8, 426, BLUE)
            self.rule(x+8, 426, x+8, 434, BLUE)
            self.label(x-12, 438-b/2, str(3*k), 10, "Strong")
            self.label(x+a/2, 450, str(4*k), 10, "Strong", align="center")
            self.label(x+a/2+6, 428-b/2, str(5*k), 10, "Strong")
        for p in [(186, 386, 250, 434), (186, 386, 250, 386), (250, 386, 250, 434)]:
            self.rule(*p, TEAL, 1.4)
        self.label(127, 360, "× 2", 16, "Hand", TEAL)
        self.arrow(101, 376, 168, 373, TEAL, -10)
        self.label(345, 352, "Four matching triangles", 17, "Hand", TEAL)
        self.para(345, 374, "Each small triangle has area 6 square units. Count all four inside the large one, including the upside-down triangle.", 222, 10, 14)
        self.math(454, 426, r"\frac{1}{2}\cdot8\cdot6=24=4\cdot6", 15, TEAL)
        self.label(345, 456, "Corresponding angles stay the same.", 9.7, "Strong")


    def modifiers(self):
        self.panel(24, 297, 564, 179, "Strip the sentence down to its core")
        x = 56
        for text, c in [("Reviewing the data,", BLUE), (" the ", TEXT), ("team", TEAL),
                        (" of scientists ", MUTED), ("notices", TEAL), (" a dip.", TEXT)]:
            end = self.label(x, 383, text, 16, "Strong", c)
            if c in [BLUE, TEAL]:
                self.rule(x, 388, end, 388, c, 1.6)
            if c == MUTED:
                self.rule(x+3, 378, end-3, 378, RED, 1.4)
                self.label((x+end)/2, 344, "Set this aside", 14, "Hand", RED, "center")
                self.arrow((x+end)/2, 348, (x+end)/2, 365, RED, 5)
            if text == "team":
                subject = (x+end)/2
            if text == "notices":
                verb = (x+end)/2
            x = end
        self.label(56, 345, "Who reviewed the data?", 15, "Hand", BLUE)
        self.arrow(185, 342, subject, 365, BLUE, -14)
        self.curve(subject, 395, subject, 424, verb, 424, verb, 395, TEAL, 1.3)
        self.label(306, 434, "The team notices a dip.", 13, "Strong", TEAL, "center")
        self.label(306, 457, "The singular noun “team” controls the verb, even with several scientists in the group.", 10, "Text", TEXT, "center")

    def tree(self, x, y, size):
        self.rule(x, y, x-1, y-size, "#936540", 2.1)
        for sign, off in [(1, .7), (-1, .45)]:
            self.curve(x, y-size*off, x+13*sign, y-size*off-1, x+12*sign, y-size*off-10, x, y-size*off, TEAL, 3.3)

    def evidence(self):
        self.panel(24, 297, 564, 179, "Read the change in mean seedling height")
        self.label(39, 345, "Canopy", 9.5, "Strong")
        for x, title in [(190, "Start"), (321, "End"), (502, "Spring gain")]:
            self.label(x, 345, title, 9.5, "Strong", align="center")
        for i, (name, start, end) in enumerate([("Thin",12,21), ("Dense",17,22)]):
            y = 380+i*45
            self.rule(39, y-24, 570, y-24, "#C7DDEA")
            self.label(39, y+4, name, 10.4, "Strong")
            self.tree(154, y+14, start*1.28)
            self.tree(285, y+14, end*1.28)
            self.arrow(227, y, 260, y, BLUE)
            for x, n in [(190, start), (321, end)]:
                self.label(x, y+4, f"{n} cm", 11, "Text", INK, "center")
            self.rect(439, y-13, 126, 26, "#E3F7ED" if not i else FROST, 5)
            self.label(502, y+4, f"{end} − {start} = {end-start} cm", 11, "Strong", TEAL if not i else BLUE, "center")
        self.label(306, 462, "Which seedlings grew more? Compare the gains, even when the taller plants catch your eye.", 12.3, "Hand", TEAL, "center")

    def boundaries(self):
        self.panel(24, 297, 564, 179, "Choose a boundary by testing the clauses")
        self.label(306, 350, "Clouds gathered, so Maya packed.", 16.5, "Strong", INK, "center")
        for x, label, c in [(133, "Clouds gathered.", BLUE), (479, "Maya packed.", TEAL)]:
            self.rect(x-92, 382, 184, 32, FROST if c==BLUE else "#DFF7EE", 8)
            self.label(x, 403, label, 12, "Strong", c, "center")
            self.arrow(225 if c==BLUE else 393, 357, x, 377, c, 9 if c==BLUE else -9)
            self.label(x, 434, "A sentence on its own", 13, "Hand", c, "center")
        self.label(306, 405, ", so", 21, "Hand", RED, "center")
        self.rule(234, 399, 278, 399, RED)
        self.rule(334, 399, 378, 399, RED)
        self.label(306, 459, "Both sides stand alone. A comma with “so” joins them and shows the result.", 10, "Text", INK, "center")

    def transitions(self):
        self.panel(24, 297, 564, 179, "Predict the link before you check the choices")
        for x, y, r in [(62,372,11), (83,364,18), (103,368,13), (117,373,9)]:
            self.dot(x, y, r, "#9BC9FA")
        self.rect(62, 370, 54, 13, "#9BC9FA")
        for i in range(6):
            self.rule(63+i*11, 390, 59+i*11, 397, BLUE, 1.7)
        self.label(89, 418, "Heavy rain", 12, "Strong", BLUE, "center")
        for i, (signal, example, color) in enumerate([("Therefore", "the trail flooded.", TEAL), ("Nevertheless", "the trail stayed dry.", PLUM)]):
            y = 356+61*i
            self.arrow(133, 389, 206, y, color, -17 if not i else 17)
            self.label(220, y+3, signal + ",", 13, "Strong", color)
            self.label(325, y+3, example, 12, "Text")
            self.label(220, y+21, "An expected result" if not i else "A break from the expected pattern", 13.5, "Hand", color)
        self.label(306, 461, "Put both statements in your own words. Does the second one follow from the first?", 9.9, "Text", TEXT, "center")


    def worked_math(self):
        examples = {
            "intersections": (
                "Which value of k gives exactly one intersection?",
                r"y=2x+k\qquad y=x^2-4x+12",
                [
                    ("Set the two expressions equal and isolate k.", r"k=x^2-6x+12"),
                    ("Complete the square to locate the minimum.", r"k=(x-3)^2+3\quad\Rightarrow\quad k_{\min}=3"),
                    ("Put x = 3 back into the original line.", r"y=2(3)+3=9"),
                ],
                "The original point is (3, 9). The requested value is k = 3.",
            ),
            "regression": (
                "An amount grows exponentially from 40 to 90 in two hours and to 202.5 in four. Find the hourly growth rate.",
                None,
                [
                    ("Compare successive amounts two hours apart.", r"\frac{90}{40}=\frac{202.5}{90}=2.25"),
                    ("Take a square root to get the one-hour factor.", r"b^2=2.25\quad\Rightarrow\quad b=1.5"),
                    ("Subtract 1 from the factor and convert to a percent.", r"(1.5-1)\times100\%=50\%"),
                ],
                "The amount increases by 50% per hour. Check the prediction after two hours with 40 × 1.5² = 90.",
            ),
            "roots": (
                "The equation has roots r and s. Find the sum of their squares.",
                r"2x^2-10x+3=0",
                [
                    ("Keep the sign of the middle term.", r"r+s=-\frac{-10}{2}=5"),
                    ("Use the leading coefficient for the product too.", r"rs=\frac{3}{2}"),
                    ("Expand the square of the sum and remove 2rs.", r"r^2+s^2=5^2-2\left(\frac{3}{2}\right)=22"),
                ],
                "The sum of the squares is 22. No need to solve for either root.",
            ),
            "scale": (
                "Similar cones have volumes in the ratio 8 to 27. The smaller surface area is 48 cm². Find the larger surface area.",
                None,
                [
                    ("Move from the smaller cone to the larger one.", r"\frac{V_{\mathrm{large}}}{V_{\mathrm{small}}}=\frac{27}{8}"),
                    ("Take a cube root to get the length factor.", r"k=\sqrt[3]{\frac{27}{8}}=\frac{3}{2}"),
                    ("Square that factor for the surface area.", r"48\left(\frac{3}{2}\right)^2=48\cdot\frac{9}{4}=108"),
                ],
                "The larger surface area is 108 cm². Its ratio to the smaller area is 9 to 4.",
            ),
        }
        problem, formula, steps, result = examples[self.topic]
        end = self.para(36, 526, problem, 286, 9.9, 13, INK, "Strong")
        if formula:
            self.math(179, end+18, formula, 14.8, BLUE)
        for i, (label, tex) in enumerate(steps):
            y = 578+i*48
            self.label(36, y, str(i+1)+".", 10.3, "Strong", BLUE)
            self.label(53, y, label, 9.55, "Text", limit=272)
            self.math(179, y+22, tex, 14.2, INK, limit=282)
        self.rule(36, 716, 322, 716, "#BDDAF2")
        end = self.para(36, 731, result, 286, 9.5, 12, TEAL, "Strong")
        assert end <= 744, (self.topic, end)

    def practice(self):
        g = self.guide
        self.panel(24, 486, 310, 267, "Worked example")
        if g["subject"] == "English":
            end = self.para(36, 525, g["exercise"], 286, 9.9, 13.1, INK, "Strong")
            for i, (name, body) in enumerate(g["steps"]):
                end += 17.5
                self.label(36, end, str(i+1)+".  "+name, 10, "Strong", BLUE)
                end = self.para(36, end+13.3, body, 286, 9.85, 12.7)
            assert end <= 710, (self.topic, end)
            self.rule(36, 717, 322, 717, "#BDDAF2")
            takeaway = {
                "modifiers": "Cover the extra phrase and read it aloud.",
                "boundaries": "Try a period. Does the next part stand alone?",
                "evidence": "The taller group gained less. Check both dates.",
                "transitions": "Cut any detail that does no work for the goal.",
            }
            self.label(179, 739, takeaway[self.topic], 13, "Hand", TEAL, "center", 286)
        else:
            self.worked_math()
        self.panel(344, 486, 244, 119, "Common trap")
        self.buddy(555, 500, 34, -8, True)
        end = self.para(356, 530, g["trap"], 218, 9.7, 12.75)
        assert end <= 596, (self.topic, end)
        warnings = {
            "intersections": r"k=3.01\quad\Rightarrow\quad x=3\pm0.1",
            "regression": r"150\%-100\%=50\%",
            "roots": r"3x^2+12x-6=0\quad\Rightarrow\quad rs=-2",
            "scale": r"\pi(2r)^2 h=4\pi r^2 h",
        }
        if self.topic in warnings:
            assert end <= 573, (self.topic, end)
            self.math(466, 586, warnings[self.topic], 12.5, RED, limit=220)
        self.panel(344, 615, 244, 138, "Try it")
        if self.topic == "intersections":
            self.label(356, 655, "Which b gives one intersection?", 10)
            self.math(466, 673, r"y=4x+b\qquad y=x^2+10", 13.8)
            self.rule(356, 688, 576, 688, "#98D6BE")
            self.math(466, 704, r"b=x^2-4x+10=(x-2)^2+6", 13, TEAL)
            self.label(356, 730, "The minimum height gives b = 6.", 9.8, "Strong", TEAL)
            return
        if self.topic == "roots":
            self.label(356, 655, "Find the sum of the squares of the roots.", 9.7)
            self.math(466, 673, r"3x^2+12x=6", 14)
            self.rule(356, 688, 576, 688, "#98D6BE")
            self.math(466, 704, r"r+s=-4\qquad rs=-2", 13.6, TEAL)
            self.math(466, 729, r"r^2+s^2=(-4)^2-2(-2)=20", 13.8, TEAL)
            return
        end = self.para(356, 654, g["check"][0], 220, 9.9, 12.7)
        self.rule(356, end+10, 576, end+10, "#98D6BE")
        end = self.para(356, end+26, g["check"][1], 220, 9.5, 12.5, TEAL, "Strong")
        assert end <= 745, (self.topic, end)

    def build(self, serial):
        self.header(serial)
        if self.guide["subject"] == "Desmos":
            self.desmos()
        else:
            self.rules()
            figures = {
                "roots": self.roots,
                "scale": self.scale,
                "evidence": self.evidence,
                "modifiers": self.modifiers,
                "boundaries": self.boundaries,
                "transitions": self.transitions,
            }
            figures[self.topic]()
        self.practice()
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
