// Snapshot of bottle-flip-challenge.months in Reminiscence Engine's
// lib/interest-history.json. Both series use worldwide English Wikipedia views.
const views = [
  [1244, 1427, 1970],
  [1791, 2603, 1691],
];
export const totalViews = views.map(months => months.reduce((sum, n) => sum + n, 0));
export const growth = ((totalViews[1] / totalViews[0] - 1) * 100).toFixed(1);
export const chapters = [
  { duration: 5, title: 'Someone always had a phone out.', detail: 'After school in 2016. A half-filled bottle, a kopitiam table and a friend waiting to catch the landing on camera.' },
  { duration: 4, title: 'Would anyone still remember?', detail: 'Worldwide English Wikipedia views for “Bottle flipping” rose from 4,641 to 6,085 across the same September–November period, up 31.1%.' },
  { duration: 6, title: 'Flip for a free snack.', detail: 'The kopitiam brings the challenge back on weekday afternoons. Students get one attempt per day to land the bottle upright.' },
  { duration: 6, title: 'One clean landing earns kaya toast.', detail: 'The sample café budgets S$3 per reward. It counts redemptions and compares visits and sales with the same weekday afternoons before the offer.' },
];
const duration = chapters.reduce((sum, chapter) => sum + chapter.duration, 0);
export function chapterAt(elapsed, selected = null) {
  if (selected !== null) return { index: selected, seconds: Math.min(elapsed, chapters[selected].duration) };
  let seconds = elapsed % duration;
  for (const [index, chapter] of chapters.entries()) {
    if (seconds < chapter.duration) return { index, seconds };
    seconds -= chapter.duration;
  }
}
export function chartAt(seconds) {
  const progress = Math.min(3, Math.max(0, seconds / .30));
  const completed = Math.floor(progress);
  const fraction = progress - completed;
  const confirmed = views.map(months => months.slice(0, completed).reduce((sum, n) => sum + n, 0));
  const counts = views.map((months, i) => confirmed[i] + Math.round((months[completed] ?? 0) * fraction));
  return { counts, confirmed, completed, month: ['SEP', 'OCT', 'NOV', 'NOV'][completed] };
}
