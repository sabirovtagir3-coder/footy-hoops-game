import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles/App.css';

// ⚠️ StrictMode убран специально: в dev-режиме он монтирует компоненты 2 раза,
// что создавало 2 WebSocket подключения одновременно и приводило к разрыву соединения.
ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
);