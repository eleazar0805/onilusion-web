import coreWebVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...coreWebVitals,
  {
    rules: {
      // Consentimiento, matchMedia y scroll solo existen en el navegador: leerlos
      // al montar evita diferencias con el HTML prerenderizado.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  { ignores: ['.next/**', 'next-env.d.ts'] },
];

export default config;
