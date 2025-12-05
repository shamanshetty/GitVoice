import React, { useEffect, useRef, useState, useCallback } from 'react';

interface AudioPlayerProps {
  audioBuffer: AudioBuffer | null;
  script: string;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBuffer, script }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const isPlayingRef = useRef(false);

  // Initialize AudioContext
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  // Sync ref with state for external changes if any
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const stopAudio = useCallback(() => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (e) {
        // Ignore errors if already stopped
      }
      sourceNodeRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    isPlayingRef.current = false;
    setIsPlaying(false);
  }, []);

  const playAudio = useCallback(() => {
    if (!audioBuffer || !audioContextRef.current) return;

    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);

    // Handle manual seek or pause resume
    let offset = pauseTimeRef.current;
    if (offset >= audioBuffer.duration) offset = 0;

    source.start(0, offset);
    startTimeRef.current = audioContextRef.current.currentTime - offset;
    sourceNodeRef.current = source;

    isPlayingRef.current = true;
    setIsPlaying(true);

    source.onended = () => {
      if (audioContextRef.current) {
        const elapsed = audioContextRef.current.currentTime - startTimeRef.current;
        if (elapsed >= audioBuffer.duration - 0.1) {
          isPlayingRef.current = false;
          setIsPlaying(false);
          pauseTimeRef.current = 0;
          setProgress(0);
        }
      }
    };

    const updateProgress = () => {
      if (audioContextRef.current && isPlayingRef.current) {
        const current = audioContextRef.current.currentTime - startTimeRef.current;
        const percent = (current / audioBuffer.duration) * 100;
        setProgress(Math.min(percent, 100));
        animationFrameRef.current = requestAnimationFrame(updateProgress);
      }
    };
    updateProgress();

  }, [audioBuffer]);

  const togglePlay = () => {
    if (isPlaying) {
      if (audioContextRef.current) {
        pauseTimeRef.current = audioContextRef.current.currentTime - startTimeRef.current;
      }
      stopAudio();
    } else {
      playAudio();
    }
  };

  const restartAudio = () => {
    if (!audioBuffer) return;
    stopAudio();
    pauseTimeRef.current = 0;
    setProgress(0);
    playAudio();
  };

  // Reset when new audio loads
  useEffect(() => {
    stopAudio();
    pauseTimeRef.current = 0;
    setProgress(0);
    if (audioBuffer) {
      playAudio();
    }
  }, [audioBuffer, stopAudio, playAudio]);

  return (
    <div className="bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-700 flex flex-col gap-4">
      {/* Visualizer Placeholder */}
      <div className="h-24 bg-gray-900 rounded-lg flex items-center justify-center relative overflow-hidden border border-gray-700/50">
        {isPlaying ? (
          <div className="flex items-center gap-1 h-full px-4 w-full justify-center">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="w-2 rounded-full animate-pulse opacity-80"
                style={{
                  height: `${Math.random() * 60 + 30}%`,
                  animationDuration: `${Math.random() * 0.5 + 0.3}s`,
                  backgroundColor: i < 6 ? '#3b82f6' : '#f97316'
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-gray-500 text-sm font-mono flex flex-col items-center">
            <div className="w-8 h-0.5 bg-gray-700 mb-1"></div>
            <span>Audio Paused</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        {/* Restart Button */}
        <button
          onClick={restartAudio}
          disabled={!audioBuffer}
          className={`h-10 w-10 rounded-full flex items-center justify-center transition-all ${!audioBuffer
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-gray-700 text-white hover:bg-gray-600 hover:text-brand-blue'
            }`}
          title="Restart"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
          </svg>
        </button>

        {/* Play/Pause Button */}
        <button
          onClick={togglePlay}
          disabled={!audioBuffer}
          className={`h-12 w-12 rounded-full flex items-center justify-center transition-all ${!audioBuffer
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-brand-gradient text-white shadow-lg shadow-brand-blue/30 hover:shadow-brand-orange/30'
            }`}
        >
          {isPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 ml-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        <div className="flex-1">
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-gradient transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Script Teaser */}
      <div className="mt-2">
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Narrator Script</h4>
        <div className="bg-gray-900/50 p-3 rounded text-gray-300 text-sm h-32 overflow-y-auto leading-relaxed border border-gray-700/50 font-mono text-xs">
          {script || "Waiting for analysis..."}
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;