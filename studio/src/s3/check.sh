npx esbuild src/s3/check.ts --bundle --platform=node --format=esm --external:three --outfile=out/check3.mjs --log-level=error && node out/check3.mjs
