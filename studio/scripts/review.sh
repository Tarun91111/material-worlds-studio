#!/bin/sh
# usage: sh scripts/review.sh <samples> <cols> <ids>   half-scale test render + review sheet in out/v.jpg
node scripts/stills.mjs out/t 0.5 $1 $3 2>&1 | grep -vE "X4122|X4008"
f=""; for i in $(echo $3 | tr , ' '); do f="$f $(ls out/t/${i}_*.png)"; done
python scripts/view.py out/v.jpg $2 900 $f
