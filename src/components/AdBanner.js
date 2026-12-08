import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useTheme } from '../context/SettingsContext';
import { useAds } from '../context/AdsContext';

const BANNER_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : 'ca-app-pub-4492429510539065/5179858800';

const AdBanner = ({ style, size = BannerAdSize.ANCHORED_ADAPTIVE_BANNER }) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => createStyles(Colors), [Colors]);
  const { isAdFree, adsReady, adRequestOptions } = useAds();
  const [failed, setFailed] = useState(false);

  if (isAdFree || !adsReady || failed) {return null;}

  return (
    <View style={[styles.container, style]}>
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={size}
        requestOptions={adRequestOptions}
        onFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
};

const createStyles = (Colors) => StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    minHeight: 50,
  },
});

export default AdBanner;
