npx esbuild src/s3/hits.mjs --bundle --platform=node --format=esm --external:three --outfile=out/hits3.mjs --log-level=error && node out/hits3.mjs
