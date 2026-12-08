#!/bin/bash
# Prepend thumbnail.jpg as frame 1 (one 30fps frame) -> <video>-cover-frame.mp4
# Usage: tools/cover_frame.sh <video-folder>/late-to-vice-<slug>.mp4
set -e
v="$1"; d=$(dirname "$v"); out="${v%.mp4}-cover-frame.mp4"
ffmpeg -y -loglevel error -loop 1 -framerate 30 -t 0.0334 -i "$d/thumbnail.jpg" -i "$v" -filter_complex \
 "[0:v]scale=1080:1920,setsar=1,format=yuv420p,fps=30[c];[1:v]setsar=1,format=yuv420p,fps=30[m];[c][m]concat=n=2:v=1:a=0[v];[1:a]adelay=33:all=1[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$out"
echo "wrote $out"
