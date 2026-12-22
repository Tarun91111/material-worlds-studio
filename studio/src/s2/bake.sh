# bakes the physics of part 2 (run from studio/): sh src/s2/bake.sh pour | break [seed] [how many]
npx esbuild src/s2/bake.mjs --bundle --platform=node --format=esm --outfile=out/bake2.mjs --log-level=error --external:three && node out/bake2.mjs "$@"
