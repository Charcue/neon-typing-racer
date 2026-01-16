// Vocabulary data for different difficulty levels
export const WORD_LISTS = {
    easy: [
        'cat', 'dog', 'run', 'sun', 'car', 'fun', 'red', 'blue', 'fast', 'slow',
        'jump', 'play', 'race', 'win', 'go', 'big', 'hot', 'cold', 'yes', 'no'
    ],
    medium: [
        'speed', 'turbo', 'drift', 'boost', 'track', 'wheel', 'motor', 'shift', 'brake', 'start',
        'engine', 'power', 'fuel', 'gear', 'drive', 'racing', 'champion', 'victory', 'finish', 'lead'
    ],
    hard: [
        'velocity', 'acceleration', 'throttle', 'steering', 'overtake', 'podium', 'championship',
        'performance', 'aerodynamic', 'transmission', 'horsepower', 'precision', 'momentum',
        'trajectory', 'optimization', 'competition', 'domination', 'superiority'
    ]
};

export function getWordListForLevel(level) {
    if (level <= 2) return WORD_LISTS.easy;
    if (level <= 5) return WORD_LISTS.medium;
    return WORD_LISTS.hard;
}

export function getRandomWord(wordList) {
    return wordList[Math.floor(Math.random() * wordList.length)];
}
