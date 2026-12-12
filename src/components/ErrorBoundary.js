import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('Muzifay ekran hatası:', error, info?.componentStack || '');
    this.setState({ errorInfo: info || null });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      const message = this.state.error?.message || String(this.state.error || 'Bilinmeyen hata');
      const componentStack = this.state.errorInfo?.componentStack || '';

      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Bir sorun oluştu</Text>
          <Text style={styles.message}>
            Muzifay bu ekranı açarken beklenmeyen bir hatayla karşılaştı.
          </Text>

          <View style={styles.details}>
            <Text style={styles.detailsTitle}>Hata mesajı</Text>
            <Text selectable style={styles.debug}>{message}</Text>
            {componentStack ? (
              <>
                <Text style={styles.detailsTitle}>Bileşen izi</Text>
                <Text selectable style={styles.debug}>{componentStack}</Text>
              </>
            ) : null}
          </View>

          <Pressable accessibilityRole="button" onPress={this.handleRetry} style={styles.button}>
            <Text style={styles.buttonText}>Tekrar dene</Text>
          </Pressable>
        </ScrollView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#111223',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  message: {
    color: '#D4D4E0',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 22,
  },
  details: {
    width: '100%',
    padding: 14,
    marginBottom: 22,
    borderRadius: 10,
    backgroundColor: '#1C1D31',
  },
  detailsTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
  },
  debug: {
    color: '#FFB4B4',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  button: {
    backgroundColor: '#7657E8',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
