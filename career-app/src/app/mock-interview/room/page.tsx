'use client';

import { useEffect, useRef, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRealtimeInterview } from '@/hooks/useRealtimeInterview';
import styles from './room.module.css';

function InterviewRoom() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const interviewId = searchParams.get('interviewId') || '';
  const provider = (searchParams.get('provider') || 'gemini') as 'gemini' | 'openai';
  const greeting = searchParams.get('greeting') || '';
  const ephemeralKey = searchParams.get('ephemeralKey') || '';
  const sessionId = searchParams.get('sessionId') || '';
  const role = searchParams.get('role') || 'Software Engineer';
  const interviewType = searchParams.get('interviewType') || 'MIXED';
  const experienceLevel = searchParams.get('experienceLevel') || 'MID';
  const durationMinutes = parseInt(searchParams.get('durationMinutes') || '30');

  const {
    status,
    transcript,
    isSpeaking,
    isUserSpeaking,
    isMuted,
    error,
    connect,
    disconnect,
    toggleMute,
    getElapsedSeconds,
    submitUserMessage,
  } = useRealtimeInterview();

  const [elapsed, setElapsed] = useState(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [activeTab, setActiveTab] = useState<'transcript' | 'guide'>('transcript');
  const [typedMessage, setTypedMessage] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Connect on mount
  useEffect(() => {
    if (interviewId) {
      connect({ interviewId, provider, greeting, ephemeralKey, sessionId });
    }
    // Start elapsed timer
    timerRef.current = setInterval(() => {
      setElapsed(getElapsedSeconds());
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [interviewId, provider, greeting, ephemeralKey, sessionId, connect, getElapsedSeconds]);

  // Auto-scroll transcript without layout thrashing
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [transcript]);

  // Auto-end when duration exceeded
  useEffect(() => {
    if (elapsed >= durationMinutes * 60 && status === 'connected') {
      handleEnd();
    }
  }, [elapsed, durationMinutes, status]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const remainingSeconds = Math.max(0, durationMinutes * 60 - elapsed);
  const isNearEnd = remainingSeconds < 120 && remainingSeconds > 0;

  const handleEnd = useCallback(async () => {
    if (isEnding) return;
    setIsEnding(true);
    setShowEndConfirm(false);

    await disconnect();

    const params = new URLSearchParams({
      interviewId,
      role,
      interviewType,
      experienceLevel,
      durationSeconds: String(elapsed),
    });

    sessionStorage.setItem(
      `interview-transcript-${interviewId}`,
      JSON.stringify(transcript)
    );

    router.push(`/mock-interview/report/${interviewId}?${params.toString()}`);
  }, [isEnding, disconnect, transcript, interviewId, role, interviewType, experienceLevel, elapsed, router]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typedMessage.trim() && submitUserMessage) {
      submitUserMessage(typedMessage.trim());
      setTypedMessage('');
    }
  };

  return (
    <div className={styles.roomContainer}>
      {/* Top Header Bar */}
      <header className={styles.roomHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.liveTag}>
            <span className={styles.liveDot} />
            <span>Live Interview</span>
          </div>
          <div className={styles.roleChip}>
            <span>💼</span>
            <span>{role}</span>
          </div>
          <span className={styles.typeBadge}>{interviewType.replace('_', ' ')}</span>
        </div>

        <div className={styles.headerCenter}>
          <div className={styles.timerCard}>
            <span style={{ fontSize: '12px', color: '#9CA3AF' }}>⏱️</span>
            <span className={`${styles.timerDigits} ${isNearEnd ? styles.timerWarning : ''}`}>
              {formatTime(remainingSeconds)}
            </span>
          </div>
        </div>

        <div className={styles.headerRight}>
          <button
            className={styles.endCallBtn}
            onClick={() => setShowEndConfirm(true)}
            disabled={isEnding}
            id="header-end-btn"
          >
            <span>⏹</span>
            <span>End Interview</span>
          </button>
        </div>
      </header>

      {/* Main Stage & Side Panel */}
      <main className={styles.roomMain}>
        {/* Stage Area (Left) */}
        <section className={styles.stageArea}>
          <div className={`${styles.aiVideoTile} ${isSpeaking ? styles.aiTileSpeaking : ''}`}>
            {/* Tile Top Info */}
            <div className={styles.tileHeader}>
              <div className={styles.aiBadge}>
                <span>🤖</span>
                <span>AI Lead Interviewer</span>
              </div>
              <span className={styles.soundQualityBadge}>HD AUDIO</span>
            </div>

            {/* Central Holographic Orb & Soundwave */}
            <div className={styles.orbContainer}>
              <div className={`${styles.ringAura} ${styles.ring1} ${isSpeaking ? styles.ringSpeaking : ''}`} />
              <div className={`${styles.ringAura} ${styles.ring2} ${isSpeaking ? styles.ringSpeaking : ''}`} />

              <div className={`${styles.aiCoreOrb} ${isSpeaking ? styles.orbSpeaking : ''}`}>
                {isSpeaking ? (
                  <div className={styles.soundVisualizer}>
                    {[18, 34, 14, 38, 22, 36, 16].map((h, i) => (
                      <div
                        key={i}
                        className={styles.waveBar}
                        style={{
                          height: `${h}px`,
                          animationDelay: `${i * 0.12}s`,
                          animationDuration: `${0.8 + (i % 3) * 0.2}s`,
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <span className={styles.aiIconResting}>🎙️</span>
                )}
              </div>
            </div>

            {/* Status Caption */}
            <div className={styles.tileFooter}>
              <div className={`${styles.statusCaption} ${isSpeaking ? styles.captionSpeaking : ''}`}>
                <span>{isSpeaking ? '🔊' : isUserSpeaking ? '👂' : '⏳'}</span>
                <span>
                  {isSpeaking
                    ? 'AI is speaking...'
                    : isUserSpeaking
                    ? 'Listening to you...'
                    : status === 'connected'
                    ? 'Your turn to answer...'
                    : 'Connecting...'}
                </span>
              </div>
            </div>

            {/* Inset Candidate Tile (PiP) */}
            <div className={`${styles.userPipTile} ${isUserSpeaking && !isMuted ? styles.userPipActive : ''}`}>
              <div className={styles.userAvatar}>
                {isMuted ? '🔇' : '👤'}
              </div>
              <div className={styles.userLabel}>
                <span>{isMuted ? 'Muted' : 'You'}</span>
                {isUserSpeaking && !isMuted && (
                  <div className={styles.userMicBars}>
                    <div className={styles.userMicBar} style={{ animationDelay: '0.1s' }} />
                    <div className={styles.userMicBar} style={{ animationDelay: '0.2s' }} />
                    <div className={styles.userMicBar} style={{ animationDelay: '0.3s' }} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Live Panel (Right) */}
        <aside className={styles.panelContainer}>
          <div className={styles.panelTabs}>
            <button
              className={`${styles.tabBtn} ${activeTab === 'transcript' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('transcript')}
            >
              <span>💬 Live Transcript</span>
              <span style={{ fontSize: '11px', opacity: 0.7 }}>
                ({transcript.filter((t) => !t.isPartial).length})
              </span>
            </button>
            <button
              className={`${styles.tabBtn} ${activeTab === 'guide' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('guide')}
            >
              <span>💡 STAR Tips</span>
            </button>
          </div>

          {activeTab === 'transcript' ? (
            <>
              <div className={styles.transcriptBody}>
                {transcript.length === 0 ? (
                  <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>💭</span>
                    <p>Interview session starting...</p>
                    <span style={{ fontSize: '12px' }}>Your conversation turns will appear here in real time.</span>
                  </div>
                ) : (
                  transcript.map((turn) => (
                    <div
                      key={turn.id}
                      className={`${styles.turnCard} ${turn.role === 'ai' ? styles.aiTurn : styles.userTurn}`}
                    >
                      <div className={styles.turnSpeaker}>
                        <span className={turn.role === 'ai' ? styles.aiSpeaker : styles.userSpeaker}>
                          {turn.role === 'ai' ? '🤖 Interviewer' : '👤 You'}
                        </span>
                        <span style={{ color: '#6B7280', fontSize: '10px' }}>
                          {new Date(turn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className={styles.turnText}>{turn.content}</p>
                    </div>
                  ))
                )}
                <div ref={transcriptEndRef} />
              </div>

              {/* Text fallback input */}
              <form onSubmit={handleTextSubmit} className={styles.chatInputForm}>
                <input
                  type="text"
                  value={typedMessage}
                  onChange={(e) => setTypedMessage(e.target.value)}
                  placeholder="Speak or type your answer..."
                  className={styles.chatInput}
                />
                <button
                  type="submit"
                  disabled={!typedMessage.trim()}
                  className={styles.sendBtn}
                >
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className={styles.guideBody}>
              <div className={styles.guideCard}>
                <div className={styles.guideTitle}>
                  <span>🎯</span>
                  <span>STAR Method</span>
                </div>
                <p className={styles.guideText}>
                  <strong>S:</strong> Situation — set the context.<br />
                  <strong>T:</strong> Task — what needed to be achieved.<br />
                  <strong>A:</strong> Action — specific steps YOU took.<br />
                  <strong>R:</strong> Result — measurable impact & outcomes.
                </p>
              </div>

              <div className={styles.guideCard}>
                <div className={styles.guideTitle}>
                  <span>⚡</span>
                  <span>Pacing Advice</span>
                </div>
                <p className={styles.guideText}>
                  Aim for 1.5 to 2 minutes per answer. Speak clearly, clarify assumptions on technical questions, and avoid rushing.
                </p>
              </div>

              <div className={styles.guideCard}>
                <div className={styles.guideTitle}>
                  <span>🎙️</span>
                  <span>Audio Tips</span>
                </div>
                <p className={styles.guideText}>
                  When you stop speaking for 1.5 seconds, the AI automatically evaluates and responds. You can also type answers anytime below.
                </p>
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Floating Video-Call Bottom Dock */}
      <footer className={styles.bottomDock}>
        <button
          className={`${styles.dockBtn} ${isMuted ? styles.dockBtnMuted : ''}`}
          onClick={toggleMute}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          id="dock-mute-btn"
        >
          {isMuted ? '🔇' : '🎙️'}
        </button>

        <button
          className={styles.dockBtn}
          onClick={() => setActiveTab(activeTab === 'transcript' ? 'guide' : 'transcript')}
          title="Toggle Notes / STAR Guide"
        >
          {activeTab === 'transcript' ? '💡' : '💬'}
        </button>

        <button
          className={`${styles.dockBtn} ${styles.dockEndBtn}`}
          onClick={() => setShowEndConfirm(true)}
          title="End Interview & View Report"
          id="dock-end-btn"
        >
          📞
        </button>
      </footer>

      {/* End Call Confirmation Modal */}
      {showEndConfirm && (
        <div className={styles.modalOverlay} onClick={() => setShowEndConfirm(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>End this interview?</h3>
            <p className={styles.modalText}>
              You have {formatTime(remainingSeconds)} remaining. Your answers so far will be evaluated and an AI performance score card will be generated.
            </p>
            <div className={styles.modalActions}>
              <button className={styles.cancelBtn} onClick={() => setShowEndConfirm(false)}>
                Resume Call
              </button>
              <button className={styles.confirmEndBtn} onClick={handleEnd} id="modal-confirm-btn">
                Finish & Get Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            background: '#08090C',
            color: '#C4F82A',
            fontFamily: 'sans-serif',
          }}
        >
          Connecting to interview room...
        </div>
      }
    >
      <InterviewRoom />
    </Suspense>
  );
}
