export const insertSongNext = (queue, currentIndex, song) => {
  if (!song || (currentIndex >= 0 && queue[currentIndex]?.id === song.id)) {
    return { queue, index: currentIndex, added: false };
  }

  const nextQueue = [...queue];
  let nextIndex = currentIndex;
  const existingIndex = nextQueue.findIndex((item) => item.id === song.id);

  if (existingIndex >= 0) {
    nextQueue.splice(existingIndex, 1);
    if (existingIndex < nextIndex) {nextIndex -= 1;}
  }

  const insertionIndex = Math.max(0, Math.min(nextIndex + 1, nextQueue.length));
  nextQueue.splice(insertionIndex, 0, song);
  return { queue: nextQueue, index: nextIndex, added: true };
};

export const getQueueThroughCurrent = (queue, currentIndex) => (
  currentIndex >= 0 ? queue.slice(0, currentIndex + 1) : []
);
