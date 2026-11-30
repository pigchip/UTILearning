"""Build public/ime.json for the in-page pinyin IME (toneless pinyin -> hanzi candidates).

Sources (downloaded to scripts/.cache):
  - CC-CEDICT (CC BY-SA 4.0, https://www.mdbg.net/chinese/dictionary?page=cc-cedict) for words + pinyin
  - jieba dict.txt (MIT, https://github.com/fxsjy/jieba) for word frequencies
  - pypinyin (pip) to demote uncommon readings of polyphonic characters (见 as xian)

Output: { "syllables": [...], "words": { "shen ti": [freq, "身体 审题 ..."], ... } }
Lesson words (src/data/dictionary.json) are always ranked first for their key.

Usage: python scripts/build-ime.py
"""
import json
import re
import unicodedata
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path

from pypinyin import Style, pinyin as default_pinyin

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "scripts" / ".cache"
CEDICT_URL = "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.zip"
JIEBA_URL = "https://raw.githubusercontent.com/fxsjy/jieba/master/jieba/dict.txt"
MAX_LEN = 4
MIN_FREQ_MULTI = 20  # drop rare multi-char words to keep the file small
HAN = re.compile(r"^[\u4e00-\u9fff]+$")


def fetch(url: str, target: Path) -> Path:
    if not target.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, target)
    return target


def toneless(pinyin: str) -> list[str] | None:
    syls = []
    for s in pinyin.lower().replace("u:", "v").split():
        s = re.sub(r"[1-5]$", "", s)
        if not re.fullmatch(r"[a-z]+", s):
            return None
        syls.append(s)
    return syls


def lesson_key(pinyin: str) -> list[str]:
    # "yì diǎn r" -> ["yi", "dian", "r"]
    plain = unicodedata.normalize("NFD", pinyin.lower())
    plain = plain.replace("\u0308", "\u0000")  # keep ü as v
    plain = "".join(c for c in plain if unicodedata.category(c) != "Mn").replace("u\u0000", "v")
    return plain.split()


def main() -> None:
    freq: dict[str, int] = {}
    for line in fetch(JIEBA_URL, CACHE / "jieba.txt").read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) >= 2 and parts[1].isdigit():
            freq[parts[0]] = int(parts[1])

    with zipfile.ZipFile(fetch(CEDICT_URL, CACHE / "cedict.zip")) as z:
        text = z.read("cedict_ts.u8").decode("utf-8")

    entries: dict[str, dict[str, int]] = defaultdict(dict)
    syllables: set[str] = set()
    line_re = re.compile(r"^\S+ (\S+) \[([^\]]+)\]")
    for line in text.splitlines():
        m = line_re.match(line)
        if not m:
            continue
        word, pinyin = m.groups()
        if not HAN.match(word) or len(word) > MAX_LEN:
            continue
        syls = toneless(pinyin)
        if not syls or len(syls) != len(word):
            continue
        syllables.update(syls)
        f = freq.get(word, 0)
        if len(word) == 1 and default_pinyin(word, style=Style.NORMAL)[0][0].replace("ü", "v") != syls[0]:
            f //= 100
        if len(word) > 1 and f < MIN_FREQ_MULTI:
            continue
        key = " ".join(syls)
        entries[key][word] = max(entries[key].get(word, 0), f)

    lesson = json.loads((ROOT / "src" / "data" / "dictionary.json").read_text(encoding="utf-8"))
    boost = max(freq.values()) + 1
    for word, entry in lesson.items():
        syls = lesson_key(entry["pinyin"])
        syllables.update(syls)
        entries[" ".join(syls)][word] = boost

    words = {}
    for key in sorted(entries):
        ranked = sorted(entries[key].items(), key=lambda kv: (-kv[1], len(kv[0])))
        words[key] = [ranked[0][1], " ".join(w for w, _ in ranked)]

    out = ROOT / "public" / "ime.json"
    out.write_text(
        json.dumps({"syllables": sorted(syllables), "words": words}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"{len(words)} keys, {len(syllables)} syllables, {out.stat().st_size // 1024} KB")


main()
