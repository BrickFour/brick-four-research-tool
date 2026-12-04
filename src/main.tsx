import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Silence benign development WebSocket connection rejections in browser environment
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    if (
      event.reason && 
      (event.reason.message?.includes('websocket') || 
       event.reason.message?.includes('WebSocket') ||
       event.reason.message?.includes('failed to connect'))
    ) {
      event.preventDefault();
    }
  });
  window.addEventListener('error', (event) => {
    if (
      event.message && 
      (event.message.includes('websocket') || 
       event.message.includes('WebSocket') ||
       event.message.includes('failed to connect'))
    ) {
      event.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

