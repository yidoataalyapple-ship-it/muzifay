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

export const moveQueueItem = (queue, currentIndex, fromIndex, toIndex) => {
  const validMove = Number.isInteger(fromIndex)
    && Number.isInteger(toIndex)
    && fromIndex >= 0
    && fromIndex < queue.length
    && toIndex >= 0
    && toIndex < queue.length;

  if (!validMove || fromIndex === toIndex) {
    return { queue, index: currentIndex, moved: false };
  }

  const nextQueue = [...queue];
  const [movedSong] = nextQueue.splice(fromIndex, 1);
  nextQueue.splice(toIndex, 0, movedSong);

  let nextIndex = currentIndex;
  if (currentIndex === fromIndex) {
    nextIndex = toIndex;
  } else if (currentIndex >= 0 && currentIndex < queue.length) {
    if (fromIndex < currentIndex) {nextIndex -= 1;}
    if (toIndex <= nextIndex) {nextIndex += 1;}
  }

  return { queue: nextQueue, index: nextIndex, moved: true };
};
