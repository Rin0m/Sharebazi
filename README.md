# شهربازی – Spieleraum für Telegram

Node.js + Socket.IO + grammY. Räume, Lobby, Einladungslinks, Echtzeit.

## Lokal testen (ohne Telegram)
```
npm install
npm run dev        # http://localhost:3000
```
Zweiten Spieler simulieren: zweites Browserfenster (privat) öffnen und mit Code beitreten.

## Auf Render veröffentlichen
1. Projekt auf GitHub hochladen.
2. Render → New → Web Service → Repo wählen.
   - Build Command: `npm install`
   - Start Command: `npm start`
3. Environment Variables:
   - `BOT_TOKEN` = Token von @BotFather
   - `PUBLIC_URL` = deine Render-URL, z. B. `https://shahrbazi.onrender.com` (ohne `/` am Ende)
   - `BOT_USERNAME` = `Opwl_bot`
4. In @BotFather → dein Bot → **Mini Apps** → Main App aktivieren und die `PUBLIC_URL` eintragen.
   Erst dann funktionieren Einladungslinks wie `t.me/Opwl_bot?startapp=CODE`.

Der Server setzt Webhook und Menü-Button beim Start automatisch.

## Struktur
```
server.js            Bot, Login-Prüfung, Räume, Timer, Computer-Spieler
games/<spiel>.js     Spielregeln pro Spiel (Server)
games/index.js       Liste aller Spiele
public/app.js        Mini App: Räume, Lobby, Designs
public/games/*.js    Anzeige pro Spiel (Browser)
public/i18n.js       Texte fa/de/en + Spieleliste
```

Spiele: Schach, Codenames, Spion, Mafia, Montagsmaler, Backgammon, Mensch ärgere dich nicht, Stadt-Land-Fluss.

## Neues Spiel einbauen
In `games/` eine Datei mit `min`, `max`, `create`, `action`, `view` anlegen
und in `games/index.js` eintragen. Im Client `renderGame()` in `public/app.js` ausbauen.
