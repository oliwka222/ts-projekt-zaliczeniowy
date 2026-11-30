
import type {
    Quiz,
    StanSesji,
    Pytanie,
    WynikSesji
} from "../models/models";

import {
    rozpocznijSesje,
    wznowSesje,
    zakonczSesje
} from "../storage/lokalnaSesja";

function zapiszSesje(sesja: StanSesji): void {
    localStorage.setItem(
        `sesja_${sesja.quizId}`,
        JSON.stringify(sesja)
    );
}

function losuj(tablica: number[]): number[] {
    const wynik = [...tablica];

    for (let i = wynik.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [wynik[i], wynik[j]] = [wynik[j], wynik[i]];
    }

    return wynik;
}

function pobierzOdpowiedz(
    quiz: Quiz,
    sesja: StanSesji
) {
    const indeks = sesja.kolejnoscPytan[sesja.aktualnePytanie];
    const pytanie = quiz.pytania[indeks];

    if (!pytanie) {
        throw new Error("Nie znaleziono pytania.");
    }

    const odpowiedz = sesja.odpowiedzi.find(
        element => element.pytanieId === pytanie.id
    );

    if (!odpowiedz) {
        throw new Error("Nie znaleziono odpowiedzi.");
    }

    return odpowiedz;
}

export function startQuiz(quiz: Quiz): StanSesji {
    const sesja = rozpocznijSesje(quiz);

    if (quiz.ustawienia.losujPytania) {
        sesja.kolejnoscPytan = losuj(sesja.kolejnoscPytan);
    }

    sesja.kolejnoscOdpowiedzi = quiz.pytania.map(pytanie => {
        const indeksy = pytanie.odpowiedzi.map(
            (_, indeks) => indeks
        );

        return quiz.ustawienia.losujOdpowiedzi
            ? losuj(indeksy)
            : indeksy;
    });

    zapiszSesje(sesja);

    return sesja;
}

