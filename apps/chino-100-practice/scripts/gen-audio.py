"""Generate MP3s per dictionary word using Microsoft Edge neural TTS:
  - <codes>.mp3     Chinese pronunciation
  - <codes>.es.mp3  Spanish meaning

Leading/trailing silence is trimmed (needs imageio-ffmpeg) so zh -> es plays back to back.

Male voices use an extra ".m" suffix (<codes>.m.mp3, <codes>.es.m.mp3).

Usage: python scripts/gen-audio.py
"""
import asyncio
import json
import re
import subprocess
from pathlib import Path

import edge_tts
import edge_tts.communicate as edge_comm

ROOT = Path(__file__).resolve().parent.parent
ZH_VOICE, ZH_RATE = "zh-CN-XiaoxiaoNeural", "-15%"
# Native Spanish voice: multilingual voices read short cognates ("hospital", "no") in English.
ES_VOICE, ES_RATE, ES_LANG = "es-MX-DaliaNeural", "+0%", None
# suffix -> (zh voice, es voice); suffix must match VOICE_SUFFIX in src/audio.js
VOICES = {"": (ZH_VOICE, ES_VOICE), ".m": ("zh-CN-YunxiNeural", "es-MX-JorgeNeural")}

_mkssml = edge_comm.mkssml


def use_lang(lang: str | None) -> None:
    """edge-tts hardcodes xml:lang='en-US'; multilingual voices need it set so short words aren't read as English."""
    if lang is None:
        edge_comm.mkssml = _mkssml
    else:
        edge_comm.mkssml = lambda tc, text: _mkssml(tc, text).replace("xml:lang='en-US'", f"xml:lang='{lang}'", 1)


def audio_name(word: str, suffix: str = "") -> str:
    # Must match audioName() in src/audio.js
    return "-".join(f"{ord(c):x}" for c in word) + suffix + ".mp3"


def spanish_text(meaning: str) -> str:
    return re.sub(r"\s*\([^)]*\)", "", meaning).strip()


# Strip silence at start, then reverse/strip/reverse to trim the end; keep a short tail.
TRIM_FILTER = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse"
)


def trim_silence(target: Path) -> None:
    import imageio_ffmpeg

    tmp = target.with_suffix(".tmp.mp3")
    subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(target),
         "-af", TRIM_FILTER, "-c:a", "libmp3lame", "-b:a", "48k", str(tmp)],
        check=True,
    )
    tmp.replace(target)


async def save(text: str, voice: str, rate: str, target: Path, lang: str | None = None) -> bool:
    if target.exists() and target.stat().st_size > 0:
        return True
    use_lang(lang)
    for attempt in range(6):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(str(target))
            if target.stat().st_size > 0:
                trim_silence(target)
                print("ok", text, target.name)
                return True
        except Exception as exc:  # network errors are common; retry
            print("retry", text, attempt, type(exc).__name__)
        target.unlink(missing_ok=True)
        await asyncio.sleep(2)
    return False


async def main() -> None:
    words = json.loads((ROOT / "src" / "data" / "dictionary.json").read_text(encoding="utf-8"))
    out = ROOT / "public" / "audio"
    out.mkdir(parents=True, exist_ok=True)
    failed = []
    for suffix, (zh_voice, es_voice) in VOICES.items():
        for word, entry in words.items():
            if not await save(word, zh_voice, ZH_RATE, out / audio_name(word, suffix)):
                failed.append(f"{word} ({zh_voice})")
            es_target = out / audio_name(word, ".es" + suffix)
            if not await save(spanish_text(entry["meaning"]), es_voice, ES_RATE, es_target, ES_LANG):
                failed.append(f"{word} ({es_voice})")
    if failed:
        raise SystemExit(f"Failed: {', '.join(failed)}")


asyncio.run(main())
