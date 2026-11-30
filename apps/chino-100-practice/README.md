# Chino 100 · Práctica

Práctica de escritura con 20 frases originales (y su respuesta) sobre salud y rutinas,
inspiradas en el vocabulario de Chino 100 · Lección 8 (Básico 2): marca las palabras que no conoces
y escribe cada una varias veces en pinyin y en hanzi (5 por defecto, configurable),
con audio, IME de pinyin integrado y resumen de errores. Funciona sin conexión (PWA).

Publicada en https://utilearning.com/chino-100-practice/ como parte del deploy de
UTILearning (`.github/workflows/pages.yml`).

```sh
npm ci
npm run dev      # http://localhost:5173/chino-100-practice/
npm run build    # dist/
npm run audio    # regenera public/audio con Kokoro (Python 3.10-3.12, ver scripts/gen-audio.py)
```

## Créditos

- Diccionario del IME (`public/ime.json`) derivado de
  [CC-CEDICT](https://cc-cedict.org/), licencia CC BY-SA 4.0.
- Audio generado sin conexión con [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)
  (modelo y voces Apache-2.0): chino `zf_xiaoxiao` / `zm_yunxi`, español `ef_dora` / `em_alex`
  (voz femenina / masculina).
- Fuentes Noto Sans / Noto Sans SC (SIL Open Font License) vía Fontsource.

## Licencia del contenido / Content license

El código sigue la licencia MIT del repositorio. Las frases, respuestas,
traducciones y el diccionario (`src/data/lesson8.json`, `src/data/dictionary.json`)
son obra original de Andrés Miguel Guzmán Cruz, inspirada en el vocabulario de
Chino 100 · Lección 8 (usado con permiso del titular del curso), y se publican bajo
[CC BY 4.0](../../LICENSES/CC-BY-4.0.txt). El audio de `public/audio` se genera con
Kokoro y voces abiertas (ver Créditos) y también se publica bajo CC BY 4.0.

The code follows the repository's MIT license. The sentences, replies,
translations and dictionary (`src/data/lesson8.json`, `src/data/dictionary.json`)
are original work by Andrés Miguel Guzmán Cruz, inspired by the vocabulary of
Chino 100 Lesson 8 (used with the course owner's permission), and are released
under [CC BY 4.0](../../LICENSES/CC-BY-4.0.txt). The audio in `public/audio` is
generated with Kokoro and open voices (see Créditos) and is also released under
CC BY 4.0.
