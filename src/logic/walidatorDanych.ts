import type { Quiz,Pytanie,Ustawienia } from "../models/models";

function isPytanie(dane: unknown): dane is Pytanie {

    if (typeof dane !== "object" || dane === null) {
        return false;
    }

    const pytanie: Pytanie = dane as Pytanie;

    return !(typeof pytanie.id !== "number" ||
        typeof pytanie.tresc !== "string" ||
        !Array.isArray(pytanie.odpowiedzi) ||
        pytanie.odpowiedzi.length < 2 ||
        !pytanie.odpowiedzi.every(odp => typeof odp === "string") ||
        typeof pytanie.poprawna !== "number" ||
        !Number.isInteger(pytanie.poprawna) ||
        pytanie.poprawna < 0 ||
        pytanie.poprawna >= pytanie.odpowiedzi.length ||
        (pytanie.kategoria !== undefined &&
            typeof pytanie.kategoria !== "string"));
}

function isUstawienia(dane: unknown): dane is Ustawienia {

    if (typeof dane !== "object" || dane === null) {
        return false;
    }

    const ustawienia: Ustawienia = dane as Ustawienia;

    return !((ustawienia.limitCzasuSek !== undefined &&
        (typeof ustawienia.limitCzasuSek !== "number" ||
            ustawienia.limitCzasuSek <= 0)) || ustawienia.progZaliczenia > 100 || ustawienia.progZaliczenia < 0 || typeof ustawienia.progZaliczenia !== "number" || typeof ustawienia.losujOdpowiedzi !== "boolean" || typeof ustawienia.losujPytania !== "boolean");
}

export function isQuiz(dane: unknown): dane is Quiz {

    if (typeof dane !== "object" || dane === null) {
        return false;
    }

    const quiz: Quiz = dane as Quiz;

    return !(typeof quiz.id !== "string" ||
        typeof quiz.tytul !== "string" ||
        typeof quiz.opis !== "string" ||
        typeof quiz.ustawienia !== "object" ||
        quiz.ustawienia === null ||
        !isUstawienia(quiz.ustawienia) ||
        !Array.isArray(quiz.pytania) ||
        quiz.pytania.length < 20 ||
        !quiz.pytania.every(isPytanie));

}