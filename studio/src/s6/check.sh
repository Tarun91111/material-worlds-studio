npx esbuild src/s6/check.ts --bundle --platform=node --format=esm --external:three --outfile=out/check6.mjs --log-level=error && node out/check6.mjs
