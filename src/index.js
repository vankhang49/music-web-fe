import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import { ThemeProvider as LvqThemeProvider } from 'lvq';
import { ThemeProvider } from './ui/theme/ThemeProvider';
import { LvqThemeBridge } from './ui/theme/LvqThemeBridge';
import { themeConfig } from './lib';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <ThemeProvider>
      {/* Tạm: lvq còn dùng context riêng; cầu nối giữ đồng bộ. Xoá ở Task 13. */}
      <LvqThemeProvider themeConfig={themeConfig}>
        <LvqThemeBridge>
          <App />
          <ToastContainer />
        </LvqThemeBridge>
      </LvqThemeProvider>
    </ThemeProvider>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
