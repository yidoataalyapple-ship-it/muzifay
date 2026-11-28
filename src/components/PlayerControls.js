import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/SettingsContext';
import { useMusic } from '../context/MusicContext';

const PlayerControls = ({ size = 'normal' }) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const {
    isPlaying,
    isBuffering,
    togglePlay,
    playNext,
    playPrevious,
    shuffleMode,
    repeatMode,
    toggleShuffle,
    toggleRepeat,
  } = useMusic();

  const isLarge = size === 'large';
  const iconSize = isLarge ? 32 : 24;
  const playIconSize = isLarge ? 50 : 38;
  const repeatLabel = repeatMode === 'one' ? 'Tek parçayı tekrarla' : repeatMode === 'all' ? 'Tümünü tekrarla' : 'Tekrar kapalı';

  return (
    <View style={[styles.container, isLarge && styles.largeContainer]}>
      <TouchableOpacity onPress={toggleShuffle} style={styles.button} accessibilityLabel={shuffleMode ? 'Karıştırmayı kapat' : 'Karıştır'}>
        <Ionicons name="shuffle" size={iconSize * 0.72} color={shuffleMode ? Colors.primary : Colors.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity onPress={playPrevious} style={styles.button} accessibilityLabel="Önceki parça">
        <Ionicons name="play-skip-back" size={iconSize} color={Colors.textPrimary} />
      </TouchableOpacity>

      <TouchableOpacity onPress={togglePlay} style={[styles.playButton, isLarge && styles.largePlayButton]} accessibilityLabel={isPlaying ? 'Duraklat' : 'Oynat'}>
        {isBuffering && isPlaying ? (
          <View style={[styles.buffering, { width: playIconSize, height: playIconSize }]}>
            <ActivityIndicator size={isLarge ? 'large' : 'small'} color={Colors.primary} />
          </View>
        ) : (
          <Ionicons name={isPlaying ? 'pause-circle' : 'play-circle'} size={playIconSize} color={Colors.textPrimary} />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => playNext(false)} style={styles.button} accessibilityLabel="Sonraki parça">
        <Ionicons name="play-skip-forward" size={iconSize} color={Colors.textPrimary} />
      </TouchableOpacity>

      <TouchableOpacity onPress={toggleRepeat} style={styles.button} accessibilityLabel={repeatLabel}>
        <View>
          <Ionicons name="repeat" size={iconSize * 0.72} color={repeatMode !== 'none' ? Colors.primary : Colors.textSecondary} />
          {repeatMode === 'one' && (
            <View style={styles.repeatBadge}>
              <Text style={styles.repeatBadgeText}>1</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  largeContainer: { gap: 18 },
  button: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  largePlayButton: { width: 62, height: 62 },
  buffering: { alignItems: 'center', justifyContent: 'center' },
  repeatBadge: { position: 'absolute', right: -5, top: -5, width: 13, height: 13, borderRadius: 7, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  repeatBadgeText: { color: '#FFFFFF', fontSize: 8, fontWeight: 'bold' },
});

export default PlayerControls;
