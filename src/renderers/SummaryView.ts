import type { Quiz, WynikSesji } from "../models/models";
import { eksportujWynikDoJSON } from "../storage/lokalnaSesja"

export function renderSummaryView(
    app: HTMLElement,
    quiz: Quiz,
    wynik: WynikSesji,
    onReturn: () => void,
    onRepeat: () => void
): void {
    app.innerHTML = "";

    const czyZaliczony = wynik.wynikProcentowy >= quiz.ustawienia.progZaliczenia;
    
    const header = document.createElement("h2");
    header.textContent = `Twój wynik: ${wynik.wynikProcentowy.toFixed(1)}%`;
    header.style.textAlign = "center";
    header.style.marginTop = "10px";
    
    const status = document.createElement("h3");
    status.textContent = czyZaliczony ? "ZALICZONY" : "NIEZALICZONY";
    status.style.color = czyZaliczony ? "#4caf50" : "#e53935";
    status.style.textAlign = "center";
    status.style.fontSize = "1.5em";
    status.style.letterSpacing = "2px";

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
    const totalTime = wynik.lacznyCzasSek;

    const statsDiv = document.createElement("div");
    statsDiv.className = "stats-card";
    statsDiv.innerHTML = `
        <div style="text-align:center;">
            <div style="font-size: 12px; color: #666;">POPRAWNE</div>
            <div style="font-size: 20px; font-weight: bold; color: #4caf50;">${poprawne}</div>
        </div>
        <div style="text-align:center;">
            <div style="font-size: 12px; color: #666;">BŁĘDNE</div>
            <div style="font-size: 20px; font-weight: bold; color: #e53935;">${bledne}</div>
        </div>
        <div style="text-align:center;">
            <div style="font-size: 12px; color: #666;">BEZ ODP.</div>
            <div style="font-size: 20px; font-weight: bold; color: #9e9e9e;">${brak}</div>
        </div>
        <div style="text-align:center;">
            <div style="font-size: 12px; color: #666;">ŚREDNI CZAS</div>
            <div style="font-size: 20px; font-weight: bold; color: #c2185b;">${avgTime}s</div>
        </div>
         
        
            <div style="text-align:center;">
            <div style="font-size: 12px; color: #666;">ŁĄCZNY CZAS</div>
            <div style="font-size: 20px; font-weight: bold; color: #c2185b;">${totalTime}s</div>
        </div>
        
    `;

    const chartContainer = document.createElement("div");
    chartContainer.className = "chart-container";

    const createBar = (label: string, value: number, color: string) => {
        const wrapper = document.createElement("div");
        wrapper.className = "chart-bar-wrapper";
        
        const bar = document.createElement("div");
        bar.className = "chart-bar";
        const max = quiz.pytania.length;
        
        const heightPercent = max > 0 ? (value / max) * 100 : 0;
        bar.style.height = `${heightPercent}%`;
        bar.style.backgroundColor = color;
        
        const text = document.createElement("span");
        text.textContent = `${label}: ${value}`;

        wrapper.appendChild(bar);
        wrapper.appendChild(text);
        return wrapper;
    };

    setTimeout(() => {
        chartContainer.appendChild(createBar("Poprawne", poprawne, "#4caf50"));
        chartContainer.appendChild(createBar("Błędne", bledne, "#e53935"));
        chartContainer.appendChild(createBar("Brak", brak, "#9e9e9e"));
    }, 100);

    const wrongListDiv = document.createElement("div");
    wrongListDiv.style.marginTop = "50px"; 
    const wrongHeader = document.createElement("h3");
    wrongHeader.textContent = "Szczegóły błędnych odpowiedzi:";
    wrongListDiv.appendChild(wrongHeader);

    wynik.odpowiedzi.forEach(o => {
        const p = quiz.pytania.find(p => p.id === o.pytanieId);
        if (p && (o.wybranaOdpowiedz === null || o.wybranaOdpowiedz !== p.poprawna)) {
            const item = document.createElement("div");
            item.className = "wrong-question-item";
            
            const qText = document.createElement("p");
            qText.textContent = p.tresc;
            qText.style.fontWeight = "bold";
            qText.style.fontSize = "1.1em";
            
            const userAns = document.createElement("p");
            const userAnsStr = o.wybranaOdpowiedz === null ? "Brak odpowiedzi (lub czas minął)" : p.odpowiedzi[o.wybranaOdpowiedz];
            userAns.textContent = `Twoja odpowiedź: ${userAnsStr}`;
            userAns.style.color = "#e53935";

            const correctAns = document.createElement("p");
            correctAns.textContent = `Poprawna odpowiedź: ${p.odpowiedzi[p.poprawna]}`;
            correctAns.style.color = "#4caf50";
            correctAns.style.fontWeight = "600";

            item.appendChild(qText);
            item.appendChild(userAns);
            item.appendChild(correctAns);
            wrongListDiv.appendChild(item);
        }
    });

    const btnContainer = document.createElement("div");
    btnContainer.style.display = "flex";
    btnContainer.style.justifyContent = "center";
    btnContainer.style.gap = "15px";
    btnContainer.style.marginTop = "30px";

    const btnReturn = document.createElement("button");
    btnReturn.textContent = "Powrót do startu";
    btnReturn.addEventListener("click", onReturn);

    const btnRepeat = document.createElement("button");
    btnRepeat.textContent = "Powtórz błędne";
    btnRepeat.disabled = bledne + brak === 0;
    btnRepeat.addEventListener("click", onRepeat);

    const btnExport = document.createElement("button");
    btnExport.textContent = "Eksportuj do JSON";
    btnExport.addEventListener("click", () => {
        try {
            eksportujWynikDoJSON(quiz.id);
        } catch (e) {
            alert("Nie udało się wyeksportować wyniku.");
        }
    });

    btnContainer.appendChild(btnReturn);
    btnContainer.appendChild(btnRepeat);
    btnContainer.appendChild(btnExport);

    app.appendChild(header);
    app.appendChild(status);
    app.appendChild(statsDiv);
    app.appendChild(chartContainer);
    app.appendChild(wrongListDiv);
    app.appendChild(btnContainer);
}