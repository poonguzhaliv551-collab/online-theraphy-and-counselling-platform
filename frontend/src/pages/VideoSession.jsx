import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getSocket } from '../services/socket';
import { Video, VideoOff, Mic, MicOff, PhoneOff, Monitor, MonitorOff, Clock, User } from 'lucide-react';

const VideoSession = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const socket = getSocket();

  const { user } = useSelector((state) => state.auth);
  const counterpartName = location.state?.counterpartName || 'Counselor';

  // Video states
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  
  // Call status
  const [callStatus, setCallStatus] = useState('Initializing media devices...'); // 'ready', 'calling', 'connected', 'ended'
  
  // Timer state (50 minutes)
  const [timeLeft, setTimeLeft] = useState(3000); // 50 mins in seconds

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);

  const rtcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  // Timer loop
  useEffect(() => {
    if (callStatus === 'connected' && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [callStatus, timeLeft]);

  // Format time remaining
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  // Media capture and connection signaling setup
  useEffect(() => {
    const initCall = async () => {
      try {
        setCallStatus('Requesting microphone & camera access...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        setLocalStream(stream);
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        setCallStatus('Joining virtual consulting room...');
        // Join room
        socket.emit('join-video-room', {
          roomId,
          userId: user._id,
          userName: user.name
        });

        setCallStatus('Waiting for counterpart to join...');
      } catch (err) {
        console.error('Camera/Mic permission failed:', err);
        setCallStatus('Camera or Microphone permission denied. Please grant permission.');
      }
    };

    initCall();

    // Socket Event Handling
    socket.on('user-joined-video', async ({ userId, userName, socketId }) => {
      console.log(`Counterpart joined: ${userName}`);
      setCallStatus('Connecting call signaling...');
      
      // We are the caller - create offer
      await createPeerConnection(socketId);
      
      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);
      
      socket.emit('video-offer', { roomId, offer });
      setCallStatus('Initiating signaling handshake...');
    });

    socket.on('video-offer', async ({ offer, senderSocketId }) => {
      console.log('Received video-offer');
      setCallStatus('Responding to handshake...');
      
      // We are the receiver - accept offer
      await createPeerConnection(senderSocketId);
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer));
      
      const answer = await peerConnectionRef.current.createAnswer();
      await peerConnectionRef.current.setLocalDescription(answer);
      
      socket.emit('video-answer', { roomId, answer });
    });

    socket.on('video-answer', async ({ answer }) => {
      console.log('Received video-answer');
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      setCallStatus('connected');
    });

    socket.on('video-ice-candidate', async ({ candidate }) => {
      console.log('Received remote ICE candidate');
      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('Error adding ICE candidate', e);
        }
      }
    });

    socket.on('user-left-video', () => {
      console.log('Counterpart disconnected');
      setCallStatus('disconnected');
      setRemoteStream(null);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }
    });

    return () => {
      // Cleanup
      socket.emit('leave-video-room', { roomId, userId: user._id });
      socket.off('user-joined-video');
      socket.off('video-offer');
      socket.off('video-answer');
      socket.off('video-ice-candidate');
      socket.off('user-left-video');
      
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, [roomId, socket, user._id, user.name]);

  // Peer Connection helper
  const createPeerConnection = async (counterpartSocketId) => {
    peerConnectionRef.current = new RTCPeerConnection(rtcConfig);

    // Add local tracks
    const currentStream = localStreamRef.current;
    if (currentStream) {
      currentStream.getTracks().forEach((track) => {
        peerConnectionRef.current.addTrack(track, currentStream);
      });
    }

    // Handle remote tracks
    peerConnectionRef.current.ontrack = (event) => {
      console.log('Received remote track');
      const rStream = event.streams[0];
      setRemoteStream(rStream);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = rStream;
      }
      setCallStatus('connected');
    };

    // Handle ICE Candidates
    peerConnectionRef.current.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('video-ice-candidate', {
          roomId,
          candidate: event.candidate
        });
      }
    };
  };

  // UI Control toggles
  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const videoTrack = screenStream.getVideoTracks()[0];
        
        // Replace video track in RTCPeerConnection
        if (peerConnectionRef.current) {
          const senders = peerConnectionRef.current.getSenders();
          const sender = senders.find((s) => s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(videoTrack);
          }
        }

        // Show locally
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }

        // Handle stream end
        videoTrack.onended = () => {
          stopScreenSharing();
        };

        setIsScreenSharing(true);
      } catch (err) {
        console.error('Screen sharing failed:', err);
      }
    } else {
      stopScreenSharing();
    }
  };

  const stopScreenSharing = () => {
    if (peerConnectionRef.current && localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      const senders = peerConnectionRef.current.getSenders();
      const sender = senders.find((s) => s.track.kind === 'video');
      if (sender) {
        sender.replaceTrack(videoTrack);
      }
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
    setIsScreenSharing(false);
  };

  const handleEndCall = () => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    socket.emit('leave-video-room', { roomId, userId: user._id });
    navigate('/appointments');
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-10rem)] flex flex-col bg-slate-900 rounded-3xl overflow-hidden shadow-xl text-white relative">
      {/* Call Header */}
      <div className="p-4 bg-slate-950 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-600 rounded-xl">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold truncate">Telehealth Consulting Suite</h3>
            <p className="text-[10px] text-slate-400 capitalize">Room ID: {roomId}</p>
          </div>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 rounded-full text-xs font-semibold">
          <Clock className="w-4 h-4 text-accent-400" />
          <span>{formatTime(timeLeft)}</span>
        </div>
      </div>

      {/* Video feeds canvas area */}
      <div className="flex-1 relative p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950">
        
        {/* Local Feed */}
        <div className="relative bg-slate-850 rounded-2xl overflow-hidden border border-slate-850 shadow-inner flex items-center justify-center">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover transform -scale-x-100 ${isVideoOff ? 'hidden' : 'block'}`}
          />
          {isVideoOff && (
            <div className="flex flex-col items-center gap-2">
              <div className="p-4 bg-slate-800 rounded-full text-slate-400">
                <User className="w-8 h-8" />
              </div>
              <span className="text-xs text-slate-500 font-semibold">Camera is Turned Off</span>
            </div>
          )}
          <span className="absolute bottom-3 left-3 px-3 py-1 text-xs font-semibold bg-slate-900/80 rounded-lg backdrop-blur-sm border border-slate-800">
            You ({user.name})
          </span>
        </div>

        {/* Remote Feed */}
        <div className="relative bg-slate-850 rounded-2xl overflow-hidden border border-slate-850 shadow-inner flex items-center justify-center">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-center p-6">
              <div className="p-4 bg-slate-800 rounded-full text-slate-400 animate-pulse">
                <User className="w-8 h-8" />
              </div>
              <h4 className="text-sm font-bold text-slate-350">{counterpartName}</h4>
              <p className="text-xs text-slate-500 max-w-[200px]">
                {callStatus === 'connected' ? 'Rendering remote screen...' : callStatus}
              </p>
            </div>
          )}
          {remoteStream && (
            <span className="absolute bottom-3 left-3 px-3 py-1 text-xs font-semibold bg-slate-900/80 rounded-lg backdrop-blur-sm border border-slate-800">
              {counterpartName}
            </span>
          )}
        </div>
      </div>

      {/* Control bar */}
      <div className="p-4 bg-slate-950 flex items-center justify-center gap-4 border-t border-slate-800">
        <button
          onClick={toggleMute}
          className={`p-3 rounded-full border transition-all ${
            isMuted ? 'bg-rose-600 border-rose-600 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
          }`}
          title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          onClick={toggleVideo}
          className={`p-3 rounded-full border transition-all ${
            isVideoOff ? 'bg-rose-600 border-rose-600 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
          }`}
          title={isVideoOff ? 'Turn Video On' : 'Turn Video Off'}
        >
          {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </button>

        <button
          onClick={toggleScreenShare}
          className={`p-3 rounded-full border transition-all ${
            isScreenSharing ? 'bg-accent-600 border-accent-600 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
          }`}
          title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
        >
          <Monitor className="w-5 h-5" />
        </button>

        <button
          onClick={handleEndCall}
          className="p-3 rounded-full bg-rose-600 hover:bg-rose-700 border border-rose-600 text-white transition-all ml-4"
          title="End Consultation Session"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default VideoSession;
