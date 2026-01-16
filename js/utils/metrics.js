export class MetricsTracker {
    constructor() {
        this.totalCharacters = 0;
        this.correctCharacters = 0;
        this.incorrectCharacters = 0;
        this.startTime = null;
        this.wordsCompleted = 0;
    }

    start() {
        this.startTime = Date.now();
    }

    recordCorrectCharacter() {
        this.totalCharacters++;
        this.correctCharacters++;
    }

    recordIncorrectCharacter() {
        this.totalCharacters++;
        this.incorrectCharacters++;
    }

    recordWordCompleted() {
        this.wordsCompleted++;
    }

    getWPM() {
        if (!this.startTime) return 0;

        const timeElapsed = (Date.now() - this.startTime) / 1000 / 60; // minutes
        if (timeElapsed === 0) return 0;

        return Math.round(this.wordsCompleted / timeElapsed);
    }

    getAccuracy() {
        if (this.totalCharacters === 0) return 100;
        return Math.round((this.correctCharacters / this.totalCharacters) * 100);
    }

    reset() {
        this.totalCharacters = 0;
        this.correctCharacters = 0;
        this.incorrectCharacters = 0;
        this.startTime = null;
        this.wordsCompleted = 0;
    }
}
