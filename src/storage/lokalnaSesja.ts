
import {Quiz, StanSesji, Odpowiedz, WynikSesji, HistoriaSesji} from "../models/models";



export function rozpocznijSesje(quiz: Quiz): StanSesji {
    const teraz = new Date().toISOString();

    const sesja: StanSesji = {
        quizId: quiz.id,
        kolejnoscPytan: quiz.pytania.map((_, indeks) => indeks),
        odpowiedzi: quiz.pytania.map(pytanie => ({
            pytanieId: pytanie.id,
            wybranaOdpowiedz: null,
            isZatwierdzona: false,
            czasSekundy: 0
        })),
        aktualnePytanie: 0,
        dataRozpoczecia: teraz,
        czasRozpoczeciaPytania: teraz
    };

    const klucz = `sesja_${quiz.id}`;
    const json = JSON.stringify(sesja);
    localStorage.setItem(klucz, json);

    return sesja;
}

export function zapiszSesje(sesja: StanSesji): void {
    localStorage.setItem(
        `sesja_${sesja.quizId}`,
        JSON.stringify(sesja)
    );
}


export function wznowSesje(quizId: string): StanSesji {
    const klucz = `sesja_${quizId}`;
    const dane = localStorage.getItem(klucz);

    if (dane === null) {
        throw new Error("Brak sesji.");
    }

    try {
        return JSON.parse(dane) as StanSesji;
    } catch {
        throw new Error("Nie udało się odczytać zapisanej sesji.");
    }
}


export function utworzWynikSesji(
    quiz: Quiz,
    sesja: StanSesji
): WynikSesji {


    let poprawne = 0;

    for (const odpowiedz of sesja.odpowiedzi) {
        const pytanie = quiz.pytania.find(
            p => p.id === odpowiedz.pytanieId
        );

        if (
            pytanie &&
            odpowiedz.wybranaOdpowiedz === pytanie.poprawna
        ) {
            poprawne++;
        }
    }


    const wynikProcentowy =
        (poprawne / quiz.pytania.length) * 100;

    const czasyNaPytania = sesja.odpowiedzi.map(
        odpowiedz => odpowiedz.czasSekundy
    );


    const lacznyCzasSek = czasyNaPytania.reduce(
        (suma, czas) => suma + czas,
        0
    );

    return {
        quizId: quiz.id,
        odpowiedzi: sesja.odpowiedzi,
        czasyNaPytania: czasyNaPytania,
        lacznyCzasSek: lacznyCzasSek,
        wynikProcentowy: wynikProcentowy,
        dataZakonczenia: new Date().toISOString()
    };
}

export function zakonczSesje(
    quiz: Quiz,
    sesja: StanSesji
): WynikSesji {

    const wynik = utworzWynikSesji(quiz, sesja);


    localStorage.setItem(
        `wynik_${quiz.id}`,
        JSON.stringify(wynik)
    );


    const klucz = `historia_${quiz.id}`;
    const dane = localStorage.getItem(klucz);

    const historia: HistoriaSesji = dane
        ? JSON.parse(dane) as HistoriaSesji
        : {
            quizId: quiz.id,
            dataOstatniejSesji: "",
            najlepszyWynik: 0,
            liczbaPodejsc: 0
        };

    const nowaHistoria: HistoriaSesji = {
        quizId: quiz.id,
        dataOstatniejSesji: wynik.dataZakonczenia,
        najlepszyWynik: Math.max(
            historia.najlepszyWynik,
            wynik.wynikProcentowy
        ),
        liczbaPodejsc: historia.liczbaPodejsc + 1
    };

    localStorage.setItem(
        klucz,
        JSON.stringify(nowaHistoria)
    );


    localStorage.removeItem(`sesja_${quiz.id}`);

    return wynik;
}

export function eksportujWynikDoJSON(quizId: string): void {
    const dane = localStorage.getItem(`wynik_${quizId}`);

    if (dane === null) {
        throw new Error("Brak wyniku");
    }

    const plik = new Blob(
        [JSON.stringify(JSON.parse(dane), null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(plik);

    const link = document.createElement("a");
    link.href = url;
    link.download = `wynik_${quizId}.json`;

    link.click();

    URL.revokeObjectURL(url);
}