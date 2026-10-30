# Mimi & The Magic Box (Mimi e la Scatola Magica) 🐱📦

Videogioco educativo per bambini di 6 anni per apprendere le preposizioni di luogo in lingua inglese e italiana:
- **ON** / *Sopra*
- **IN** / *Dentro*
- **UNDER** / *Sotto*
- **IN FRONT OF** / *Davanti a*
- **BEHIND** / *Dietro*
- **NEXT TO** / *Accanto a*
- **BETWEEN** / *In mezzo a / Tra*

## 🌐 Gioco Online (Versione pubblicata e verificata)
- **URL di produzione:** [https://mimi-preposizioni.pages.dev/](https://mimi-preposizioni.pages.dev/)

## 🎮 Modalità di Gioco
1. **Esplora & Ascolta**: Tocca le schede delle 7 preposizioni per vedere Mimi posizionarsi e ascoltare la pronuncia madrelingua in inglese 🇬🇧 e in italiano 🇮🇹.
2. **Dov'è Mimi? (Quiz)**: Mimi si nasconde casualmente in una posizione e il bambino deve scegliere la parola corretta per guadagnare stelle ⭐.
3. **Metti Mimi al posto! (Missione)**: La voce e il banner chiedono di mettere Mimi in un punto specifico (es. *"Put Mimi UNDER the box!"*), e il bambino tocca il bersaglio lampeggiante corrispondente.

## 🛠️ Sviluppo e Architettura
- **Stack:** TypeScript strict, Pure ESM, Node >=22.18, esbuild.
- **Audio:** Sintesi procedurale Web Audio API (jingle di vittoria, miagolio, suoni di interazione) + Web Speech API (voci en-US / it-IT con sblocco su gesto utente).
- **Grafica:** Vettoriale SVG autonoma a livelli (zero dipendenze da immagini esterne).
- **Hosting:** Cloudflare Pages (Direct Upload).

### Comandi
```sh
npm install
npm run typecheck
npm run test
npm run build
npm run deploy
node scripts/verify-live.js
```
