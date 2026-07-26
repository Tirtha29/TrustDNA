import { Toaster } from 'react-hot-toast';
import AppRouter from './router/AppRouter.jsx';
import { ShopProvider } from './context/ShopContext.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';

function App() {
  return (
    <ErrorBoundary>
      <ShopProvider>
        <AppRouter />
        <Toaster position="top-center" gutter={8} />
      </ShopProvider>
    </ErrorBoundary>
  );
}

export default App;
