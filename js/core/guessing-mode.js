import { getWordListForLevel, getRandomWord } from '../data/vocabulary.js';

export class GuessingMode {
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
        this.currentWord = '';
        this.revealedLetters = [];
    }

    start() {
        this.nextWord();
    }

    nextWord() {
        const wordList = getWordListForLevel(this.gameEngine.level);
        this.currentWord = getRandomWord(wordList).toLowerCase();

        // In guessing mode, we reveal all letters except one
        this.revealedLetters = new Array(this.currentWord.length).fill(true);
        const hideIndex = Math.floor(Math.random() * this.currentWord.length);
        this.revealedLetters[hideIndex] = false;

        this.updateDisplay();
    }

    handleInput(value) {
        const char = value.toLowerCase().slice(-1); // Get last typed character
        if (!char) return;

        let found = false;
        const target = this.currentWord;

        // Check if character exists in the word and hasn't been revealed yet
        for (let i = 0; i < target.length; i++) {
            if (target[i] === char && !this.revealedLetters[i]) {
                this.revealedLetters[i] = true;
                found = true;
                // Only reveal ONE instance at a time to keep it challenging? 
                // Or all? Let's do all for now.
            }
        }

        if (found) {
            this.gameEngine.setInputError(false);
            this.gameEngine.metrics.recordCorrectCharacter();
            this.gameEngine.audioManager.playTypingSound();

            // Check if word is complete
            if (this.revealedLetters.every(r => r)) {
                this.onWordComplete();
            } else {
                this.updateDisplay();
                this.gameEngine.clearInput();
            }
        } else {
            // Incorrect guess
            this.gameEngine.setInputError(true);
            this.gameEngine.metrics.recordIncorrectCharacter();
            this.gameEngine.audioManager.playErrorSound();
            this.gameEngine.clearInput();

            // Spawn 3D obstacle penalty (to be implemented in engine)
            if (this.gameEngine.spawnObstacle) {
                this.gameEngine.spawnObstacle();
            }
        }
    }

    updateDisplay() {
        // Create an uppercase string with underscores for hidden letters
        const displayWord = this.currentWord.split('').map((char, i) => {
            return this.revealedLetters[i] ? char.toUpperCase() : '_';
        }).join('');

        // Progress is the number of revealed letters
        const revealedCount = this.revealedLetters.filter(r => r).length;

        // We use a special display mode where revealed letters are highlighted
        this.gameEngine.updateWordDisplay(displayWord, -1); // -1 means custom display logic if needed

        // For now, let's reuse updateWordDisplay but we need to handle the spans correctly
        // I'll update GameEngine.updateWordDisplay to handle Guessing Mode differently
    }

    onWordComplete() {
        // Update display one last time to show the full word
        this.updateDisplay();

        this.gameEngine.metrics.recordWordCompleted();
        this.gameEngine.boostPlayer();
        this.gameEngine.showSuccessFeedback();
        this.gameEngine.audioManager.playSuccessSound();

        setTimeout(() => {
            this.nextWord();
            this.gameEngine.clearInput();
        }, 500);
    }
}
