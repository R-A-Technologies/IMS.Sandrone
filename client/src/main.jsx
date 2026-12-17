import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles.css';

// Apply the saved theme before React paints so branded assets match the page theme.
const initialTheme = localStorage.getItem('saandrone_theme') === 'light' ? 'light' : 'dark';
document.documentElement.dataset.theme = initialTheme;
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><App/></BrowserRouter></React.StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Service worker registration failed:', error));
  });
}
