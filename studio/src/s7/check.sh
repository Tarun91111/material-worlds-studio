npx esbuild src/s7/check.ts --bundle --platform=node --format=esm --external:three --outfile=out/check7.mjs --log-level=error && node out/check7.mjs
