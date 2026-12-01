
import type { Pytanie, StanSesji, Quiz } from "../models/models";

export function renderQuestionView(
    app: HTMLElement,
    quiz: Quiz,
    pytanie: Pytanie,
    sesja: StanSesji,
    pozostalyCzas: number,
    onSelect: (indeks: number) => void,
    onConfirm: () => void,
    onPrev: () => void,
    onNext: () => void,
    onFinish: () => void
): void {
    app.innerHTML = "";

    const statDiv = document.createElement("div");
    statDiv.className = "stats-panel";

    let poprawne = 0;
    let bledne = 0;
    let brak = 0;

    quiz.pytania.forEach((p, indeksPytania) => {
        const odpowiedz = sesja.odpowiedzi.find(
            element => element.pytanieId === p.id
        );

        if (!odpowiedz?.isZatwierdzona) {
            return;
        }

        if (odpowiedz.wybranaOdpowiedz === null) {
            brak++;
            return;
        }

        const kolejnosc = sesja.kolejnoscOdpowiedzi?.[indeksPytania]
            ?? p.odpowiedzi.map((_, indeks) => indeks);

        const poprawnaWidoczna = kolejnosc.indexOf(p.poprawna);

        if (odpowiedz.wybranaOdpowiedz === poprawnaWidoczna) {
            poprawne++;
        } else {
            bledne++;
        }
    });

    const odpowiedzSesji = sesja.odpowiedzi.find(
        odpowiedz => odpowiedz.pytanieId === pytanie.id
    );

    const isZatwierdzona = odpowiedzSesji?.isZatwierdzona ?? false;

    let statusText = "—";
    let statusColor = "#999";

    if (isZatwierdzona && odpowiedzSesji) {
        if (odpowiedzSesji.wybranaOdpowiedz === null) {
            statusText = "Brak odpowiedzi";
            statusColor = "#fb8c00";
        } else if (
            odpowiedzSesji.wybranaOdpowiedz === pytanie.poprawna
        ) {
            statusText = "Dobrze!";
            statusColor = "#43a047";
        } else {
            statusText = "Niestety";
            statusColor = "#e53935";
        }
    }

    const limitCzasu = quiz.ustawienia.limitCzasuSek;

    const limitStr = limitCzasu !== undefined
        ? ` / 0:${limitCzasu.toString().padStart(2, "0")}`
        : "";

    const minuty = Math.floor(Math.max(0, pozostalyCzas) / 60);
    const sekundy = Math.floor(Math.max(0, pozostalyCzas) % 60);

    const czasText = limitCzasu === undefined
        ? "Brak limitu"
        : `${minuty}:${sekundy.toString().padStart(2, "0")}${limitStr}`;


    statDiv.innerHTML = `
        <div>Pytanie <b>${sesja.aktualnePytanie + 1}/${quiz.pytania.length}</b></div>
        <div>Czas <b>${czasText}</b></div>
        <div>Poprawne <b style="color:#43a047">${poprawne}</b></div>
        <div>Błędne <b style="color:#e53935">${bledne}</b></div>
        <div>Bez odp. <b style="color:#888">${brak}</b></div>
        <div>Status <b style="color:${statusColor}">${statusText}</b></div>
    `;

    const qText = document.createElement("div");
    qText.className = "question-text";
    qText.textContent = pytanie.tresc;

    const answersDiv = document.createElement("div");
    answersDiv.className = "answers-container";

    const btnZatwierdz = document.createElement("button");
    btnZatwierdz.textContent = "Zatwierdź";
    btnZatwierdz.disabled =
        isZatwierdzona ||
        odpowiedzSesji?.wybranaOdpowiedz === null ||
        odpowiedzSesji?.wybranaOdpowiedz === undefined;

    pytanie.odpowiedzi.forEach((tekst, indeks) => {
        const btn = document.createElement("button");
        btn.className = "answer-btn";
        btn.textContent = tekst;

        if (isZatwierdzona) {
            btn.disabled = true;

            if (indeks === pytanie.poprawna) {
                btn.classList.add("correct");
            } else if (
                indeks === odpowiedzSesji?.wybranaOdpowiedz
            ) {
                btn.classList.add("incorrect");
            }
        } else {
            if (indeks === odpowiedzSesji?.wybranaOdpowiedz) {
                btn.classList.add("selected");
            }

            btn.addEventListener("click", () => {
                answersDiv
                    .querySelectorAll<HTMLButtonElement>(".answer-btn")
                    .forEach(element => {
                        element.classList.remove("selected");
                    });

                btn.classList.add("selected");
                onSelect(indeks);
                btnZatwierdz.disabled = false;
            });
        }

        answersDiv.appendChild(btn);
    });

    btnZatwierdz.addEventListener("click", onConfirm);

    const btnPrev = document.createElement("button");
    btnPrev.textContent = "Poprzednie";
    btnPrev.disabled = sesja.aktualnePytanie === 0;
    btnPrev.addEventListener("click", onPrev);

    const btnNext = document.createElement("button");
    btnNext.textContent = "Następne";
    btnNext.disabled =
        sesja.aktualnePytanie === quiz.pytania.length - 1;
    btnNext.addEventListener("click", onNext);

    const btnFinish = document.createElement("button");
    btnFinish.textContent = "Zakończ";
    btnFinish.disabled = !sesja.odpowiedzi.every(
        odpowiedz => odpowiedz.isZatwierdzona
    );
    btnFinish.addEventListener("click", onFinish);

    app.appendChild(statDiv);
    app.appendChild(qText);
    app.appendChild(answersDiv);

    const navDiv = document.createElement("div");
    navDiv.className = "nav-container";
    navDiv.appendChild(btnPrev);
    navDiv.appendChild(btnZatwierdz);
    navDiv.appendChild(btnNext);
    navDiv.appendChild(btnFinish);

    app.appendChild(navDiv);
}
