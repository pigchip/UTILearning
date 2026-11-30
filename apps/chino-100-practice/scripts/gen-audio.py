"""Generate MP3s with Piper (open-source, offline TTS, https://github.com/OHF-Voice/piper1-gpl):
  - <codes>.mp3     Chinese pronunciation of each dictionary word and each lesson sentence/reply
  - <codes>.es.mp3  Spanish meaning of each dictionary word

Voices (downloaded to PIPER_DATA, default %LOCALAPPDATA%/piper-voices or ~/.local/share/piper-voices):
  - zh_CN-chaowen-medium  dataset CC0, fine-tuned from Hi-Fi TTS (CC BY 4.0)
  - es_MX-ald-medium      dataset Unlicense, fine-tuned from a CC0 base model

Leading/trailing silence is trimmed so zh -> es plays back to back. Stale MP3s are removed.

Usage: pip install "piper-tts[zh]>=1.5" imageio-ffmpeg && python scripts/gen-audio.py
"""
import json
import os
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import imageio_ffmpeg
from piper import PiperVoice, SynthesisConfig
from piper.download_voices import download_voice

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("PIPER_DATA") or Path(os.environ.get("LOCALAPPDATA", Path.home() / ".local" / "share")) / "piper-voices")
ZH_VOICE, ES_VOICE = "zh_CN-chaowen-medium", "es_MX-ald-medium"
ZH_CONFIG = SynthesisConfig(length_scale=1.15)  # a bit slower for learners
ES_CONFIG = SynthesisConfig()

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


def load(name: str) -> PiperVoice:
    model = DATA / f"{name}.onnx"
    if not model.exists():
        DATA.mkdir(parents=True, exist_ok=True)
        download_voice(name, DATA)
    return PiperVoice.load(model)


def save(voice: PiperVoice, config: SynthesisConfig, text: str, target: Path) -> None:
    if target.exists() and target.stat().st_size > 0:
        return
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "out.wav"
        with wave.open(str(wav), "wb") as w:
            voice.synthesize_wav(text, w, syn_config=config)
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
    zh, es = load(ZH_VOICE), load(ES_VOICE)
    expected = set()
    for word, entry in words.items():
        for voice, config, text, suffix in ((zh, ZH_CONFIG, word, ""), (es, ES_CONFIG, spanish_text(entry["meaning"]), ".es")):
            target = out / audio_name(word, suffix)
            save(voice, config, text, target)
            expected.add(target.name)
    for sentence in sentences:
        target = out / audio_name(sentence)
        save(zh, ZH_CONFIG, sentence, target)
        expected.add(target.name)
    for stale in out.glob("*.mp3"):
        if stale.name not in expected:
            stale.unlink()
            print("removed", stale.name)


if __name__ == "__main__":
    main()
