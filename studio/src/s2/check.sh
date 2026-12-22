npx esbuild src/s2/check.ts --bundle --platform=node --format=esm --external:three --outfile=out/check2.mjs --log-level=error && node out/check2.mjs
