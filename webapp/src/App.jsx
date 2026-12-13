import { Routes, Route } from 'react-router';

import Home from './components/Home';
import Header from './components/Header';
import Cube from './components/Cube';
import NotFound from './components/NotFound';
import './App.css';

// The router itself is provided by the caller (BrowserRouter in main.jsx,
// MemoryRouter in tests).
export default function App() {
  return (
    <div>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cube/:cubeId" element={<Cube />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
