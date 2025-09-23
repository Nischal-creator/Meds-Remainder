import React, { useState } from 'react';
import './App.css';
import RegForm from './components/regform';
import Sidebar from './components/sidebar';
import Home from './components/home';
import Medicines from './components/medicines';
import History from './components/history';
import Toast from './components/toast';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isRegistered, setIsRegistered] = useState(false);
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  const handleLogout = () => {
    setIsRegistered(false);
    setUser(null);
  };

  let content;
  if (activeTab === 'home') {
    content = <Home user={user} showToast={showToast} />;
  } else if (activeTab === 'medications') {
    content = <Medicines user={user} showToast={showToast} />;
  } else if (activeTab === 'history') {
    content = <History user={user} showToast={showToast} />;
  }

  if (!isRegistered) {
    return <><RegForm onRegisterSuccess={(userData) => { setUser(userData); setIsRegistered(true); showToast('Registration successful!', 'success'); }} showToast={showToast} /><Toast message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, message: '' })} /></>;
  }

  return (
    <div className="App">
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} onLogout={handleLogout} user={user} />
      <div className="main-content">
        {React.cloneElement(content, {
          showToast: (msg, type) => {
            // Map types for specific actions
            if (msg.includes('added')) type = 'blue';
            else if (msg.includes('deleted')) type = 'error';
            else if (msg.includes('updated')) type = 'warning';
            else if (msg.includes('Registration')) type = 'success';
            showToast(msg, type);
          }
        })}
      </div>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, message: '' })} />
    </div>
  );
}

export default App;
