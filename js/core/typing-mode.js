import { getWordListForLevel, getRandomWord } from '../data/vocabulary.js';

export class TypingMode {
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
        this.currentWord = '';
        this.currentInput = '';
    }

    start() {
        this.nextWord();
    }

    nextWord() {
        const wordList = getWordListForLevel(this.gameEngine.level);
        this.currentWord = getRandomWord(wordList);
        this.currentInput = '';

        // Update display with progress 0
        this.gameEngine.updateWordDisplay(this.currentWord.toUpperCase(), 0);
    }

    handleInput(value) {
        const input = value.toLowerCase();
        const target = this.currentWord.toLowerCase();

        // Zen Typing: Only allow progress if the input matches the target
        if (target.startsWith(input)) {
            this.currentInput = input;
            this.gameEngine.setInputError(false);

            // Track each character as correct
            if (this.currentInput.length > 0) {
                this.gameEngine.metrics.recordCorrectCharacter();
                this.gameEngine.audioManager.playTypingSound();
            }

            // Check for complete word
            if (this.currentInput === target) {
                this.onWordComplete();
                return;
            }
        } else {
            // Incorrect input: Trigger error feedback and REVERT the hidden input field
            this.gameEngine.setInputError(true);
            this.gameEngine.metrics.recordIncorrectCharacter();
            this.gameEngine.audioManager.playErrorSound();

            // Revert the value in the actual input element so the user doesn't have to backspace
            this.gameEngine.clearInput(this.currentInput);
        }

        // Update display with current matching length
        this.gameEngine.updateWordDisplay(this.currentWord.toUpperCase(), this.currentInput.length);
    }

    onWordComplete() {
        // Update metrics
        this.gameEngine.metrics.recordWordCompleted();

        // Award speed boost to player
        this.gameEngine.boostPlayer();

        // Visual feedback
        this.gameEngine.showSuccessFeedback();
        this.gameEngine.audioManager.playSuccessSound();

        // Next word
        this.nextWord();

        // Clear input
        this.gameEngine.clearInput();

        // Check for level up
        this.checkLevelUp();
    }

    checkLevelUp() {
        const wordsForNextLevel = this.gameEngine.level * 10;

        if (this.gameEngine.metrics.wordsCompleted >= wordsForNextLevel) {
            this.gameEngine.levelUp();
            this.gameEngine.audioManager.playLevelUp();
        }
    }
}
