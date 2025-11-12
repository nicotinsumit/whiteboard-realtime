import React, { useState, useRef, useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import CollaborationPanel from './CollaborationPanel';
import './CollaborationPanel.css';

interface Point {
  x: number;
  y: number;
}

interface DrawingPath {
  id: string;
  points: Point[];
  color: string;
  brushSize: number;
  tool: 'pen' | 'eraser';
}

interface StickyNote {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

interface WhiteboardProps {
  whiteboardId: string;
}

const Whiteboard: React.FC<WhiteboardProps> = ({ whiteboardId }) => {
  const { user, token } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  // const [paths, setPaths] = useState<DrawingPath[]>([]);
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([]);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(2);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [userRole, setUserRole] = useState<string>('viewer');
  const [canEdit, setCanEdit] = useState<boolean>(false);
  const [roomUsers, setRoomUsers] = useState<any[]>([]);
  const [cursors, setCursors] = useState<Record<string, { x: number; y: number; username: string; userId: string }>>({});
  const [whiteboardDetails, setWhiteboardDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const colors = ['#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#FFFFFF'];

  useEffect(() => {
    if (!user || !token) return;

    // Fetch whiteboard details
    const fetchWhiteboardDetails = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards/${whiteboardId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setWhiteboardDetails(data);
          setStickyNotes(data.stickyNotes || []);
          setLoading(false);
        } else {
          console.error('Failed to fetch whiteboard details');
          setLoading(false);
        }
      } catch (error) {
        console.error('Error fetching whiteboard:', error);
        setLoading(false);
      }
    };

    fetchWhiteboardDetails();

    const socketInstance = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:4000');
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      setIsConnected(true);
      socketInstance.emit('join-whiteboard', {
        whiteboardId: whiteboardId,
        token: token
      });
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('room-info', (data) => {
      setUserRole(data.yourRole);
      setCanEdit(data.canEdit);
      setRoomUsers(data.users);
    });

    socketInstance.on('user-joined', (data) => {
      setRoomUsers(prev => [...prev.filter(u => u.socketId !== data.socketId), data]);
    });

    socketInstance.on('user-left', (data) => {
      setRoomUsers(prev => prev.filter(u => u.socketId !== data.socketId));
      setCursors((prev: Record<string, { x: number; y: number; username: string; userId: string }>) => {
        const newCursors = { ...prev };
        delete newCursors[data.socketId];
        return newCursors;
      });
    });

    socketInstance.on('cursor-move', (data) => {
      setCursors(prev => ({
        ...prev,
        [data.socketId]: {
          x: data.x,
          y: data.y,
          username: data.username,
          userId: data.userId
        }
      }));
    });

    socketInstance.on('error', (error) => {
      console.error('Socket error:', error);
      alert(error.message);
    });

    socketInstance.on('drawing', (data: DrawingPath) => {
      // setPaths(prev => [...prev, data]);
      drawPath(data);
    });

    socketInstance.on('drawing-start', () => {
      // Handle drawing start from other users
    });

    socketInstance.on('drawing-end', () => {
      // Handle drawing end from other users
    });

    socketInstance.on('sticky-note-add', (data: StickyNote) => {
      setStickyNotes(prev => [...prev, data]);
    });

    socketInstance.on('sticky-note-update', (data: StickyNote) => {
      setStickyNotes(prev => prev.map(note => note.id === data.id ? data : note));
    });

    socketInstance.on('sticky-note-delete', (data: { id: string }) => {
      setStickyNotes(prev => prev.filter(note => note.id !== data.id));
    });

    socketInstance.on('clear-board', () => {
      // setPaths([]);
      setStickyNotes([]);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [whiteboardId, user, token]); // eslint-disable-next-line react-hooks/exhaustive-deps

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, []); // eslint-disable-next-line react-hooks/exhaustive-deps

  const drawPath = useCallback((path: DrawingPath) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = path.tool === 'eraser' ? '#FFFFFF' : path.color;
    ctx.lineWidth = path.tool === 'eraser' ? path.brushSize * 2 : path.brushSize;
    ctx.globalCompositeOperation = path.tool === 'eraser' ? 'destination-out' : 'source-over';

    ctx.beginPath();
    path.points.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });
    ctx.stroke();
  }, []);

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (socket && isConnected) {
      const point = getMousePos(e);
      socket.emit('cursor-move', {
        x: point.x,
        y: point.y,
        whiteboardId: whiteboardId
      });
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const point = getMousePos(e);
    setCurrentPath([point]);

    if (socket) {
      socket.emit('drawing-start', { whiteboardId });
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const point = getMousePos(e);
    const newPath = [...currentPath, point];
    setCurrentPath(newPath);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : selectedColor;
    ctx.lineWidth = tool === 'eraser' ? brushSize * 2 : brushSize;
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';

    ctx.beginPath();
    ctx.moveTo(currentPath[currentPath.length - 1].x, currentPath[currentPath.length - 1].y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    if (socket) {
      socket.emit('drawing', {
        whiteboardId,
        points: [currentPath[currentPath.length - 1], point],
        color: selectedColor,
        brushSize,
        tool
      });
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (currentPath.length > 0) {
      // const newPath: DrawingPath = {
      //   id: Date.now().toString(),
      //   points: currentPath,
      //   color: selectedColor,
      //   brushSize,
      //   tool
      // };
      // setPaths(prev => [...prev, newPath]);
    }

    setCurrentPath([]);

    if (socket) {
      socket.emit('drawing-end', { whiteboardId });
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // setPaths([]);
    setStickyNotes([]);

    if (socket) {
      socket.emit('clear-board', { whiteboardId });
    }
  };

  const addStickyNote = () => {
    if (!canEdit) {
      alert('You do not have permission to add sticky notes');
      return;
    }

    const newNote: StickyNote = {
      id: Date.now().toString(),
      text: 'New Note',
      x: Math.random() * 400,
      y: Math.random() * 300,
      width: 200,
      height: 150,
      color: '#ffeb3b'
    };

    setStickyNotes(prev => [...prev, newNote]);

    if (socket) {
      socket.emit('sticky-note-add', {
        whiteboardId,
        ...newNote
      });
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <h2>Loading whiteboard...</h2>
      </div>
    );
  }

  return (
    <div className="whiteboard-container">
      {whiteboardDetails && (
        <CollaborationPanel
          whiteboardId={whiteboardId}
          owner={whiteboardDetails.owner}
          collaborators={whiteboardDetails.collaborators || []}
          isPublic={whiteboardDetails.isPublic}
          onUpdate={() => {
            // Refresh whiteboard details
            fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api/whiteboards/${whiteboardId}`, {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })
            .then(res => res.json())
            .then(data => setWhiteboardDetails(data))
            .catch(err => console.error('Error refreshing whiteboard:', err));
          }}
        />
      )}
      
      <div className="toolbar">
        <div className="connection-status">
          {isConnected ? (
            <span style={{ color: 'green' }}>● Connected</span>
          ) : (
            <span style={{ color: 'red' }}>● Disconnected</span>
          )}
        </div>
        
        <div className="user-role">
          <span>Role: <strong>{userRole}</strong></span>
          {!canEdit && <span style={{ color: '#ff6b6b', fontSize: '12px' }}> (View Only)</span>}
        </div>

        <div className="room-users">
          <span>Users Online: {roomUsers.length + 1}</span>
          <div className="user-list">
            {user && <span>● {user.username} (You)</span>}
            {roomUsers.map((u) => (
              <span key={u.socketId}>● {u.username}</span>
            ))}
          </div>
        </div>
        
        <div className="tool-selection">
          <button
            className={tool === 'pen' ? 'active' : ''}
            onClick={() => setTool('pen')}
          >
            ✏️ Pen
          </button>
          <button
            className={tool === 'eraser' ? 'active' : ''}
            onClick={() => setTool('eraser')}
          >
            🧹 Eraser
          </button>
        </div>

        <div className="color-palette">
          {colors.map(color => (
            <button
              key={color}
              className={`color-button ${selectedColor === color ? 'selected' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => setSelectedColor(color)}
            />
          ))}
        </div>

        <div className="brush-size">
          <label>Size: {brushSize}</label>
          <input
            type="range"
            min="1"
            max="20"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
          />
        </div>

        <button onClick={addStickyNote}>📝 Add Note</button>
        <button onClick={clearCanvas}>🗑️ Clear</button>
      </div>

      <div style={{ position: 'relative', display: 'inline-block' }}>
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="whiteboard-canvas"
          onMouseDown={startDrawing}
          onMouseMove={(e) => {
            handleMouseMove(e);
            draw(e);
          }}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          style={{
            cursor: canEdit ? 'crosshair' : 'not-allowed',
            opacity: canEdit ? 1 : 0.8
          }}
        />
        
        {/* Render other users' cursors */}
        {Object.entries(cursors).map(([socketId, cursor]) => (
          <div
            key={socketId}
            style={{
              position: 'absolute',
              left: cursor.x,
              top: cursor.y,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: 1000
            }}
          >
            <div style={{
              width: '20px',
              height: '20px',
              backgroundColor: '#ff6b6b',
              borderRadius: '50%',
              border: '2px solid white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }} />
            <div style={{
              position: 'absolute',
              top: '25px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(0,0,0,0.8)',
              color: 'white',
              padding: '2px 6px',
              borderRadius: '3px',
              fontSize: '12px',
              whiteSpace: 'nowrap'
            }}>
              {cursor.username}
            </div>
          </div>
        ))}
      </div>

      {stickyNotes.map(note => (
        <div
          key={note.id}
          className="sticky-note"
          style={{
            position: 'absolute',
            left: note.x,
            top: note.y,
            width: note.width,
            height: note.height,
            backgroundColor: note.color,
            border: '1px solid #ccc',
            padding: '10px',
            borderRadius: '5px',
            boxShadow: '2px 2px 5px rgba(0,0,0,0.2)'
          }}
        >
          <textarea
            value={note.text}
            onChange={(e) => {
              const updatedNote = { ...note, text: e.target.value };
              setStickyNotes(prev => prev.map(n => n.id === note.id ? updatedNote : n));
              if (socket) {
                socket.emit('sticky-note-update', { whiteboardId, ...updatedNote });
              }
            }}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              background: 'transparent',
              resize: 'none',
              outline: 'none'
            }}
          />
          <button
            onClick={() => {
              setStickyNotes(prev => prev.filter(n => n.id !== note.id));
              if (socket) {
                socket.emit('sticky-note-delete', { whiteboardId, id: note.id });
              }
            }}
            style={{
              position: 'absolute',
              top: '5px',
              right: '5px',
              background: 'red',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '20px',
              height: '20px',
              cursor: 'pointer'
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};

export default Whiteboard;