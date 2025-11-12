import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './CollaborationPanel.css';

interface Collaborator {
  user: {
    _id: string;
    username: string;
    email: string;
  };
  permission: 'view' | 'edit' | 'admin';
  addedAt: string;
}

interface CollaborationPanelProps {
  whiteboardId: string;
  owner: {
    _id: string;
    username: string;
    email: string;
  };
  collaborators: Collaborator[];
  isPublic: boolean;
  onUpdate: () => void;
}

const CollaborationPanel: React.FC<CollaborationPanelProps> = ({
  whiteboardId,
  owner,
  collaborators,
  isPublic,
  onUpdate
}) => {
  const { user, token } = useAuth();
  const [showPanel, setShowPanel] = useState(false);
  const [newCollaboratorEmail, setNewCollaboratorEmail] = useState('');
  const [newCollaboratorPermission, setNewCollaboratorPermission] = useState<'view' | 'edit' | 'admin'>('view');
  const [loading, setLoading] = useState(false);

  const isOwner = user?._id === owner._id;

  const addCollaborator = async () => {
    if (!newCollaboratorEmail.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards/${whiteboardId}/collaborators`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: newCollaboratorEmail,
          permission: newCollaboratorPermission
        })
      });

      if (response.ok) {
        setNewCollaboratorEmail('');
        onUpdate();
      } else {
        const error = await response.json();
        alert(error.message);
      }
    } catch (error) {
      console.error('Error adding collaborator:', error);
      alert('Failed to add collaborator');
    } finally {
      setLoading(false);
    }
  };

  const removeCollaborator = async (userId: string) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards/${whiteboardId}/collaborators/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        onUpdate();
      } else {
        const error = await response.json();
        alert(error.message);
      }
    } catch (error) {
      console.error('Error removing collaborator:', error);
      alert('Failed to remove collaborator');
    }
  };

  const toggleVisibility = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards/${whiteboardId}/visibility`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        onUpdate();
      } else {
        const error = await response.json();
        alert(error.message);
      }
    } catch (error) {
      console.error('Error toggling visibility:', error);
      alert('Failed to toggle visibility');
    }
  };

  const copyShareLink = () => {
    const shareUrl = `${window.location.origin}/whiteboard/${whiteboardId}`;
    navigator.clipboard.writeText(shareUrl);
    alert('Share link copied to clipboard!');
  };

  return (
    <div className="collaboration-panel">
      <button
        onClick={() => setShowPanel(!showPanel)}
        className="collaboration-toggle"
      >
        👥 Collaboration
      </button>

      {showPanel && (
        <div className="collaboration-content">
          <div className="share-section">
            <h3>Share Whiteboard</h3>
            <div className="share-controls">
              <button onClick={copyShareLink} className="share-button">
                📋 Copy Share Link
              </button>
              {isOwner && (
                <button onClick={toggleVisibility} className="visibility-button">
                  {isPublic ? '🔒 Make Private' : '🌍 Make Public'}
                </button>
              )}
            </div>
            {isPublic && (
              <p className="public-notice">This whiteboard is publicly accessible</p>
            )}
          </div>

          {isOwner && (
            <div className="add-collaborator">
              <h3>Add Collaborator</h3>
              <div className="collaborator-form">
                <input
                  type="email"
                  placeholder="Enter email address"
                  value={newCollaboratorEmail}
                  onChange={(e) => setNewCollaboratorEmail(e.target.value)}
                  className="email-input"
                />
                <select
                  value={newCollaboratorPermission}
                  onChange={(e) => setNewCollaboratorPermission(e.target.value as 'view' | 'edit' | 'admin')}
                  className="permission-select"
                >
                  <option value="view">👁️ View Only</option>
                  <option value="edit">✏️ Can Edit</option>
                  <option value="admin">🔧 Admin</option>
                </select>
                <button
                  onClick={addCollaborator}
                  disabled={loading || !newCollaboratorEmail.trim()}
                  className="add-button"
                >
                  {loading ? 'Adding...' : 'Add'}
                </button>
              </div>
            </div>
          )}

          <div className="collaborators-list">
            <h3>Collaborators ({collaborators.length + 1})</h3>
            
            <div className="collaborator-item owner">
              <div className="collaborator-info">
                <span className="collaborator-name">{owner.username} (You)</span>
                <span className="collaborator-email">{owner.email}</span>
              </div>
              <span className="permission-badge owner">👑 Owner</span>
            </div>

            {collaborators.map((collaborator) => (
              <div key={collaborator.user._id} className="collaborator-item">
                <div className="collaborator-info">
                  <span className="collaborator-name">{collaborator.user.username}</span>
                  <span className="collaborator-email">{collaborator.user.email}</span>
                </div>
                <div className="collaborator-actions">
                  <span className={`permission-badge ${collaborator.permission}`}>
                    {collaborator.permission === 'view' && '👁️ View'}
                    {collaborator.permission === 'edit' && '✏️ Edit'}
                    {collaborator.permission === 'admin' && '🔧 Admin'}
                  </span>
                  {isOwner && (
                    <button
                      onClick={() => removeCollaborator(collaborator.user._id)}
                      className="remove-button"
                    >
                      ❌
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CollaborationPanel;