export function wznowQuiz(quiz: Quiz): StanSesji {
    const sesja = wznowSesje(quiz.id);

    if (sesja.quizId !== quiz.id) {
        throw new Error("Zapisana sesja nie pasuje do quizu.");
    }

    if (
        sesja.odpowiedzi.length !== quiz.pytania.length ||
        sesja.kolejnoscPytan.length !== quiz.pytania.length ||
        sesja.aktualnePytanie < 0 ||
        sesja.aktualnePytanie >= sesja.kolejnoscPytan.length
    ) {
        throw new Error("Zapisana sesja jest nieprawidłowa.");
    }

    if (!sesja.kolejnoscOdpowiedzi) {
        sesja.kolejnoscOdpowiedzi = quiz.pytania.map(
            pytanie => pytanie.odpowiedzi.map(
                (_, indeks) => indeks
            )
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
    const indeks = sesja.kolejnoscPytan[
        sesja.aktualnePytanie
    ];

    const pytanie = quiz.pytania[indeks];

    if (!pytanie) {
        throw new Error("Nie znaleziono pytania.");
    }

    const kolejnosc =
        sesja.kolejnoscOdpowiedzi?.[indeks] ??
        pytanie.odpowiedzi.map((_, i) => i);

    return {
        ...pytanie,
        odpowiedzi: kolejnosc.map(
            i => pytanie.odpowiedzi[i]
        ),
        poprawna: kolejnosc.indexOf(pytanie.poprawna)
    };
}

export function pozostalyCzas(
    quiz: Quiz,
    sesja: StanSesji
): number {
    const limit = quiz.ustawienia.limitCzasuSek;

    if (limit === undefined) {
        return Infinity;
    }

    const odpowiedz = pobierzOdpowiedz(quiz, sesja);

    if (odpowiedz.isZatwierdzona) {
        return 0;
    }

    const start = new Date(
        sesja.czasRozpoczeciaPytania
    ).getTime();

    const uplynelo = Math.floor(
        (Date.now() - start) / 1000
    );

    return Math.max(
        0,
        limit - odpowiedz.czasSekundy - uplynelo
    );
}

export function zapiszCzasPytania(
    quiz: Quiz,
    sesja: StanSesji
): void {
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);

    if (odpowiedz.isZatwierdzona) {
        return;
    }

    const start = new Date(
        sesja.czasRozpoczeciaPytania
    ).getTime();

    const uplynelo = Math.max(
        0,
        Math.floor((Date.now() - start) / 1000)
    );

    const limit = quiz.ustawienia.limitCzasuSek;

    odpowiedz.czasSekundy += uplynelo;

    if (
        limit !== undefined &&
        odpowiedz.czasSekundy >= limit
    ) {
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
    const limit = quiz.ustawienia.limitCzasuSek;

    if (limit === undefined) {
        return false;
    }

    const odpowiedz = pobierzOdpowiedz(quiz, sesja);

    if (odpowiedz.isZatwierdzona) {
        return false;
    }

    if (pozostalyCzas(quiz, sesja) > 0) {
        return false;
    }

    odpowiedz.czasSekundy = limit;
    odpowiedz.wybranaOdpowiedz = null;
    odpowiedz.isZatwierdzona = true;

    zapiszSesje(sesja);

    return true;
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

    if (
        indeks < 0 ||
        indeks >= pytanie.odpowiedzi.length
    ) {
        return;
    }

    odpowiedz.wybranaOdpowiedz = indeks;

    zapiszSesje(sesja);
}

export function zatwierdzOdpowiedz(
    quiz: Quiz,
    sesja: StanSesji
): boolean {
    const odpowiedz = pobierzOdpowiedz(quiz, sesja);
    const pytanie = pobierzPytanie(quiz, sesja);

    if (
        odpowiedz.isZatwierdzona ||
        odpowiedz.wybranaOdpowiedz === null
    ) {
        return false;
    }

    if (sprawdzLimitCzasu(quiz, sesja)) {
        return false;
    }

    zapiszCzasPytania(quiz, sesja);

    if (odpowiedz.isZatwierdzona) {
        return false;
    }

    odpowiedz.isZatwierdzona = true;

    zapiszSesje(sesja);

    return odpowiedz.wybranaOdpowiedz === pytanie.poprawna;
}

export function nastepnePytanie(
    quiz: Quiz,
    sesja: StanSesji
): void {
    if (
        sesja.aktualnePytanie >=
        sesja.kolejnoscPytan.length - 1
    ) {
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
    if (sesja.aktualnePytanie <= 0) {
        return;
    }

    zapiszCzasPytania(quiz, sesja);

    sesja.aktualnePytanie--;

    sesja.czasRozpoczeciaPytania = new Date().toISOString();

    zapiszSesje(sesja);
}

export function czyMoznaZakonczyc(
    sesja: StanSesji
): boolean {
    return sesja.odpowiedzi.every(
        odpowiedz => odpowiedz.isZatwierdzona
    );
}

export function zakonczQuiz(
    quiz: Quiz,
    sesja: StanSesji
): WynikSesji {
    if (!czyMoznaZakonczyc(sesja)) {
        throw new Error("Odpowiedz na wszystkie pytania!");
    }

    const sesjaDoWyniku: StanSesji = {
        ...sesja,
        odpowiedzi: sesja.odpowiedzi.map(odpowiedz => {
            if (odpowiedz.wybranaOdpowiedz === null) {
                return { ...odpowiedz };
            }

            const indeksPytania = quiz.pytania.findIndex(
                pytanie => pytanie.id === odpowiedz.pytanieId
            );

            const kolejnosc =
                sesja.kolejnoscOdpowiedzi?.[indeksPytania];

            return {
                ...odpowiedz,
                wybranaOdpowiedz: kolejnosc
                    ? kolejnosc[odpowiedz.wybranaOdpowiedz]
                    : odpowiedz.wybranaOdpowiedz
            };
        })
    };

    return zakonczSesje(quiz, sesjaDoWyniku);
}

export function utworzQuizBlednych(
    quiz: Quiz,
    wynik: WynikSesji
): Quiz {
    const bledne = quiz.pytania.filter(pytanie => {
        const odpowiedz = wynik.odpowiedzi.find(
            element => element.pytanieId === pytanie.id
        );

        return odpowiedz !== undefined &&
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
