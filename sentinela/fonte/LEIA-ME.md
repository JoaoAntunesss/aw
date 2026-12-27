`cena.js` é a fonte da cena 3D. Para gerar `sentinela/cena.js`:
`npm i three@0.170.0 esbuild && npx esbuild cena.js --bundle --minify --format=esm --target=es2020 --outfile=../cena.js`
