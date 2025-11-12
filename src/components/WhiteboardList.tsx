import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Whiteboard from './Whiteboard';

interface WhiteboardData {
  _id: string;
  name: string;
  lastModified: string;
  createdAt: string;
}

const WhiteboardList: React.FC = () => {
  const { user, logout } = useAuth();
  const [whiteboards, setWhiteboards] = useState<WhiteboardData[]>([]);
  const [selectedWhiteboard, setSelectedWhiteboard] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newBoardName, setNewBoardName] = useState('');

  useEffect(() => {
    fetchWhiteboards();
  }, []);

  const fetchWhiteboards = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error('Failed to fetch whiteboards');
      }
      const data = await response.json();
      setWhiteboards(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const createWhiteboard = async () => {
    if (!newBoardName.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          id: Date.now().toString(),
          name: newBoardName,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create whiteboard');
      }

      const newBoard = await response.json();
      setWhiteboards(prev => [newBoard, ...prev]);
      setNewBoardName('');
      setSelectedWhiteboard(newBoard._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const deleteWhiteboard = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete whiteboard');
      }

      setWhiteboards(prev => prev.filter(board => board._id !== id));
      if (selectedWhiteboard === id) {
        setSelectedWhiteboard(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <h2>Loading whiteboards...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '50px', color: 'red' }}>
        <h2>Error: {error}</h2>
        <button onClick={fetchWhiteboards}>Retry</button>
      </div>
    );
  }

  if (selectedWhiteboard) {
    return (
      <div>
        <div style={{ padding: '20px', backgroundColor: '#f0f0f0' }}>
          <button 
            onClick={() => setSelectedWhiteboard(null)}
            style={{
              padding: '10px 20px',
              marginBottom: '10px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            ← Back to Whiteboards
          </button>
          <h2>Whiteboard: {whiteboards.find(b => b._id === selectedWhiteboard)?.name}</h2>
        </div>
        <Whiteboard whiteboardId={selectedWhiteboard} />
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>My Whiteboards</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span>Welcome, <strong>{user?.username}</strong>!</span>
          <button
            onClick={logout}
            style={{
              padding: '8px 16px',
              backgroundColor: '#dc3545',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Logout
          </button>
        </div>
      </div>
      
      <div style={{ marginBottom: '30px', display: 'flex', gap: '10px' }}>
        <input
          type="text"
          placeholder="Enter whiteboard name"
          value={newBoardName}
          onChange={(e) => setNewBoardName(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && createWhiteboard()}
          style={{
            padding: '10px',
            border: '1px solid #ddd',
            borderRadius: '5px',
            fontSize: '16px',
            flex: '1'
          }}
        />
        <button
          onClick={createWhiteboard}
          disabled={!newBoardName.trim()}
          style={{
            padding: '10px 20px',
            backgroundColor: newBoardName.trim() ? '#28a745' : '#ccc',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: newBoardName.trim() ? 'pointer' : 'not-allowed'
          }}
        >
          Create Whiteboard
        </button>
      </div>

      {whiteboards.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <h3>No whiteboards yet. Create your first one!</h3>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {whiteboards.map((board) => (
            <div
              key={board._id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '20px',
                backgroundColor: 'white',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                cursor: 'pointer',
                transition: 'transform 0.2s ease'
              }}
              onClick={() => setSelectedWhiteboard(board._id)}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>{board.name}</h3>
              <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                Created: {new Date(board.createdAt).toLocaleDateString()}
              </p>
              <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                Last Modified: {new Date(board.lastModified).toLocaleDateString()}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteWhiteboard(board._id);
                }}
                style={{
                  marginTop: '10px',
                  padding: '5px 10px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WhiteboardList;