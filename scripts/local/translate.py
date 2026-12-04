"""Line-delimited, local-only translation worker. No text is written to disk."""
import json
import re
import sys
from pathlib import Path
from collections import OrderedDict

import ctranslate2
import sentencepiece
from opencc import OpenCC

model = Path(__file__).resolve().parents[2] / ".tools/translator/model"
encoder = sentencepiece.SentencePieceProcessor(model_file=str(model / "sentencepiece.bpe.model"))
translator = ctranslate2.Translator(str(model), device="cpu", compute_type="int8", intra_threads=4)
simplify = OpenCC("t2s")

def translate(texts, lang):
    chunks, owners = [], []
    for index, text in enumerate(texts):
        for sentence in re.split(r"(?<=[.!?。])\s+", text):
            tokens = encoder.encode(sentence, out_type=str)
            for start in range(0, len(tokens), 160):
                chunks.append(["__es__", *tokens[start:start+160], "</s>"])
                owners.append(index)
    prefix = f"__{lang}__"
    outputs = translator.translate_batch(chunks, target_prefix=[[prefix] for _ in chunks],
                                         beam_size=2, max_batch_size=16, max_decoding_length=280,
                                         no_repeat_ngram_size=4)
    result = [[] for _ in texts]
    for owner, output in zip(owners, outputs):
        result[owner].append(encoder.decode(output.hypotheses[0][1:]))
    joined = [" ".join(parts) for parts in result]
    return [simplify.convert(text) for text in joined] if lang == "zh" else joined

cache = OrderedDict()
for line in sys.stdin:
    job = json.loads(line)
    try:
        lang = job["lang"]
        keys = [(lang, text) for text in job["texts"]]
        missing = [key for key in dict.fromkeys(keys) if key not in cache]
        if missing:
            cache.update(zip(missing, translate([text for _,text in missing],lang)))
        reply = {"id": job["id"], "texts": [cache[key] for key in keys]}
        for key in keys:
            cache.move_to_end(key)
        while len(cache)>8000:
            cache.popitem(last=False)
    except Exception:
        reply = {"id": job["id"], "error": True}
    print(json.dumps(reply), flush=True)
