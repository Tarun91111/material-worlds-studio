npx esbuild src/s8/hits.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/hits8.mjs --log-level=error && node out/hits8.mjs
