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
    
    let poprawne = 0, bledne = 0, brak = 0;
    quiz.pytania.forEach(p => {
        const o = sesja.odpowiedzi.find(x => x.pytanieId === p.id);
        if (o?.isZatwierdzona) {
            if (o.wybranaOdpowiedz === null) brak++;
            else if (o.wybranaOdpowiedz === p.poprawna) poprawne++;
            else bledne++;
        }
    });

    const limitStr = quiz.ustawienia.limitCzasuSek ? ` / 0:${quiz.ustawienia.limitCzasuSek.toString().padStart(2, '0')}` : "";
    statDiv.innerHTML = `
        <div>Pytanie: <b>${sesja.aktualnePytanie + 1}/${quiz.pytania.length}</b></div>
        <div>Czas pytania: <b>0:${Math.max(0, pozostalyCzas).toString().padStart(2, '0')}${limitStr}</b></div>
        <div>Poprawne: <b style="color:green">${poprawne}</b></div>
        <div>Błędne: <b style="color:red">${bledne}</b></div>
        <div>Bez odp.: <b style="color:gray">${brak}</b></div>
    `;

    const qText = document.createElement("div");
    qText.className = "question-text";
    qText.textContent = pytanie.tresc;

    const answersDiv = document.createElement("div");
    const odpowiedzSesji = sesja.odpowiedzi.find(o => o.pytanieId === pytanie.id);
    const isZatwierdzona = odpowiedzSesji?.isZatwierdzona ?? false;

    pytanie.odpowiedzi.forEach((tekst, idx) => {
        const btn = document.createElement("button");
        btn.className = "answer-btn";
        btn.textContent = tekst; // textContent!

        if (isZatwierdzona) {
            btn.disabled = true; // Blokada po zatwierdzeniu
            if (idx === pytanie.poprawna) {
                btn.classList.add("correct");
            } else if (idx === odpowiedzSesji?.wybranaOdpowiedz) {
                btn.classList.add("incorrect");
            }
        } else {
            if (idx === odpowiedzSesji?.wybranaOdpowiedz) btn.classList.add("selected");
            btn.addEventListener("click", () => {
                answersDiv.querySelectorAll(".answer-btn").forEach(b => b.classList.remove("selected"));
                btn.classList.add("selected");
                onSelect(idx);
                btnZatwierdz.disabled = false;
            });
        }
        answersDiv.appendChild(btn);
    });

    if (isZatwierdzona && odpowiedzSesji) {
        const msg = document.createElement("p");
        msg.className = "message";
        if (odpowiedzSesji.wybranaOdpowiedz === null) {
            msg.textContent = "Czas minął - brak odpowiedzi.";
            msg.classList.add("incorrect-msg");
        } else if (odpowiedzSesji.wybranaOdpowiedz === pytanie.poprawna) {
            msg.textContent = "Dobrze!";
            msg.classList.add("correct-msg");
        } else {
            msg.textContent = "Niestety...";
            msg.classList.add("incorrect-msg");
        }
        app.appendChild(msg);
    }

    const btnZatwierdz = document.createElement("button");
    btnZatwierdz.textContent = "Zatwierdź";
    btnZatwierdz.disabled = isZatwierdzona || odpowiedzSesji?.wybranaOdpowiedz === null;
    btnZatwierdz.addEventListener("click", onConfirm);

    const btnPrev = document.createElement("button");
    btnPrev.textContent = "Poprzednie";
    btnPrev.disabled = sesja.aktualnePytanie === 0;
    btnPrev.addEventListener("click", onPrev);

    const btnNext = document.createElement("button");
    btnNext.textContent = "Następne";
    btnNext.disabled = sesja.aktualnePytanie === quiz.pytania.length - 1;
    btnNext.addEventListener("click", onNext);

    const btnFinish = document.createElement("button");
    btnFinish.textContent = "Zakończ";
    btnFinish.disabled = !sesja.odpowiedzi.every(o => o.isZatwierdzona);
    btnFinish.addEventListener("click", onFinish);

    app.appendChild(statDiv);
    app.appendChild(qText);
    app.appendChild(answersDiv);
    
    const navDiv = document.createElement("div");
    navDiv.style.marginTop = "20px";
    navDiv.appendChild(btnPrev);
    navDiv.appendChild(btnZatwierdz);
    navDiv.appendChild(btnNext);
    navDiv.appendChild(btnFinish);
    app.appendChild(navDiv);
}