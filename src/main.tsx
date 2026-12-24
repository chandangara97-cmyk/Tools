import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './services/auth';
import { UserTypeGate } from './components/UserTypeGate';
import { LoginGate } from './components/LoginGate';
import './services/serverClock';
import './index.css';
import './theme-ce.css';
import { loadLocalData } from './services/localDb';

// The whole app, including the hub page, opens only after a town sign-in.
loadLocalData().then(() => {
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <LoginGate>
        <UserTypeGate>
          <App />
        </UserTypeGate>
      </LoginGate>
    </AuthProvider>
  </React.StrictMode>
);
}).catch(() => {
  const m = document.querySelector('#root p');
  if (m) m.textContent = 'Data could not load. Please reload the page.';
});
