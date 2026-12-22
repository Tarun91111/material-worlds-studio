npx esbuild src/s9/bake.mjs --bundle --platform=node --format=esm --external:three --external:remotion --outfile=out/bake9.mjs --log-level=error && node out/bake9.mjs "$@"
