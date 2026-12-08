import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getMixDuration } from '../utils/smartMixes';

const CoverMosaic = ({ songs }) => {
  const covers = songs.filter((song) => song.cover).slice(0, 4);
  if (!covers.length) {return null;}
  return (
    <View style={styles.mosaic}>
      {covers.map((song) => (
        <Image key={song.id} source={{ uri: song.cover }} style={styles.mosaicImage} />
      ))}
    </View>
  );
};

const SmartMixCard = ({ mix, onPress, featured = false }) => (
  <TouchableOpacity
    style={[styles.card, featured && styles.featuredCard]}
    onPress={onPress}
    activeOpacity={0.88}
    accessibilityRole="button"
    accessibilityLabel={`${mix.title} karışımını çal`}
  >
    <LinearGradient colors={mix.gradient} style={[styles.gradient, featured && styles.featuredGradient]}>
      <View style={styles.topRow}>
        <View style={styles.iconBadge}>
          <Ionicons name={mix.icon} size={featured ? 25 : 20} color="#FFFFFF" />
        </View>
        <CoverMosaic songs={mix.songs} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, featured && styles.featuredTitle]} numberOfLines={1}>{mix.title}</Text>
        <Text style={styles.subtitle} numberOfLines={2}>{mix.subtitle}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{mix.songs.length} parça · {getMixDuration(mix.songs)}</Text>
          <View style={styles.playButton}>
            <Ionicons name="play" size={16} color={mix.gradient[0]} />
          </View>
        </View>
      </View>
    </LinearGradient>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: { width: 224, minHeight: 210, borderRadius: 20, overflow: 'hidden', marginRight: 12 },
  featuredCard: { width: '100%', minHeight: 224, marginRight: 0 },
  gradient: { flex: 1, padding: 16, justifyContent: 'space-between' },
  featuredGradient: { padding: 20 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  iconBadge: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  mosaic: { width: 66, height: 66, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 10, overflow: 'hidden', transform: [{ rotate: '4deg' }] },
  mosaicImage: { width: 33, height: 33, backgroundColor: 'rgba(255,255,255,0.15)' },
  copy: { marginTop: 18 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  featuredTitle: { fontSize: 27 },
  subtitle: { color: '#FFFFFF', opacity: 0.88, fontSize: 12, lineHeight: 17, marginTop: 5, minHeight: 34 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13 },
  meta: { color: '#FFFFFF', opacity: 0.84, fontSize: 11, flex: 1 },
  playButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
});

export default SmartMixCard;
