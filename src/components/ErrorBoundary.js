import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * Release modda bir ekran render hatasi uygulamayi sessizce olduruyor
 * (beyaz ekran / aniden kapanma). Bu sinif hata yakaladiginda Turkce
 * bir kurtarma ekrani gosterir ve kullanicinin uygulamayi yeniden
 * baslatmasina izin verir.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Bilinmeyen hata' };
  }

  componentDidCatch(error, info) {
    // Release build'larda crash raporlama servisi buraya baglanabilir.
    console.error('Yakalanamayan render hatasi:', error, info?.componentStack);
  }

  handleRestart = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {return this.props.children;}

    return (
      <View style={styles.container}>
        <Text style={styles.emoji}>🎵</Text>
        <Text style={styles.title}>Bir sorun olustu</Text>
        <Text style={styles.message}>
          Muzifay beklenmedik bir hatayla karsilasti. Devam etmek icin yeniden deneyin.
        </Text>
        {__DEV__ && this.state.message ? (
          <Text style={styles.detail}>{this.state.message}</Text>
        ) : null}
        <TouchableOpacity style={styles.button} onPress={this.handleRestart}>
          <Text style={styles.buttonText}>Yeniden Dene</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F0B1E',
    padding: 32,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  message: {
    color: '#B8B3CC',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  detail: {
    color: '#8A84A6',
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#7C5CFF',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default ErrorBoundary;
