import { useSyncExternalStore } from 'react';

/** Evento que o Chrome/Android dispara quando o site pode ser instalado. */
interface EventoInstalacao extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let pedido: EventoInstalacao | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** Registra o service worker (só no build publicado) e pede armazenamento persistente. */
export function iniciarPwa() {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`)
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          const urls = performance
            .getEntriesByType('resource')
            .map((r) => r.name)
            .filter((u) => u.startsWith(location.origin));
          reg.active?.postMessage({ tipo: 'guardar', urls });
        })
        .catch(() => {
          /* sem service worker o app continua funcionando online */
        });
    });
  }

  // Pede ao navegador que não apague os dados do site (progresso) quando faltar espaço.
  // Em app instalado o Chrome costuma conceder sem perguntar.
  navigator.storage?.persist?.().catch(() => {});

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pedido = e as EventoInstalacao;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    pedido = null;
    avisar();
  });
}

/** O app está aberto como aplicativo instalado (fora da aba do navegador)? */
export const rodandoInstalado = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** `true` quando o navegador oferece instalação e o app ainda não está instalado. */
export function usePodeInstalar(): boolean {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => pedido !== null && !rodandoInstalado(),
  );
}

export async function instalar() {
  if (!pedido) return;
  const p = pedido;
  pedido = null;
  avisar();
  await p.prompt();
}
