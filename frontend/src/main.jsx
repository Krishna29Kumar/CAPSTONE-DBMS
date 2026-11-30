import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PortalLayout from './layouts/PortalLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import './index.css';

function Home() {
  const { user } = useAuth();
  return user ? <Navigate to={`/${user.role}`} replace /> : <Login />;
}

function RegisterRoute() {
  const { user } = useAuth();
  return user ? <Navigate to={`/${user.role}`} replace /> : <Register />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<RegisterRoute />} />

          {['user', 'doctor', 'manager', 'hospital'].map(role => (
            <Route key={role} element={<ProtectedRoute roles={[role]} />}>
              <Route path={`/${role}`} element={<PortalLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="members" element={<Dashboard section="members" />} />
                <Route path="camps" element={<Dashboard section="camps" />} />
                <Route path="analytics" element={<Dashboard section="analytics" />} />
              </Route>
            </Route>
          ))}

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

const container = document.getElementById('root');
if (!container._reactRoot) {
  container._reactRoot = createRoot(container);
}
container._reactRoot.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
