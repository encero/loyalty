import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { ConvexReactClient } from 'convex/react';
import { Toaster } from 'sonner';
import './index.css';
import App from './App.tsx';

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

// Register PWA service worker
if ('serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      onNeedRefresh() {
        // Optionally prompt user to reload for update
        console.log('New version available');
      },
      onOfflineReady() {
        console.log('App ready for offline use');
      },
    });
  }).catch(() => {
    // PWA registration failed, likely in dev mode without vite-plugin-pwa
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConvexAuthProvider client={convex}>
      <App />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#0a0f0a',
            border: '1px solid #003b10',
            color: '#00ff41',
            fontFamily: 'VT323, monospace',
          },
        }}
      />
    </ConvexAuthProvider>
  </StrictMode>,
);
