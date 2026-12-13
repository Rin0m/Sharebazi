// Spiele-Registry.
// Jedes Spiel ist ein Objekt mit:
//   min, max                        – erlaubte Spielerzahl (Menschen + Computer)
//   bots / fillSeats                – Computer darf mitspielen / füllt freie Plätze
//   create(playerIds, options)      – Startzustand
//   action(state, playerId, data)   – Zug verarbeiten (ungültig: throw new Error("..."))
//   view(state, playerId)           – was DIESER Spieler sehen darf
//   turnOf(state)                   – wer dran ist (für den Computer)
//   botMove(state, botId)           – Zug des Computers
//   timer(state) / onTimer(state)   – zeitgesteuerte Phasen (optional)
//   event(state, playerId, data)    – schnelle Live-Ereignisse, z. B. Zeichnen (optional)
//   onLeave(state, playerId)        – Spieler geht: neuer Zustand oder null = zurück zur Lobby
import { chess, BOT_ID } from "./chess.js";
import { codenames } from "./codenames.js";
import { spy } from "./spy.js";
import { mafia } from "./mafia.js";
import { draw } from "./draw.js";
import { backgammon } from "./backgammon.js";
import { ludo } from "./ludo.js";
import { esmfamil } from "./esmfamil.js";
import { cards } from "./cards.js";
import { sudoku } from "./sudoku.js";
import { codebreaker } from "./codebreaker.js";

export { BOT_ID };

export const GAMES = { chess, codenames, spy, mafia, draw, backgammon, ludo, esmfamil, cards, sudoku, codebreaker };
