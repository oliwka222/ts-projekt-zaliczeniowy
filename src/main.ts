
import type {
    Quiz,
    StanSesji,
    WynikSesji
} from "./models/models";

import quizData from "./data/quizy.json";
import { isQuiz } from "./logic/walidatorDanych";
import * as Logic from "./logic/Quiz";
import { Timer } from "./logic/timer";
import { renderStartView } from "./renderers/StartView";
import { renderQuestionView } from "./renderers/QuestionView";
import { renderSummaryView } from "./renderers/SummaryView";

const app = document.getElementById("app") as HTMLElement;
const headerTitle = document.getElementById("quiz-title") as HTMLElement;
const headerDesc = document.getElementById("quiz-description") as HTMLElement;

let quiz: Quiz;
let oryginalnePytania: Quiz["pytania"] = [];
let sesja: StanSesji | null = null;
let quizBazowy: Quiz;

const timer = new Timer();

function init(): void {
    if (!app || !headerTitle || !headerDesc) {
        console.error("Nie znaleziono wymaganych elementów HTML.");
        return;
    }

    if (!isQuiz(quizData)) {
        app.textContent = "Błąd: Niepoprawna struktura danych JSON.";
        return;
    }

    quiz = quizData;
    quizBazowy = {
        ...quizData,
        pytania: [...quizData.pytania]
    };
    oryginalnePytania = [...quiz.pytania];

    headerTitle.textContent = quiz.tytul;
    headerDesc.textContent = quiz.opis;

    pokazStart();
}

function pokazStart(): void {
    timer.stop();
    quiz.pytania = [...oryginalnePytania];

    renderStartView(
        app,
        quiz,
        (wybraneKategorie,losuj) => {
            let przefiltrowane = [...oryginalnePytania];

            if (wybraneKategorie.length > 0) {
                przefiltrowane = oryginalnePytania.filter(
                    pytanie =>
                        pytanie.kategoria !== undefined &&
                        wybraneKategorie.includes(pytanie.kategoria)
                );
            }

            if (przefiltrowane.length === 0) {
                alert("Wybierz przynajmniej jedną kategorię.");
                return;
            }


            quiz.pytania = przefiltrowane;
            quiz.ustawienia = {
                ...quiz.ustawienia,
                losujPytania: losuj,
                losujOdpowiedzi: losuj
            };

            quiz.pytania = przefiltrowane;
            sesja = Logic.startQuiz(quiz);

            pokazPytanie();
        },
        () => {
            const sesjaRaw = localStorage.getItem(`sesja_${quiz.id}`);

            if (!sesjaRaw) {
                alert("Nie znaleziono zapisanej sesji.");
                return;
            }

            try {
                const zapisanaSesja: unknown = JSON.parse(sesjaRaw);

                if (
                    typeof zapisanaSesja !== "object" ||
                    zapisanaSesja === null ||
                    !("odpowiedzi" in zapisanaSesja) ||
                    !Array.isArray(zapisanaSesja.odpowiedzi)
                ) {
                    throw new Error("Nieprawidłowa struktura sesji.");
                }

                const idPytan = new Set(
                    zapisanaSesja.odpowiedzi.map(
                        (odpowiedz: { pytanieId: number }) =>
                            odpowiedz.pytanieId
                    )
                );

                quiz.pytania = oryginalnePytania.filter(
                    pytanie => idPytan.has(pytanie.id)
                );

                if (quiz.pytania.length !== idPytan.size) {
                    throw new Error(
                        "Nie można odtworzyć pytań zapisanej sesji."
                    );
                }

                sesja = Logic.wznowQuiz(quiz);
                pokazPytanie();
            } catch (error) {
                console.error(error);
                alert("Nie udało się wznowić sesji.");
            }
        }
    );
}

function pokazPytanie(): void {
    if (!sesja) {
        return;
    }

    timer.stop();

    const odswiezWidok = (): void => {
        if (!sesja) {
            return;
        }

        try {
            const pytanie = Logic.pobierzPytanie(quiz, sesja);
            const limit = quiz.ustawienia.limitCzasuSek;

            const czas = limit !== undefined
                ? Logic.pozostalyCzas(quiz, sesja)
                : Infinity;

            if (
                limit !== undefined &&
                czas <= 0 &&
                Logic.sprawdzLimitCzasu(quiz, sesja)
            ) {
                odswiezWidok();
                return;
            }

            renderQuestionView(
                app,
                quiz,
                pytanie,
                sesja,
                czas,
                indeks => {
                    if (!sesja) return;
                    Logic.wybierzOdpowiedz(quiz, sesja, indeks);
                },
                () => {
                    if (!sesja) return;
                    Logic.zatwierdzOdpowiedz(quiz, sesja);
                    odswiezWidok();
                },
                () => {
                    if (!sesja) return;
                    Logic.poprzedniePytanie(quiz, sesja);
                    odswiezWidok();
                },
                () => {
                    if (!sesja) return;
                    Logic.nastepnePytanie(quiz, sesja);
                    odswiezWidok();
                },
                () => {
                    if (!sesja) return;

                    try {
                        const wynik = Logic.zakonczQuiz(quiz, sesja);
                        pokazPodsumowanie(wynik);
                    } catch (error) {
                        alert(
                            error instanceof Error
                                ? error.message
                                : "Nie udało się zakończyć quizu."
                        );
                    }
                }
            );
        } catch (error) {
            console.error(error);
            timer.stop();
            alert("Wystąpił błąd podczas wyświetlania pytania.");
            pokazStart();
        }
    };

    odswiezWidok();

    if (quiz.ustawienia.limitCzasuSek !== undefined) {
        timer.start(odswiezWidok);
    }
}

function pokazPodsumowanie(wynik: WynikSesji): void {
    timer.stop();

    renderSummaryView(
        app,
        quiz,
        wynik,
        () => {
            sesja = null;
            quiz = {
                ...quizBazowy,
                pytania: [...quizBazowy.pytania]
            };
            oryginalnePytania = [...quiz.pytania];
            headerTitle.textContent = quiz.tytul;
            headerDesc.textContent = quiz.opis;
            pokazStart();
        },
        () => {
            const quizPowtorki = Logic.utworzQuizBlednych(quiz, wynik);

            if (quizPowtorki.pytania.length === 0) {
                alert("Brak błędnych lub pustych odpowiedzi do powtórzenia.");
                return;
            }

            sesja = null;
            quiz = quizPowtorki;
            oryginalnePytania = [...quizPowtorki.pytania];
            headerTitle.textContent = quiz.tytul;
            headerDesc.textContent = quiz.opis;
            sesja = Logic.startQuiz(quiz);
            pokazPytanie();
        }
    );
}

init();
