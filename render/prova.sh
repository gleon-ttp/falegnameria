#!/bin/bash
# costruisce la pagina di prova in docs/prova, nascosta ai motori di ricerca; il sito principale non si tocca
cd "$(dirname "$0")/.."; npx vite build --outDir docs/prova --emptyOutDir 2>&1 | grep -i "error"; sed -i '0,/<head>/s//<head><meta name="robots" content="noindex">/' docs/prova/index.html; du -sh docs/prova
