#!/bin/sh
# Rebuild the soundtrack.
cd "$(dirname "$0")" && node sound.mjs && ffmpeg -y -loglevel error -i audio/fight.wav -af "loudnorm=I=-16:TP=-1.5:LRA=14" -ar 48000 -c:a aac -b:a 192k audio/fight.m4a
