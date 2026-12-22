npx esbuild src/s7/hits.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/hits7.mjs --log-level=error && node out/hits7.mjs
