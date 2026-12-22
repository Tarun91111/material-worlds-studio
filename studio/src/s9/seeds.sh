# looks for a good crowd: four searches side by side, then bakes the best. usage (from studio/): sh src/s9/seeds.sh
npx esbuild src/s9/bake.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/bake9.mjs --log-level=error
for a in 1 5 9 13; do node out/bake9.mjs $a 4 score > out/seed_$a.txt & done; wait
cat out/seed_*.txt; best=$(cat out/seed_*.txt | sort -k4 -g -r | head -1 | cut -d' ' -f2); echo "best $best"; node out/bake9.mjs $best 1
