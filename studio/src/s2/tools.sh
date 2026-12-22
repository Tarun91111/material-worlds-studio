# hits list for the sound part (from studio/): sh src/s2/tools.sh
npx esbuild src/s2/hits.mjs --bundle --platform=node --format=esm --external:three --outfile=out/hits2.mjs --log-level=error && node out/hits2.mjs
