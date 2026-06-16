import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import '@/index.css';

// Google Analytics
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-PXMPRTD25X');

// Global Error Handler for uncaught exceptions
window.onerror = function(message, source, lineno, colno, error) {
  console.error('Global error caught:', { message, source, lineno, colno, error });
  
  // Prevent infinite loops if the error is related to loading chunks
  if (message && typeof message === 'string' && (message.includes('Loading chunk') || message.includes('Load failed') || message.includes('Importing a module script failed'))) {
     const pageHasAlreadyBeenForceRefreshed = JSON.parse(
      window.sessionStorage.getItem('page-has-been-force-refreshed') || 'false'
    );
    if (!pageHasAlreadyBeenForceRefreshed) {
      window.sessionStorage.setItem('page-has-been-force-refreshed', 'true');
      window.location.reload();
    }
  }
  return false;
};

// Handle unhandled promise rejections
window.onunhandledrejection = function(event) {
  console.error('Unhandled promise rejection:', event.reason);
  if (event.reason && event.reason.message && (event.reason.message.includes('Loading chunk') || event.reason.message.includes('Load failed'))) {
     const pageHasAlreadyBeenForceRefreshed = JSON.parse(
      window.sessionStorage.getItem('page-has-been-force-refreshed') || 'false'
    );
    if (!pageHasAlreadyBeenForceRefreshed) {
      window.sessionStorage.setItem('page-has-been-force-refreshed', 'true');
      window.location.reload();
    }
  }
};

// Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
        
        // Check for updates
        registration.onupdatefound = () => {
          const installingWorker = registration.installing;
          if (installingWorker == null) {
            return;
          }
          installingWorker.onstatechange = () => {
            if (installingWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                console.log('New content is available and will be used when all tabs for this page are closed.');
              } else {
                console.log('Content is cached for offline use.');
              }
            }
          };
        };
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

try {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <App />
  );
} catch (error) {
  console.error("Failed to render root:", error);
  document.body.innerHTML = '<div style="padding: 20px; text-align: center;"><h1>Something went wrong</h1><p>Please refresh the page.</p></div>';
}