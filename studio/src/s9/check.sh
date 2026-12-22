npx esbuild src/s9/check.ts --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/check9.mjs --log-level=error && node out/check9.mjs
