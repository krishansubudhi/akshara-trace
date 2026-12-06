# Akshara

A free letter-tracing game for kids learning Indian scripts: Hindi/Marathi (Devanagari), Odia, Bengali/Assamese, Gujarati, Punjabi (Gurmukhi), Tamil, Telugu, Kannada and Malayalam.

Pick a script, hear the letter, trace it with a finger, earn up to three stars. Everything runs in the browser; progress is stored in `localStorage`. No backend, no tracking.

Live: https://krishansubudhi.github.io/akshara-trace/

## How the scoring works
The letter (Noto Sans) and the child's strokes are both rasterised onto a 96×96 grid.
*Coverage* is the share of letter cells the ink went over; *on the line* is the share of ink that stayed within a few cells of the letter. Both have to be high for stars, so scribbling over the whole board does not pass.

## Develop
```
npm install
npm run dev      # local
npm test         # types + letter/score tests + production build
```
Deployed by pushing `dist/` to the `gh-pages` branch.
