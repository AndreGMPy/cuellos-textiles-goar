import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import propuestas from './src/data/es/propuestas.json' with { type: 'json' };
import negocio from './src/data/negocio.json' with { type: 'json' };

// Importa sólo las fotos de propuestas aprobadas. Las demás nunca llegan a dist/.
const fotosAprobadas = {
  name: 'fotos-aprobadas',
  resolveId: (id) => (id === 'virtual:fotos-aprobadas' ? '\0fotos-aprobadas' : undefined),
  load: (id) => {
    if (id !== '\0fotos-aprobadas') return;
    const l = propuestas.lista.filter((p) => p.aprobada);
    return `${l.map((p, i) => `import * as f${i} from '/${p.archivo}';`).join('\n')}\nexport default { ${l.map((p, i) => `'/${p.archivo}': f${i}`).join(', ')} };`;
  },
};

export default defineConfig({
  site: negocio.sitio,
  trailingSlash: 'always',
  // Español en la raíz. Para inglés: agregar 'en', crear src/data/en y src/pages/en.
  i18n: { defaultLocale: 'es', locales: ['es'], routing: { prefixDefaultLocale: false } },
  integrations: [sitemap({ filter: (u) => !u.includes('/cotizacion/') })],
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'auto' },
  vite: { plugins: [fotosAprobadas] },
});
