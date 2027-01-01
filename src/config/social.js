// @ts-check
/**
 * Configuración centralizada de contacto y perfiles profesionales verificados.
 * Campos opcionales (behance, portfolioPdfUrl) se ocultan en UI hasta ser configurados.
 */
export const SOCIAL_CONFIG = {
  email: 'renatofollert2@gmail.com',
  instagram: 'https://instagram.com/follertvisions',
  instagramHandle: '@follertvisions',
  linkedin: 'https://www.linkedin.com/in/renato-follert-393b74266',
  /** URL opcional verificada de Behance. Dejar vacío para ocultar el enlace. */
  behance: 'https://www.behance.net/renafollert',
  /** Ruta opcional verificada a un PDF estático. Dejar vacío para usar "Guardar como PDF". */
  portfolioPdfUrl: '',
  siteUrl: 'https://follertvisions.cl',
};

const LINKEDIN_SVG = `
  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
`;

/**
 * Conecta enlaces [data-social="linkedin"] y opcionales [data-social="behance"] / [data-portfolio-pdf].
 * Nunca fabrica URLs ni rutas de archivo inexistentes.
 * @param {ParentNode} [root]
 */
export function bindFooterSocial(root = document) {
  const linkedinUrl = (SOCIAL_CONFIG.linkedin || '').trim();
  const hasLinkedin = /^https?:\/\//i.test(linkedinUrl);

  root.querySelectorAll('[data-social="linkedin"]').forEach((el) => {
    if (el.getAttribute('data-social-bound') === '1') return;
    el.setAttribute('data-social-bound', '1');
    if (!el.querySelector('svg')) {
      el.insertAdjacentHTML('afterbegin', LINKEDIN_SVG);
    }
    if (hasLinkedin) {
      el.setAttribute('href', linkedinUrl);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
      el.setAttribute('aria-label', 'LinkedIn de Renato Follert (abre en nueva pestaña)');
    } else {
      el.remove();
    }
  });

  const behanceUrl = (SOCIAL_CONFIG.behance || '').trim();
  const hasBehance = /^https?:\/\//i.test(behanceUrl);
  root.querySelectorAll('[data-social="behance"]').forEach((el) => {
    if (hasBehance) {
      el.setAttribute('href', behanceUrl);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
      el.removeAttribute('hidden');
    } else {
      el.setAttribute('hidden', '');
      el.removeAttribute('href');
    }
  });

  const pdfUrl = (SOCIAL_CONFIG.portfolioPdfUrl || '').trim();
  root.querySelectorAll('[data-portfolio-pdf]').forEach((el) => {
    if (pdfUrl) {
      el.setAttribute('href', pdfUrl);
      el.setAttribute('download', '');
      el.textContent = 'Descargar portafolio (PDF)';
    } else {
      el.setAttribute('href', '/portafolio?print=1');
      el.removeAttribute('download');
      el.textContent = 'Guardar como PDF';
    }
  });
}
