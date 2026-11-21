
export interface Pytanie {
    id: number;
    tresc: string;
    odpowiedzi: string[];
    poprawna: number;
    kategoria?: string;
}

export interface Ustawienia {
    losujPytania: boolean;
    losujOdpowiedzi: boolean;
    limitCzasuSek?: number;
    progZaliczenia: number;
}

export interface Quiz {
    id: string;
    tytul: string;
    opis: string;
    ustawienia: Ustawienia;
    pytania: Pytanie[];
}



export interface Odpowiedz {
    pytanieId: number;
    wybranaOdpowiedz: number | null;
    isZatwierdzona: boolean;
    czasSekundy: number;
}

export interface StanSesji {
    quizId: string;
    kolejnoscPytan: number[];
    kolejnoscOdpowiedzi?: number[][];
    odpowiedzi: Odpowiedz[];
    aktualnePytanie: number;
    dataRozpoczecia: string;
    czasRozpoczeciaPytania: string;
}

export interface WynikSesji {
    quizId: string;
    odpowiedzi: Odpowiedz[];
    czasyNaPytania: number[];
    lacznyCzasSek: number;
    wynikProcentowy: number;
    dataZakonczenia: string;
}

export interface HistoriaSesji {
    quizId: string;
    dataOstatniejSesji: string;
    najlepszyWynik: number;
    liczbaPodejsc: number;
}