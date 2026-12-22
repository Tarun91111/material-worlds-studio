npx esbuild src/s10/hits.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/hits10.mjs --log-level=error && node out/hits10.mjs
