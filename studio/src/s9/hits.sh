npx esbuild src/s9/hits.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/hits9.mjs --log-level=error && node out/hits9.mjs
