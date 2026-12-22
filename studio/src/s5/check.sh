npx esbuild src/s5/check.ts --bundle --platform=node --format=esm --external:three --outfile=out/check5.mjs --log-level=error && node out/check5.mjs
