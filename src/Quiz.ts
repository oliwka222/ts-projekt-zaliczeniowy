import type {Quiz, StanSesji, Pytanie, WynikSesji} from "./models/models";
import {
    rozpocznijSesje,
    wznowSesje,
    zakonczSesje
} from "./storage/lokalnaSesja";

function losuj(tablica: number[]): number[] {
    return [...tablica].sort(() => Math.random() - 0.5);
}

export function zapiszSesje(sesja: StanSesji): void {
    localStorage.setItem(
        `sesja_${sesja.quizId}`,
        JSON.stringify(sesja)
    );
}

export function startQuiz(quiz: Quiz): StanSesji {
    const sesja = rozpocznijSesje(quiz);
    if (quiz.ustawienia.losujPytania) {
        sesja.kolejnoscPytan = losuj(sesja.kolejnoscPytan);
    }
    sesja.kolejnoscOdpowiedzi = quiz.pytania.map(pytanie => {
        const indeksy = pytanie.odpowiedzi.map((_, i) => i);
        return quiz.ustawienia.losujOdpowiedzi
            ? losuj(indeksy)
            : indeksy;
    });
    zapiszSesje(sesja);
    return sesja;
}

export function wznowQuiz(quiz: Quiz): StanSesji {
    const sesja = wznowSesje(quiz.id);
    if (!sesja.kolejnoscOdpowiedzi) {
        sesja.kolejnoscOdpowiedzi = quiz.pytania.map(
            p => p.odpowiedzi.map((_, i) => i)
        );
    }
    sesja.czasRozpoczeciaPytania = new Date().toISOString();
    zapiszSesje(sesja);
    return sesja;
}

export function pobierzPytanie(
    quiz: Quiz,
    sesja: StanSesji
): Pytanie {
    const indeks = sesja.kolejnoscPytan[sesja.aktualnePytanie];
    const pytanie = quiz.pytania[indeks];
    const kolejnosc = sesja.kolejnoscOdpowiedzi?.[indeks]
        ?? pytanie.odpowiedzi.map((_, i) => i);
    return {
        ...pytanie,
        odpowiedzi: kolejnosc.map(i => pytanie.odpowiedzi[i]),
        poprawna: kolejnosc.indexOf(pytanie.poprawna)
    };
}

function pobierzOdpowiedz(
    quiz: Quiz,
    sesja: StanSesji
) {
    const indeks = sesja.kolejnoscPytan[sesja.aktualnePytanie];
    const id = quiz.pytania[indeks].id;
    return sesja.odpowiedzi.find(o => o.pytanieId === id)!;
}

export function wybierzOdpowiedz(
    quiz: Quiz,
    sesja: StanSesji,
    indeks: number
): void {
    const pytanie = pobierzPytanie(quiz, sesja);
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);
    if (odpowiedz.isZatwierdzona) return;
    if (sprawdzLimitCzasu(quiz, sesja)) return;
    if (indeks < 0 || indeks >= pytanie.odpowiedzi.length) return;
    const numer = sesja.kolejnoscPytan[sesja.aktualnePytanie];
    const kolejnosc = sesja.kolejnoscOdpowiedzi![numer];
    odpowiedz.wybranaOdpowiedz = kolejnosc[indeks];
    zapiszSesje(sesja);
}

export function zatwierdzOdpowiedz(
    quiz: Quiz,
    sesja: StanSesji
): boolean {
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);
    const indeks = sesja.kolejnoscPytan[sesja.aktualnePytanie];
    const pytanie = quiz.pytania[indeks];
    if (odpowiedz.isZatwierdzona ||
        odpowiedz.wybranaOdpowiedz === null) {
        return false;
    }
    if (sprawdzLimitCzasu(quiz, sesja)) return false;
    zapiszCzasPytania(quiz, sesja);
    odpowiedz.isZatwierdzona = true;
    zapiszSesje(sesja);
    return odpowiedz.wybranaOdpowiedz === pytanie.poprawna;
}

