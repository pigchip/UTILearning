"""Generate MP3s with Kokoro-82M (open-weight TTS, Apache-2.0, https://huggingface.co/hexgrad/Kokoro-82M):
  - <codes><suffix>.mp3     Chinese pronunciation of each dictionary word and each lesson sentence/reply
  - <codes>.es<suffix>.mp3  Spanish meaning of each dictionary word

One female and one male voice per language (suffix "" and ".m"; must match VOICE_SUFFIX in src/audio.js).
Leading/trailing silence is trimmed so zh -> es plays back to back. Stale MP3s are removed.

Requires Python 3.10-3.12:
  pip install "kokoro>=0.9.4" "misaki[zh]>=0.9.4" soundfile imageio-ffmpeg
  python scripts/gen-audio.py
"""
import json
import re
import subprocess
import tempfile
import warnings
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import soundfile as sf
from kokoro import KModel, KPipeline

warnings.filterwarnings("ignore")

ROOT = Path(__file__).resolve().parent.parent
REPO_ID = "hexgrad/Kokoro-82M"
SAMPLE_RATE = 24000
VOICES = {
    "": {"zh": "zf_xiaoxiao", "es": "ef_dora"},
    ".m": {"zh": "zm_yunxi", "es": "em_alex"},
}

# Strip silence at start, then reverse/strip/reverse to trim the end; keep a short tail.
TRIM_FILTER = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse"
)


def audio_name(text: str, suffix: str = "") -> str:
    # Must match audioName() in src/audio.js
    return "-".join(f"{ord(c):x}" for c in text) + suffix + ".mp3"


def spanish_text(meaning: str) -> str:
    return re.sub(r"\s*\([^)]*\)", "", meaning).strip()


def save(pipeline: KPipeline, voice: str, text: str, target: Path) -> None:
    if target.exists() and target.stat().st_size > 0:
        return
    audio = np.concatenate([r.audio.numpy() for r in pipeline(text, voice=voice)])
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "out.wav"
        sf.write(wav, audio, SAMPLE_RATE)
        subprocess.run(
            [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(wav),
             "-af", TRIM_FILTER, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", str(target)],
            check=True,
        )
    print("ok", target.name, text)


def main() -> None:
    words = json.loads((ROOT / "src" / "data" / "dictionary.json").read_text(encoding="utf-8"))
    lesson = json.loads((ROOT / "src" / "data" / "lesson8.json").read_text(encoding="utf-8"))
    sentences = ["".join(s[k]) for sec in lesson["sections"] for s in sec["sentences"] for k in ("q", "a")]
    out = ROOT / "public" / "audio"
    out.mkdir(parents=True, exist_ok=True)
    model = KModel(repo_id=REPO_ID).eval()
    zh = KPipeline(lang_code="z", repo_id=REPO_ID, model=model)
    es = KPipeline(lang_code="e", repo_id=REPO_ID, model=model)
    expected = set()
    for suffix, voice in VOICES.items():
        for word, entry in words.items():
            for pipeline, v, text, name in (
                (zh, voice["zh"], word, audio_name(word, suffix)),
                (es, voice["es"], spanish_text(entry["meaning"]), audio_name(word, ".es" + suffix)),
            ):
                save(pipeline, v, text, out / name)
                expected.add(name)
        for sentence in sentences:
            name = audio_name(sentence, suffix)
            save(zh, voice["zh"], sentence, out / name)
            expected.add(name)
    for stale in out.glob("*.mp3"):
        if stale.name not in expected:
            stale.unlink()
            print("removed", stale.name)


if __name__ == "__main__":
    main()
