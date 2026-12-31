import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import reportWebVitals from './reportWebVitals';
import 'react-toastify/dist/ReactToastify.css';
import './ui/overlay/toast.css';
import { AppToasts } from './ui/overlay/AppToasts';
import { ThemeProvider } from './ui/theme/ThemeProvider';
import './index.css';
import { installDevtoolsGuard } from './utils/devtoolsGuard';

// Chỉ ở bản đã build: khi phát triển vẫn cần DevTools.
if (process.env.NODE_ENV === 'production') installDevtoolsGuard();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <ThemeProvider>
      <App />
      <AppToasts />
    </ThemeProvider>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
