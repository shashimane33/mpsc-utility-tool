export const formatTime = (sec: number) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function evaluate(typedWords: string[], targetWords: string[], includePartial: boolean) {
    const counted = includePartial ? typedWords : typedWords.slice(0, -1);
    let wrong = 0;
    counted.forEach((w, i) => {
        if (w !== targetWords[i]) wrong += 1;
    });
    return { total: counted.length, wrong };
}