// Beğenilen ve dinlenen sanatçılara göre öneri listesi.
// Dinlenmiş parçalar dışarıda kalır; beğenilen sanatçılar öne çıkar.
export const recommendSongs = ({ songs = [], likedIds = [], recentIds = [], limit = 10 }) => {
  const liked = new Set(likedIds);
  const recent = new Set(recentIds);
  const byId = new Map(songs.map((song) => [song.id, song]));
  const artistScore = new Map();
  const bump = (song, weight) => {
    const artist = String(song?.artist || '').trim().toLowerCase();
    if (artist) {artistScore.set(artist, (artistScore.get(artist) || 0) + weight);}
  };
  likedIds.forEach((id) => bump(byId.get(id), 3));
  recentIds.forEach((id) => bump(byId.get(id), 1));

  return songs
    .filter((song) => !recent.has(song.id) && !liked.has(song.id))
    .map((song) => ({
      song,
      score: artistScore.get(String(song.artist || '').trim().toLowerCase()) || 0,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.song);
};
