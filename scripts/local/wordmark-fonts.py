"""Keep the existing Junicode outlines for the wordmark, counter and Latin UI."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

fonts = Path(__file__).resolve().parents[2] / "src/app/fonts"
for suffix, text in [("", "andalucía0123456789%"), ("-Italic", "props.")]:
    font = TTFont(fonts / f"Junicode{suffix}.woff2", recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["kern", "liga", "clig", "calt", "ccmp", "locl", "tnum", "mark", "mkmk"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.recalc_timestamp = False
    glyphs = subset.Subsetter(options)
    if suffix:
        glyphs.populate(text=text)
    else:
        glyphs.populate(unicodes=[*range(32, 127), *range(160, 384), *range(0x2000, 0x2070)])
    glyphs.subset(font)
    assert set(map(ord, text)) <= font.getBestCmap().keys()
    font.save(fonts / f"Junicode-Wordmark{suffix}.woff2")
