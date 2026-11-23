import type { Quiz, StanSesji, WynikSesji } from "./models/models";
import quizData from "./quizy.json";
import { isQuiz } from "./logic/walidatorDanych";
import * as Logic from "./Quiz";
import { Timer } from "./timer";
import { renderStartView } from "./renderers/StartView";
import { renderQuestionView } from "./renderers/QuestionView";
import { renderSummaryView } from "./renderers/SummaryView";

const app = document.getElementById("app") as HTMLElement;
const headerTitle = document.getElementById("quiz-title") as HTMLElement;
const headerDesc = document.getElementById("quiz-description") as HTMLElement;

let quiz: Quiz;
let oryginalnePytania: Quiz["pytania"] = [];
let sesja: StanSesji | null = null;
const timer = new Timer();

function init() {
    if (!isQuiz(quizData)) {
        app.textContent = "Błąd: Niepoprawna struktura danych JSON.";
        return;
    }
    quiz = quizData;
    oryginalnePytania = quiz.pytania; 
    headerTitle.textContent = quiz.tytul;
    headerDesc.textContent = quiz.opis;
    
    pokazStart();
}

function pokazStart() {
    timer.stop();
    quiz.pytania = oryginalnePytania;
    
    renderStartView(app, quiz, 
        (wybraneKategorie) => {
            let przefiltrowane = oryginalnePytania;
            if (wybraneKategorie.length > 0) {
                przefiltrowane = oryginalnePytania.filter(
                    p => p.kategoria && wybraneKategorie.includes(p.kategoria)
                );
            }
            
            quiz.pytania = przefiltrowane;
            sesja = Logic.startQuiz(quiz);
            pokazPytanie();
        },
        () => {
            const sesjaRaw = localStorage.getItem(`sesja_${quiz.id}`);
            if (sesjaRaw) {
                try {
                    const zapisanaSesja = JSON.parse(sesjaRaw) as StanSesji;
                    const idPytan = new Set(zapisanaSesja.odpowiedzi.map(o => o.pytanieId));
                    
                    quiz.pytania = oryginalnePytania.filter(p => idPytan.has(p.id));
                    
                    sesja = Logic.wznowQuiz(quiz);
                    pokazPytanie();
                } catch (e) {
                    console.error(e);
                    alert("Nie udało się wznowić sesji.");
                }
            }
        }
    );
}

function pokazPytanie() {
    if (!sesja) return;
    timer.stop();

    const odswiezWidok = () => {
        if (!sesja) return;
        const pytanie = Logic.pobierzPytanie(quiz, sesja);
        const czas = quiz.ustawienia.limitCzasuSek ? Logic.pozostalyCzas(quiz, sesja) : Infinity;
        
        if (czas <= 0 && !sesja.odpowiedzi.find(o => o.pytanieId === pytanie.id)?.isZatwierdzona) {
            Logic.sprawdzLimitCzasu(quiz, sesja);
            odswiezWidok();
            return;
        }

        renderQuestionView(
            app, quiz, pytanie, sesja, czas,
            (idx) => Logic.wybierzOdpowiedz(quiz, sesja!, idx),
            () => { 
                Logic.zatwierdzOdpowiedz(quiz, sesja!);
                odswiezWidok(); 
            },
            () => { Logic.poprzedniePytanie(quiz, sesja!); odswiezWidok(); },
            () => { Logic.nastepnePytanie(quiz, sesja!); odswiezWidok(); },
            () => { 
                try {
                    const wynik = Logic.zakonczQuiz(quiz, sesja!);
                    pokazPodsumowanie(wynik);
                } catch (e) { alert(e); }
            }
        );
    };

    odswiezWidok();

    if (quiz.ustawienia.limitCzasuSek) {
        timer.start(() => odswiezWidok());
    }
}

function pokazPodsumowanie(wynik: WynikSesji) {
    timer.stop();
    renderSummaryView(app, quiz, wynik, () => {
        sesja = null;
        pokazStart();
    });
}

init();