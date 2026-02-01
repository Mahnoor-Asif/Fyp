import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import AdminProviderRegistrations from './pages/AdminProviderRegistrations';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/admin/providers" element={<AdminProviderRegistrations />} />
        {/* ...other routes... */}
      </Routes>
    </Router>
  );
}

export default App;