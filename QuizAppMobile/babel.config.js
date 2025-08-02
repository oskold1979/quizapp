// babel.config.js
module.exports = function (api) {
  api.cache(true); // Кэширование конфигурации для повышения производительности сборки

  // Базовый пресет Babel для Expo
  const presets = ["babel-preset-expo"];

  // Здесь могут быть дополнительные плагины, если они понадобятся
  // Например, для react-native-reanimated: ['react-native-reanimated/plugin']
  const plugins = [];

  return {
    presets,
    plugins,
  };
};
