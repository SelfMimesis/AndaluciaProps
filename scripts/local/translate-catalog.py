"""Prepare reusable translations locally. Only the compact dictionaries go to cPanel."""
import argparse
import json
import os
import re
import time
from pathlib import Path

import ctranslate2
import sentencepiece
from opencc import OpenCC


ROOT = Path(__file__).resolve().parents[2]
MODEL = ROOT / ".tools/translator/model"
WORK = ROOT / ".local/catalog-i18n"
LANGUAGES = ("en", "fr", "it", "pt", "de", "nl", "ar", "ru", "zh")
ADMIN = {"tarifas-de-reserva", "dua-vat-valuation-4", "dua-vat-valuation-10", "dua-vat-valuation-21"}


def sources(rows):
    seen = set()
    for row in rows:
        if row["slug"] in ADMIN:
            continue
        attributes = row["attributes"]
        for value in (row["name"], row.get("description"), row.get("short_description"),
                      *(img.get("alt") for img in row["images"]), *row["tags"],
                      *row["categories"], *attributes.keys(), *attributes.values()):
            if not value:
                continue
            for part in re.split(r"\s+/\s+|,\s+" if value in attributes.values() else r"\s+/\s+", value):
                part = " ".join(part.split())
                if part and part not in seen:
                    seen.add(part)
                    yield part


# Translate the surrounding words, never identifiers, quoted labels or measurements.
KEEP = re.compile(
    r"""["“«][^"”»\n]{1,120}["”»]"""
    r"|(?<!\w)\d+(?:[.,:/-]\d+)*(?:\s*(?:cm|mm|kg|ml|m|l|º|ª|%))?(?!\w)"
    r"|\b(?=[\w/-]*\d)[\w/-]*[A-Za-z][\w/-]*\b"
    r"|\b(?:[A-Z]{2,}(?:[-/][A-Z]+)*|Coca-Cola|Pepsi-Cola|Andalucía Props)\b"
    r"|(?<!^)(?<![.!?] )\b[A-ZÁÉÍÓÚÑ][a-záéíóúñüA-Z]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñüA-Z]+)*\b"
)


def split_text(text):
    chunks = []
    start = 0
    for match in KEEP.finditer(text):
        pieces = re.split(r"(?<=[.!?])(\s+)", text[start:match.start()])
        chunks.extend((s, True) for s in pieces if s)
        chunks.append((match.group(), False))
        start = match.end()
    chunks.extend((s, True) for s in re.split(r"(?<=[.!?])(\s+)", text[start:]) if s)
    parts = []
    for chunk, translatable in chunks:
        match = re.fullmatch(r"(\W*)(.*?)(\W*)", chunk)
        if not translatable or not match[2] or not any(c.isalpha() for c in chunk):
            parts.append((chunk, False))
        else:
            parts.extend([(match[1], False), (match[2], True), (match[3], False)])
    return parts


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--device", choices=["cpu", "cuda"], default="cpu")
    parser.add_argument("--languages", nargs="+", choices=LANGUAGES, default=LANGUAGES)
    parser.add_argument("--threads", type=int, default=6)
    parser.add_argument("--beam", type=int, default=2)
    parser.add_argument("--batch", type=int, default=64)
    parser.add_argument("--extra", type=Path)
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    texts = list(sources(json.loads(args.snapshot.read_text(encoding="utf-8"))))
    if args.extra:
        texts.extend(json.loads(args.extra.read_text(encoding="utf-8")))
    parts = {s: split_text(s) for s in texts}
    encoder = sentencepiece.SentencePieceProcessor(model_file=str(MODEL / "sentencepiece.bpe.model"))
    engine = ctranslate2.Translator(str(MODEL), device=args.device,
        compute_type="float16" if args.device == "cuda" else "int8", intra_threads=args.threads)
    simplify = OpenCC("t2s")
    tokens = {x: ["__es__", *encoder.encode(x, out_type=str), "</s>"]
              for x in dict.fromkeys(p for segments in parts.values() for p, translate in segments if translate)}
    for lang in args.languages:
        log = WORK / (lang + ".jsonl")
        previous = dict(json.loads(line) for line in log.read_text(encoding="utf-8").splitlines()) if log.exists() else {}
        todo = sorted((x for x in tokens if x not in previous), key=lambda x: len(tokens[x]))
        print(lang, "pending", len(todo), "texts", len(parts), flush=True)
        start = time.monotonic()
        with log.open("a", encoding="utf-8") as file:
            for pos in range(0, len(todo), args.batch):
                if (WORK / "pause").exists():
                    return
                keys = todo[pos:pos + args.batch]
                result = engine.translate_batch([tokens[k] for k in keys],
                    target_prefix=[[f"__{lang}__"]] * len(keys), beam_size=args.beam,
                    max_decoding_length=max(18, len(tokens[keys[-1]]) * 2 + 8),
                    no_repeat_ngram_size=4)
                for key, row in zip(keys, result, strict=True):
                    out = encoder.decode(row.hypotheses[0][1:]).strip()
                    if lang == "zh":
                        out = simplify.convert(out)
                    previous[key] = out
                    file.write(json.dumps([key, out], ensure_ascii=False) + "\n")
                file.flush()
                if pos % (args.batch * 5) == 0:
                    print(lang, pos + len(keys), "of", len(todo), round(time.monotonic()-start, 1), flush=True)
        translations = {text: "".join((previous[p] or p) if tr else p for p, tr in segments)
                        for text, segments in parts.items()}
        stage = WORK / (lang + ".tmp")
        stage.write_text(json.dumps(translations, ensure_ascii=False), encoding="utf-8")
        os.replace(stage, WORK / (lang + ".json"))
        print(lang, "done", len(translations), round(time.monotonic()-start, 1), flush=True)


if __name__ == "__main__":
    main()
