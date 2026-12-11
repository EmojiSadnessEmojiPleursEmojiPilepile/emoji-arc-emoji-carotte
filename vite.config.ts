import { defineConfig, loadEnv, type Plugin } from 'vite';

// Le SDK est servi par la console (ADR-0021 de la plateforme) : ni le build ni le serveur de
// développement ne le résolvent. Le navigateur le demande, et le proxy ci-dessous le transmet.
const SDK_IMPORT = /^\/sdk\//;

const externalSdk: Plugin = {
  name: 'capslock-external-sdk',
  enforce: 'pre',
  resolveId: (id) => (SDK_IMPORT.test(id) ? { id, external: true } : null),
};

export default defineConfig(({ mode }) => {
  // Console CAPSLOCK qui sert le SDK et la banque d'assets (fichier .env : CAPSLOCK_URL).
  const platform = loadEnv(mode, '.', '').CAPSLOCK_URL || 'http://localhost:8080';
  return {
    base: './',
    plugins: [externalSdk],
    server: {
      port: 5175,
      strictPort: true,
      // L'iframe du jeu n'a pas allow-same-origin : son origine est « null ».
      cors: true,
      proxy: { '/sdk': platform, '/assets/bank': platform },
    },
  };
});
