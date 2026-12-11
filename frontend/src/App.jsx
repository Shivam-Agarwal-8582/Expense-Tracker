import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CategoryProvider } from './context/CategoryContext';
import { RefreshProvider } from './context/RefreshContext';
import { NetworkProvider } from './context/NetworkContext';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CategoryProvider>
          <RefreshProvider>
            <NetworkProvider>
              <AppRoutes />
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 3000,
                  style: {
                    borderRadius: '12px',
                    fontSize: '13px',
                    fontWeight: 500,
                  },
                }}
              />
            </NetworkProvider>
          </RefreshProvider>
        </CategoryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
