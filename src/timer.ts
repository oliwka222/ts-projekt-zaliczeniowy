export class Timer {
    private interwal: number | null = null;

    start(callback: () => void): void {
        this.stop();
        callback();
        this.interwal = window.setInterval(callback, 1000);
    }
    stop(): void {
        if (this.interwal !== null) {
            window.clearInterval(this.interwal);
            this.interwal = null;
        }
    }
}