npx esbuild src/s6/hits.mjs --bundle --platform=node --format=esm --external:three --outfile=out/hits6.mjs --log-level=error && node out/hits6.mjs
