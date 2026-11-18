
// const app = document.getElementById('app');
// if (!(app instanceof HTMLElement)) {
//   throw new Error('Brak elementu #app w index.html');
// }
//
// app.textContent = 'Quiz wiedzy — szkielet gotowy.';

import { Quiz, Pytanie, Ustawienia } from "./model";
import {rozpocznijSesje, wznowSesje, zakonczSesje} from "./lokalnaSesja";
import daneQuizu from "./quizy.json";

const quiz: Quiz = daneQuizu;

