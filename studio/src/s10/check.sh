npx esbuild src/s10/check.ts --bundle --platform=node --format=esm --external:three --external:remotion --loader:.json=json --outfile=out/check10.mjs --log-level=error && node out/check10.mjs
