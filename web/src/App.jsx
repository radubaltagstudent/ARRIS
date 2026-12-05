import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Harta from './pages/Harta';
import Lucrari from './pages/Lucrari';
import LucrareNoua from './pages/LucrareNoua';
import LucrareDetaliu from './pages/LucrareDetaliu';
import Devize from './pages/Devize';
import Neincasate from './pages/Neincasate';
import Clienti from './pages/Clienti';
import Echipa from './pages/Echipa';
import Preturi from './pages/Preturi';
import Raport from './pages/Raport';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/r/:id" element={<Raport />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Harta />} />
          <Route path="/lucrari" element={<Lucrari />} />
          <Route path="/lucrare-noua" element={<LucrareNoua />} />
          <Route path="/lucrare/:id" element={<LucrareDetaliu />} />
          <Route path="/devize" element={<Devize />} />
          <Route path="/clienti" element={<Clienti />} />
          <Route path="/echipa" element={<Echipa />} />
          <Route path="/neincasate" element={<Neincasate />} />
          <Route path="/preturi" element={<Preturi />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
