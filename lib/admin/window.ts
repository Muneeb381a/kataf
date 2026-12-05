/** The oldest class date a teacher may still mark or correct. */
export const earliestFor = (today: string) => new Date(Date.parse(today) - 7 * 86_400_000).toISOString().slice(0, 10);
