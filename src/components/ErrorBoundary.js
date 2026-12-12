import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '', retryCount: 0 };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message ? String(error.message) : String(error),
    };
  }

  componentDidCatch(error, info) {
    try {
      console.error('Yakalanamayan render hatasi:', error, info?.componentStack);
    } catch (_) {}
  }

  handleRestart = () => {
    if (this.state.retryCount >= 3) {
      return;
    }
    this.setState((prev) => ({
      hasError: false,
      message: '',
      retryCount: prev.retryCount + 1,
    }));
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const exhausted = this.state.retryCount >= 3;

    return (
      <View style={styles.container}>
        <Text style={styles.emoji}>🎵</Text>
        <Text style={styles.title}>Bir sorun olustu</Text>
        <Text style={styles.message}>
          {exhausted
            ? 'Sorun devam ediyor. Lutfen uygulamayi tamamen kapatip yeniden acin.'
            : 'Muzifay beklenmedik bir hatayla karsilasti. Devam etmek icin yeniden deneyin.'}
        </Text>
        {!exhausted ? (
          <TouchableOpacity
            style={styles.button}
            onPress={this.handleRestart}
            accessibilityRole="button"
            accessibilityLabel="Hatadan sonra yeniden dene"
          >
            <Text style={styles.buttonText}>Yeniden Dene</Text>
          </TouchableOpacity>
        ) : null}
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
  emoji: { fontSize: 48, marginBottom: 16 },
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
  button: {
    backgroundColor: '#7C5CFF',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 8,
  },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});

export default ErrorBoundary;