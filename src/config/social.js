// @ts-check
/**
 * Configuración centralizada de enlaces de contacto y redes sociales.
 * Pega tu URL real de LinkedIn en LINKEDIN_URL cuando esté lista
 * (ej. 'https://www.linkedin.com/in/renato-follert/').
 */
export const SOCIAL_CONFIG = {
  email: 'renatofollert2@gmail.com',
  instagram: 'https://instagram.com/follertvisions',
  instagramHandle: '@follertvisions',
  /** Pega aquí tu perfil real de LinkedIn. */
  linkedin: 'https://www.linkedin.com/in/renato-follert-393b74266',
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
 * Conecta todos los enlaces [data-social="linkedin"] únicamente en los footers.
 * Si SOCIAL_CONFIG.linkedin está vacío, no inventa ninguna URL: mantiene un botón
 * accesible marcado como pendiente de enlace sin romper la navegación.
 * @param {ParentNode} [root]
 */
export function bindFooterSocial(root = document) {
  const url = (SOCIAL_CONFIG.linkedin || '').trim();
  const hasUrl = /^https?:\/\//i.test(url);

  root.querySelectorAll('[data-social="linkedin"]').forEach((el) => {
    if (el.getAttribute('data-social-bound') === '1') return;
    el.setAttribute('data-social-bound', '1');

    if (!el.querySelector('svg')) {
      el.insertAdjacentHTML('afterbegin', LINKEDIN_SVG);
    }

    if (hasUrl) {
      el.setAttribute('href', url);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
      el.setAttribute('aria-label', 'LinkedIn de Renato Follert (abre en nueva pestaña)');
      el.removeAttribute('aria-disabled');
      el.removeAttribute('title');
      el.setAttribute('data-cursor', 'Abrir');
    } else {
      el.removeAttribute('href');
      el.setAttribute('role', 'link');
      el.setAttribute('aria-disabled', 'true');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', 'LinkedIn de Renato Follert (perfil por enlazar en src/config/social.js)');
      el.setAttribute('title', 'Agrega tu URL de LinkedIn en src/config/social.js');
      el.addEventListener('click', (event) => {
        event.preventDefault();
      });
    }
  });
}