export function pozostalyCzas(
    quiz: Quiz,
    sesja: StanSesji
): number {
    const limit = quiz.ustawienia.limitCzasuSek;
    if (limit === undefined) return Infinity;
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);
    if (odpowiedz.isZatwierdzona) return 0;
    const start = new Date(sesja.czasRozpoczeciaPytania).getTime();
    const teraz = Date.now();
    const uplynelo = Math.floor((teraz - start) / 1000);
    return Math.max(0, limit - odpowiedz.czasSekundy - uplynelo);
}

export function zapiszCzasPytania(
    quiz: Quiz,
    sesja: StanSesji
): void {
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);
    if (odpowiedz.isZatwierdzona) return;
    const start = new Date(sesja.czasRozpoczeciaPytania).getTime();
    const uplynelo = Math.max(
        0,
        Math.floor((Date.now() - start) / 1000)
    );
    const limit = quiz.ustawienia.limitCzasuSek;
    odpowiedz.czasSekundy += uplynelo;
    if (limit !== undefined && odpowiedz.czasSekundy >= limit) {
        odpowiedz.czasSekundy = limit;
        odpowiedz.wybranaOdpowiedz = null;
        odpowiedz.isZatwierdzona = true;
    }
    sesja.czasRozpoczeciaPytania = new Date().toISOString();
    zapiszSesje(sesja);
}

export function sprawdzLimitCzasu(
    quiz: Quiz,
    sesja: StanSesji
): boolean {
    if (pozostalyCzas(quiz, sesja) > 0) return false;
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);
    if (odpowiedz.isZatwierdzona) return false;
    const limit = quiz.ustawienia.limitCzasuSek;
    if (limit === undefined) return false;
    odpowiedz.czasSekundy = limit;
    odpowiedz.wybranaOdpowiedz = null;
    odpowiedz.isZatwierdzona = true;
    zapiszSesje(sesja);
    return true;
}

export function nastepnePytanie(
    quiz: Quiz,
    sesja: StanSesji
): void {
    if (sesja.aktualnePytanie >= sesja.kolejnoscPytan.length - 1) {
        return;
    }
    zapiszCzasPytania(quiz, sesja);
    sesja.aktualnePytanie++;
    sesja.czasRozpoczeciaPytania = new Date().toISOString();
    zapiszSesje(sesja);
}

export function poprzedniePytanie(
    quiz: Quiz,
    sesja: StanSesji
): void {
    if (sesja.aktualnePytanie <= 0) return;
    zapiszCzasPytania(quiz, sesja);
    sesja.aktualnePytanie--;
    sesja.czasRozpoczeciaPytania = new Date().toISOString();
    zapiszSesje(sesja);
}

export function czyMoznaZakonczyc(sesja: StanSesji): boolean {
    return sesja.odpowiedzi.every(o => o.isZatwierdzona);
}

export function zakonczQuiz(
    quiz: Quiz,
    sesja: StanSesji
): WynikSesji {
    if (!czyMoznaZakonczyc(sesja)) {
        throw new Error("Odpowiedz na wszystkie pytania!");
    }
    return zakonczSesje(quiz, sesja);
}

export function utworzQuizBlednych(
    quiz: Quiz,
    wynik: WynikSesji
): Quiz {
    const bledne = quiz.pytania.filter(pytanie => {
        const odpowiedz = wynik.odpowiedzi.find(
            o => o.pytanieId === pytanie.id
        );
        return odpowiedz &&
            (
                odpowiedz.wybranaOdpowiedz === null ||
                odpowiedz.wybranaOdpowiedz !== pytanie.poprawna
            );
    });
    return {
        ...quiz,
        id: quiz.id + "-powtorka",
        tytul: quiz.tytul + " - powtorka",
        pytania: bledne
    };
}
