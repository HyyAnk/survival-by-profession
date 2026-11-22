#!/usr/bin/env bash
# Take the newest MP3 Gemini just downloaded, file it into the channel music library and analyze it.
#   bash pipeline/gemini-take.sh <id> <mood> <tags,comma,separated>
set -euo pipefail
cd "$(dirname "$0")/.."
ID="$1"; MOOD="$2"; TAGS="${3:-}"
DL="${DOWNLOADS:-$HOME/Downloads}"
SRC=$(find "$DL" -maxdepth 1 -name '*.mp3' -mmin -10 -printf '%T@ %p\n' 2>/dev/null | sort -nr | head -1 | cut -d' ' -f2-)
if [ -z "$SRC" ]; then echo "no MP3 downloaded in the last 10 min in $DL" >&2; exit 2; fi
mkdir -p channel/audio/bgm/_incoming
mv "$SRC" "channel/audio/bgm/_incoming/$ID.mp3"
echo "took: $(basename "$SRC") → $ID"
node pipeline/audio-lib.mjs import "channel/audio/bgm/_incoming/$ID.mp3" --mood "$MOOD" --id "$ID" --tags "$TAGS" \
  --source "Gemini app (Lyria) 3.1 Pro — Google AI Pro" --license "Google Gemini terms (user account)"
python pipeline/analyze-music.py "channel/audio/bgm/$MOOD/$ID.mp3" 2>/dev/null | python -c "import sys,json; d=json.loads(sys.stdin.read()); print({k:d[k] for k in ['duration_s','lufs','lra','tempo_bpm','speech_band_share','vocal_words','jumps_s','verdict']})"
