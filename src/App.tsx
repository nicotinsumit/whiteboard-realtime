import React from 'react';
import { AuthProvider } from './contexts/AuthContext';
import AuthWrapper from './components/AuthWrapper';
import WhiteboardList from './components/WhiteboardList';
import './App.css';
import './components/Whiteboard.css';
import './components/Auth.css';

function App() {
  return (
    <AuthProvider>
      <AuthWrapper>
        <div className="App">
          <WhiteboardList />
        </div>
      </AuthWrapper>
    </AuthProvider>
  );
}

export default App;
