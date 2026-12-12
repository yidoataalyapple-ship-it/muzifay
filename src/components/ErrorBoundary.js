import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('Muzifay ekran hatası:', error, info?.componentStack || '');
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Bir sorun oluştu</Text>
          <Text style={styles.message}>
            Muzifay bu ekranı açarken beklenmeyen bir hatayla karşılaştı.
          </Text>
          <Pressable accessibilityRole="button" onPress={this.handleRetry} style={styles.button}>
            <Text style={styles.buttonText}>Tekrar dene</Text>
          </Pressable>
          {__DEV__ && this.state.error?.message ? (
            <Text selectable style={styles.debug}>{this.state.error.message}</Text>
          ) : null}
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  debug: {
    color: '#FFB4B4',
    fontSize: 12,
    marginTop: 18,
  },
});
