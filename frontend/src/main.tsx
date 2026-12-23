import { createRoot } from 'react-dom/client';

import { ConnectPage } from './pages/connect/ConnectPage';
import './app/global.css';

createRoot(document.getElementById('root')!).render(<ConnectPage />);
