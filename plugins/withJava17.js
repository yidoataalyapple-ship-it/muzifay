const { withGradleProperties } = require('@expo/config-plugins');

module.exports = function withJava17(config) {
  return withGradleProperties(config, (gradleConfig) => {
    // Remove existing org.gradle.java.home if present
    gradleConfig.modResults = gradleConfig.modResults.filter(
      (item) => !(item.type === 'property' && item.key === 'org.gradle.java.home'),
    );

    // Add Java 17 path
    gradleConfig.modResults.push({
      type: 'property',
      key: 'org.gradle.java.home',
      value: '/usr/lib/jvm/java-17-openjdk-amd64',
    });

    return gradleConfig;
  });
};
