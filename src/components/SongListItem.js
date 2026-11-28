import React from 'react';
import { Alert, View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

const SongListItem = ({ song, index, showIndex = true, onOptionsPress, queue = null }) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const {
    currentSong,
    isPlaying,
    playSong,
    isLiked,
    toggleLike,
    addToQueue,
    playNextInQueue,
  } = useMusic();
  const isCurrentSong = currentSong?.id === song.id;

  const handlePress = () => {
    playSong(song, queue);
  };

  const handlePlayNext = () => {
    const added = playNextInQueue(song);
    Alert.alert(
      added ? 'Sıradaki parça' : 'Parça zaten çalıyor',
      added ? `“${song.title}” mevcut parçadan sonra çalınacak.` : 'Başka bir parça seçin.',
    );
  };

  const handleAddToQueue = () => {
    const added = addToQueue(song);
    Alert.alert(
      added ? 'Kuyruğa eklendi' : 'Zaten kuyrukta',
      added ? `“${song.title}” kuyruğun sonuna eklendi.` : 'Bu parça kuyrukta zaten bulunuyor.',
    );
  };

  const handleOptions = () => {
    if (onOptionsPress) {
      onOptionsPress(song.id);
      return;
    }
    Alert.alert(song.title, song.artist, [
      { text: 'Sıradaki çal', onPress: handlePlayNext },
      { text: 'Kuyruğa ekle', onPress: handleAddToQueue },
      { text: 'Vazgeç', style: 'cancel' },
    ]);
  };

  return (
    <Animated.View entering={FadeInUp.delay(index * 30)}>
      <TouchableOpacity
        style={[styles.container, isCurrentSong && styles.activeContainer]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        {showIndex && (
          <View style={styles.indexContainer}>
            {isCurrentSong && isPlaying ? (
              <View style={styles.playingIndicator}>
                <View style={[styles.bar, styles.bar1]} />
                <View style={[styles.bar, styles.bar2]} />
                <View style={[styles.bar, styles.bar3]} />
              </View>
            ) : (
              <Text style={[styles.index, isCurrentSong && styles.activeText]}>
                {index}
              </Text>
            )}
          </View>
        )}

        <Image source={song.cover ? { uri: song.cover } : require('../../assets/icon.png')} style={styles.cover} />

        <View style={styles.info}>
          <Text
            style={[styles.title, isCurrentSong && styles.activeText]}
            numberOfLines={1}
          >
            {song.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {song.artist}
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => toggleLike(song.id)}
            style={styles.likeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={isLiked(song.id) ? 'heart' : 'heart-outline'}
              size={20}
              color={isLiked(song.id) ? Colors.primary : Colors.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleOptions}
            style={styles.optionsButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={`${song.title} seçenekleri`}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={18}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  activeContainer: {
    backgroundColor: Colors.surfaceHighlight,
  },
  indexContainer: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  index: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  playingIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    height: 18,
    gap: 2,
  },
  bar: {
    width: 3,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  bar1: {
    height: 8,
    animationName: 'pulse',
    animationDuration: '0.6s',
    animationIterationCount: 'infinite',
  },
  bar2: {
    height: 14,
    animationName: 'pulse',
    animationDuration: '0.8s',
    animationIterationCount: 'infinite',
  },
  bar3: {
    height: 10,
    animationName: 'pulse',
    animationDuration: '0.7s',
    animationIterationCount: 'infinite',
  },
  cover: {
    width: 48,
    height: 48,
    borderRadius: 4,
    marginLeft: 8,
  },
  info: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  artist: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  activeText: {
    color: Colors.primary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  likeButton: {
    padding: 4,
  },
  optionsButton: {
    minWidth: 28,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SongListItem;
