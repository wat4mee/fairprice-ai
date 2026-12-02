"""Связывание сырых названий с каталогом, без меток тестовой выборки."""
from __future__ import annotations

import re
import unicodedata

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

from ml.llm import DATA, digest, read_json, save_json

CYRILLIC = str.maketrans(dict(zip("абвгдеёжзийклмнопрстуфхцчшщъыьэюяқғҳў",
                                  ("a","b","v","g","d","e","yo","j","z","i","y","k","l","m","n","o","p","r","s","t","u","f","h","ts","ch","sh","sh","","i","","e","yu","ya","q","g","h","o"))))
PACK = re.compile(r"(?<!\w)\d+(?:[.,]\d+)?\s*(?:kg|кг|ml|мл|mg|мг|л|l|g|г|dona|шт|pcs)\b", re.I)


def normalize(text):
    value = unicodedata.normalize("NFKC", text).casefold()
    value = PACK.sub(" ", value).translate(CYRILLIC)
    return " ".join(re.findall(r"[a-z0-9]+", value))


def assign(similarities, aliases, threshold, margin):
    result = []
    for row in similarities:
        best = {}
        for family, score in zip(aliases, row):
            best[family] = max(best.get(family, -1), float(score))
        ordered = sorted(best.items(), key=lambda pair: (-pair[1], pair[0]))
        label, confidence = ordered[0]
        gap = confidence - ordered[1][1] if len(ordered) > 1 else 1
        result.append({"family_id": label if confidence >= threshold and gap >= margin else None,
                       "confidence": round(confidence, 4)})
    return result


def tfidf(raw, catalog):
    aliases, refs = zip(*catalog)
    vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)
    reference = vec.fit_transform([normalize(t) for t in refs])
    queries = vec.transform([normalize(t) for t in raw])
    return assign((queries @ reference.T).toarray(), aliases, .35, .025)


def embedding(raw, catalog, client, path=DATA / "matching_embeddings.json"):
    cache = read_json(path)
    model = client.model("embedContent") if client else None
    model = model or cache.get("model")
    if not model:
        return None
    aliases, refs = zip(*catalog)
    texts = list(dict.fromkeys(normalize(s) for s in [*refs, *raw]))
    vectors = cache.get("vectors", {}) if cache.get("model") == model else {}
    pending = [text for text in texts if digest([model, "SEMANTIC_SIMILARITY", text]) not in vectors]
    for offset in range(0, len(pending), 50):
        if not client or not client.keys:
            return None
        batch = pending[offset:offset + 50]
        requests = [{"model": model, "content": {"parts": [{"text": text}]}, "taskType": "SEMANTIC_SIMILARITY"}
                    for text in batch]
        reply = client.request("POST", model + ":batchEmbedContents", json={"requests": requests})
        embeddings = (reply or {}).get("embeddings", [])
        if len(embeddings) != len(batch):
            return None
        for text, item in zip(batch, embeddings):
            value = item.get("values") if isinstance(item, dict) else None
            if not isinstance(value, list) or not value or not all(type(n) in (int, float) and np.isfinite(n) for n in value):
                return None
            vectors[digest([model, "SEMANTIC_SIMILARITY", text])] = value
        save_json(path, {"model": model, "vectors": vectors})
    def matrix(strings):
        arr = np.asarray([vectors[digest([model, "SEMANTIC_SIMILARITY", normalize(s)])] for s in strings], dtype=float)
        norm = np.linalg.norm(arr, axis=1, keepdims=True)
        if arr.ndim != 2 or not np.all(np.isfinite(norm)) or np.any(norm == 0):
            raise ValueError("invalid vectors")
        return arr / norm
    try:
        return assign(matrix(raw) @ matrix(refs).T, aliases, .68, .015)
    except (ValueError, TypeError):
        return None
