import type { Quiz, HistoriaSesji } from "../models/models";

export function renderStartView(
    app: HTMLElement,
    quiz: Quiz,
    onStart: (wybraneKategorie: string[], losuj: boolean) => void,
    onContinue: () => void
): void {
    app.innerHTML = "";

    const historiaRaw = localStorage.getItem(`historia_${quiz.id}`);
    let historia: HistoriaSesji | null = null;
    if (historiaRaw) {
        try { historia = JSON.parse(historiaRaw) as HistoriaSesji; } catch {}
    }

    const infoDiv = document.createElement("div");
    infoDiv.innerHTML = `
        <p><strong>Liczba pytań:</strong> ${quiz.pytania.length}</p>
        <p><strong>Limit czasu:</strong> ${quiz.ustawienia.limitCzasuSek ? quiz.ustawienia.limitCzasuSek + ' s' : 'Brak'}</p>
        <p><strong>Próg zaliczenia:</strong> ${quiz.ustawienia.progZaliczenia}%</p>
        <hr>
        <p><strong>Ostatnia sesja:</strong> ${historia?.dataOstatniejSesji ? new Date(historia.dataOstatniejSesji).toLocaleString() : 'Brak'}</p>
        <p><strong>Najlepszy wynik:</strong> ${historia?.najlepszyWynik ?? 0}%</p>
        <p><strong>Liczba podejść:</strong> ${historia?.liczbaPodejsc ?? 0}</p>
    `;

    const unikalneKategorie = Array.from(new Set(quiz.pytania.map(p => p.kategoria).filter((k): k is string => k !== undefined)));
    const filtryDiv = document.createElement("div");
    filtryDiv.style.margin = "20px 0";
    
    if (unikalneKategorie.length > 0) {
        const h3 = document.createElement("h3");
        h3.textContent = "Wybierz kategorie:";
        filtryDiv.appendChild(h3);

        unikalneKategorie.forEach(kat => {
            const label = document.createElement("label");
            label.style.marginRight = "15px";
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = kat;
            checkbox.checked = true; 
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(" " + kat));
            filtryDiv.appendChild(label);
        });
    }


    const losowanieDiv = document.createElement("div");
    losowanieDiv.style.margin = "20px 0";

    const h3Losowanie = document.createElement("h3");
    h3Losowanie.textContent = "Losowanie:";
    losowanieDiv.appendChild(h3Losowanie);

    const labelLosuj = document.createElement("label");
    const cbLosuj = document.createElement("input");
    cbLosuj.type = "checkbox";
    cbLosuj.checked = true;
    labelLosuj.appendChild(cbLosuj);
    labelLosuj.appendChild(document.createTextNode(" Losuj pytania i odpowiedzi"));
    losowanieDiv.appendChild(labelLosuj);


    const btnStart = document.createElement("button");
    btnStart.textContent = "Rozpocznij quiz";
    btnStart.addEventListener("click", () => {
        const zaznaczone = Array.from(filtryDiv.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
            .filter(cb => cb.checked)
            .map(cb => cb.value);
        onStart(zaznaczone,cbLosuj.checked);
    });

    app.appendChild(infoDiv);
    app.appendChild(filtryDiv);
    app.appendChild(losowanieDiv);

    app.appendChild(btnStart);

    if (localStorage.getItem(`sesja_${quiz.id}`)) {
        const btnKontynuuj = document.createElement("button");
        btnKontynuuj.textContent = "Kontynuuj przerwaną sesję";
        btnKontynuuj.style.marginLeft = "10px";
        btnKontynuuj.addEventListener("click", onContinue);
        app.appendChild(btnKontynuuj);
    }
}