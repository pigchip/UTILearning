# Chino 100 · Práctica

Práctica de escritura de la Lección 8 (Básico 2): marca las palabras que no conoces
y escribe cada una varias veces en pinyin y en hanzi (5 por defecto, configurable),
con audio, IME de pinyin integrado y resumen de errores. Funciona sin conexión (PWA).

Publicada en https://utilearning.com/chino-100-practice/ como parte del deploy de
UTILearning (`.github/workflows/pages.yml`).

```sh
npm ci
npm run dev      # http://localhost:5173/chino-100-practice/
npm run build    # dist/
npm run audio    # regenera public/audio con edge-tts (Python)
```

## Créditos

- Diccionario del IME (`public/ime.json`) derivado de
  [CC-CEDICT](https://cc-cedict.org/), licencia CC BY-SA 4.0.
- Audio generado con voces neuronales de Microsoft Edge TTS.
- Fuentes Noto Sans / Noto Sans SC (SIL Open Font License) vía Fontsource.
