import { useEffect, useState } from 'react';

/** Roteamento por hash: funciona em hospedagem estática (GitHub Pages) e em recarregamentos diretos. */
export interface Rota {
  caminho: string[];
  params: URLSearchParams;
}

function lerRota(): Rota {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [p, q = ''] = hash.split('?');
  return { caminho: p.split('/').filter(Boolean), params: new URLSearchParams(q) };
}

export function useRota(): Rota {
  const [rota, setRota] = useState(lerRota);
  useEffect(() => {
    const f = () => {
      setRota(lerRota());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return rota;
}

export function href(caminho: string, params?: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => v && q.set(k, v));
  const s = q.toString();
  return `#/${caminho}${s ? `?${s}` : ''}`;
}

export function navegar(caminho: string, params?: Record<string, string | undefined>) {
  window.location.hash = href(caminho, params);
}
