import type { Quiz, WynikSesji } from "../models/models";
import { eksportujWynikDoJSON } from "../storage/lokalnaSesja"

export function renderSummaryView(
    app: HTMLElement,
    quiz: Quiz,
    wynik: WynikSesji,
    onReturn: () => void
): void {
    app.innerHTML = "";

    const czyZaliczony = wynik.wynikProcentowy >= quiz.ustawienia.progZaliczenia;
    
    const header = document.createElement("h2");
    header.textContent = `Twój wynik: ${wynik.wynikProcentowy.toFixed(1)}%`;
    
    const status = document.createElement("h3");
    status.textContent = czyZaliczony ? "ZALICZONY" : "NIEZALICZONY";
    status.style.color = czyZaliczony ? "green" : "red";

    let poprawne = 0, bledne = 0, brak = 0;
    wynik.odpowiedzi.forEach(o => {
        if (o.wybranaOdpowiedz === null) brak++;
        else {
            const p = quiz.pytania.find(p => p.id === o.pytanieId);
            if (p && o.wybranaOdpowiedz === p.poprawna) poprawne++;
            else bledne++;
        }
    });

    const avgTime = (wynik.lacznyCzasSek / quiz.pytania.length).toFixed(1);

    const statsDiv = document.createElement("div");
    statsDiv.innerHTML = `
        <p>Poprawne: <b>${poprawne}</b>, Błędne: <b>${bledne}</b>, Bez odpowiedzi: <b>${brak}</b></p>
        <p>Całkowity czas: <b>${wynik.lacznyCzasSek} s</b> | Średni czas na pytanie: <b>${avgTime} s</b></p>
    `;

    const chartContainer = document.createElement("div");
    chartContainer.className = "chart-container";

    const createBar = (label: string, value: number, color: string) => {
        const wrapper = document.createElement("div");
        wrapper.className = "chart-bar-wrapper";
        const bar = document.createElement("div");
        bar.className = "chart-bar";
        const max = quiz.pytania.length;
        bar.style.height = `${(value / max) * 100}%`;
        bar.style.backgroundColor = color;
        bar.style.minHeight = value > 0 ? "10px" : "0";
        
        const text = document.createElement("span");
        text.textContent = `${label} (${value})`;
        text.style.marginTop = "5px";
        text.style.fontSize = "12px";

        wrapper.appendChild(bar);
        wrapper.appendChild(text);
        return wrapper;
    };

    chartContainer.appendChild(createBar("Poprawne", poprawne, "#4caf50"));
    chartContainer.appendChild(createBar("Błędne", bledne, "#f44336"));
    chartContainer.appendChild(createBar("Brak", brak, "#9e9e9e"));

    const wrongListDiv = document.createElement("div");
    wrongListDiv.style.marginTop = "30px";
    const wrongHeader = document.createElement("h3");
    wrongHeader.textContent = "Pytania błędne i bez odpowiedzi:";
    wrongListDiv.appendChild(wrongHeader);

    wynik.odpowiedzi.forEach(o => {
        const p = quiz.pytania.find(p => p.id === o.pytanieId);
        if (p && (o.wybranaOdpowiedz === null || o.wybranaOdpowiedz !== p.poprawna)) {
            const item = document.createElement("div");
            item.className = "wrong-question-item";
            
            const qText = document.createElement("p");
            qText.textContent = p.tresc;
            qText.style.fontWeight = "bold";
            
            const userAns = document.createElement("p");
            const userAnsStr = o.wybranaOdpowiedz === null ? "Brak odpowiedzi (lub czas minął)" : p.odpowiedzi[o.wybranaOdpowiedz];
            userAns.textContent = `Twoja odpowiedź: ${userAnsStr}`;
            userAns.style.color = "red";

            const correctAns = document.createElement("p");
            correctAns.textContent = `Poprawna odpowiedź: ${p.odpowiedzi[p.poprawna]}`;
            correctAns.style.color = "green";

            item.appendChild(qText);
            item.appendChild(userAns);
            item.appendChild(correctAns);
            wrongListDiv.appendChild(item);
        }
    });

    const btnReturn = document.createElement("button");
    btnReturn.textContent = "Powrót do ekranu startowego";
    btnReturn.style.marginTop = "20px";
    btnReturn.addEventListener("click", onReturn);

    const btnExport = document.createElement("button");
    btnExport.textContent = "Eksportuj wynik do JSON";
    btnExport.style.marginTop = "10px";

    btnExport.addEventListener("click", () => {
        try {
            eksportujWynikDoJSON(quiz.id);
        } catch (e) {
            alert("Nie udało się wyeksportować wyniku.");
        }
    });


    app.appendChild(header);
    app.appendChild(status);
    app.appendChild(statsDiv);
    app.appendChild(chartContainer);
    app.appendChild(wrongListDiv);
    app.appendChild(btnReturn);
    app.appendChild(btnExport);
}