npx esbuild src/s5/hits.mjs --bundle --platform=node --format=esm --external:three --outfile=out/hits5.mjs --log-level=error && node out/hits5.mjs
