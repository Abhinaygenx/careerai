'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export interface TranscriptTurn {
  id: string;
  role: 'ai' | 'user';
  content: string;
  timestamp: number;
  isPartial?: boolean;
}

export interface InterviewSession {
  interviewId: string;
  provider?: 'gemini' | 'openai';
  greeting?: string;
  systemPrompt?: string;
  ephemeralKey?: string;
  sessionId: string;
}

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

export function useRealtimeInterview() {
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false); // AI speaking
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const interviewIdRef = useRef<string | null>(null);
  const sessionStartRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);
  const isMutedRef = useRef(false);
  const currentProviderRef = useRef<'gemini' | 'openai'>('gemini');
  const systemPromptRef = useRef<string>('');
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);
  const accumulatedSpeechRef = useRef<string>('');
  const isProcessingTurnRef = useRef<boolean>(false);

  // Auto-save transcript
  const autoSaveTranscript = useCallback(async (turns: TranscriptTurn[]) => {
    if (!interviewIdRef.current || interviewIdRef.current.startsWith('local-')) return;
    try {
      await fetch('/api/mock-interview/history', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interviewId: interviewIdRef.current,
          transcript: turns,
        }),
      });
    } catch (e) {
      // silent fail — don't block interview
    }
  }, []);

  const addTranscriptTurn = useCallback((turn: Omit<TranscriptTurn, 'id'>) => {
    const newTurn: TranscriptTurn = { ...turn, id: `${turn.role}-${Date.now()}-${Math.random()}` };
    setTranscript((prev) => {
      const updated = [...prev, newTurn];
      if (updated.filter((t) => !t.isPartial).length % 5 === 0) {
        autoSaveTranscript(updated);
      }
      return updated;
    });
    return newTurn;
  }, [autoSaveTranscript]);

  // Text to speech helper for Gemini
  const speakText = useCallback((text: string, onEnd?: () => void) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      if (onEnd) onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find((v) => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha'))) ||
        voices.find((v) => v.lang.startsWith('en'));

      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        isSpeakingRef.current = true;
        if (recognitionRef.current) {
          try {
            recognitionRef.current.abort();
          } catch (e) {}
        }
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        if (onEnd) onEnd();
        startSpeechRecognition();
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        if (onEnd) onEnd();
        startSpeechRecognition();
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      if (onEnd) onEnd();
      startSpeechRecognition();
    }
  }, []);

  // Send turn to Gemini chat API
  const handleUserTurnCompleted = useCallback(async (userText: string) => {
    if (!userText.trim() || isProcessingTurnRef.current) return;
    isProcessingTurnRef.current = true;
    setIsUserSpeaking(false);

    // Add user turn to transcript
    addTranscriptTurn({
      role: 'user',
      content: userText.trim(),
      timestamp: Date.now(),
    });

    try {
      // Call Gemini chat turn endpoint
      const res = await fetch('/api/mock-interview/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt: systemPromptRef.current,
          history: transcript,
          userMessage: userText.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate interview response');

      const aiReply = data.message || "Thank you. Let's move on to the next question.";
      addTranscriptTurn({
        role: 'ai',
        content: aiReply,
        timestamp: Date.now(),
      });

      speakText(aiReply);
    } catch (err: any) {
      console.error('Gemini turn error:', err);
      const fallbackMsg = "Could you elaborate a bit more on that or share a specific example?";
      addTranscriptTurn({
        role: 'ai',
        content: fallbackMsg,
        timestamp: Date.now(),
      });
      speakText(fallbackMsg);
    } finally {
      isProcessingTurnRef.current = false;
    }
  }, [transcript, addTranscriptTurn, speakText]);

  // Start browser speech recognition
  const startSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined' || isSpeakingRef.current || isMutedRef.current) return;

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      console.warn('SpeechRecognition API not available in this browser.');
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }

      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        accumulatedSpeechRef.current = '';
      };

      rec.onresult = (event: any) => {
        if (isSpeakingRef.current || isMutedRef.current) return;

        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            final += item[0].transcript + ' ';
          } else {
            interim += item[0].transcript;
          }
        }

        if (interim || final) {
          setIsUserSpeaking(true);
        }

        if (final) {
          accumulatedSpeechRef.current += final;
        }

        // Debounce silence to complete turn
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const fullText = (accumulatedSpeechRef.current + ' ' + interim).trim();
          if (fullText.length > 2 && !isSpeakingRef.current && !isProcessingTurnRef.current) {
            accumulatedSpeechRef.current = '';
            handleUserTurnCompleted(fullText);
          }
        }, 1600); // 1.6s pause indicates completion of thought
      };

      rec.onerror = (e: any) => {
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          console.warn('Speech recognition error:', e.error);
        }
      };

      rec.onend = () => {
        setIsUserSpeaking(false);
        // Restart listening if session is active and AI is not speaking
        if (!isSpeakingRef.current && status === 'connected' && !isMutedRef.current) {
          setTimeout(() => {
            if (!isSpeakingRef.current && !isMutedRef.current) {
              try {
                rec.start();
              } catch (e) {}
            }
          }, 300);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err) {
      console.warn('Could not start speech recognition:', err);
    }
  }, [status, handleUserTurnCompleted]);

  // Connect handler
  const connect = useCallback(async (session: InterviewSession) => {
    setStatus('connecting');
    setError(null);
    interviewIdRef.current = session.interviewId;
    sessionStartRef.current = Date.now();
    currentProviderRef.current = session.provider || (session.ephemeralKey ? 'openai' : 'gemini');
    systemPromptRef.current = session.systemPrompt || '';

    try {
      // 1. Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;

      // 2. Branch: Gemini Session (100% Free with Multi-Key Failover)
      if (currentProviderRef.current === 'gemini' || !session.ephemeralKey) {
        setStatus('connected');

        // Add greeting if present
        const initialGreeting =
          session.greeting ||
          "Hello! Welcome to your mock interview. I'm excited to speak with you today. Could you start by introducing yourself?";

        addTranscriptTurn({
          role: 'ai',
          content: initialGreeting,
          timestamp: Date.now(),
        });

        // Speak the initial greeting
        speakText(initialGreeting);
        return;
      }

      // 3. Branch: OpenAI WebRTC Session
      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      pc.ontrack = (e) => {
        if (!audioElRef.current) {
          audioElRef.current = new Audio();
          audioElRef.current.autoplay = true;
        }
        audioElRef.current.srcObject = e.streams[0];
      };

      stream.getAudioTracks().forEach((track) => pc.addTrack(track, stream));

      const dc = pc.createDataChannel('oai-events');
      dcRef.current = dc;

      dc.onopen = () => {
        setStatus('connected');
        dc.send(
          JSON.stringify({
            type: 'session.update',
            session: { instructions: 'Please begin the interview now.' },
          })
        );
      };

      dc.onclose = () => setStatus('disconnected');

      dc.onmessage = (e) => {
        try {
          const event = JSON.parse(e.data);
          handleDataChannelEvent(event);
        } catch (err) {}
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpResponse = await fetch(
        `https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.ephemeralKey}`,
            'Content-Type': 'application/sdp',
          },
          body: offer.sdp,
        }
      );

      if (!sdpResponse.ok) {
        throw new Error(`WebRTC setup failed: ${await sdpResponse.text()}`);
      }

      const answerSdp = await sdpResponse.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
    } catch (err: any) {
      setError(err.message || 'Failed to connect');
      setStatus('error');
      cleanup();
    }
  }, [addTranscriptTurn, speakText]);

  const handleDataChannelEvent = useCallback((event: any) => {
    switch (event.type) {
      case 'conversation.item.created':
        if (event.item?.role === 'assistant' && event.item?.content) {
          const text = event.item.content
            .filter((c: any) => c.type === 'text')
            .map((c: any) => c.text)
            .join('');
          if (text) {
            addTranscriptTurn({ role: 'ai', content: text, timestamp: Date.now() });
          }
        }
        break;

      case 'input_audio_buffer.speech_started':
        setIsUserSpeaking(true);
        break;

      case 'input_audio_buffer.speech_stopped':
        setIsUserSpeaking(false);
        break;

      case 'response.audio_transcript.delta':
        setTranscript((prev) => {
          const lastTurn = prev[prev.length - 1];
          if (lastTurn?.role === 'ai' && lastTurn.isPartial) {
            return [
              ...prev.slice(0, -1),
              { ...lastTurn, content: lastTurn.content + event.delta },
            ];
          }
          return [
            ...prev,
            {
              id: `ai-partial-${Date.now()}`,
              role: 'ai',
              content: event.delta,
              timestamp: Date.now(),
              isPartial: true,
            },
          ];
        });
        break;

      case 'response.audio_transcript.done':
        setTranscript((prev) => {
          const lastTurn = prev[prev.length - 1];
          if (lastTurn?.role === 'ai' && lastTurn.isPartial) {
            return [...prev.slice(0, -1), { ...lastTurn, isPartial: false }];
          }
          return prev;
        });
        break;

      case 'conversation.item.input_audio_transcription.completed':
        if (event.transcript?.trim()) {
          addTranscriptTurn({
            role: 'user',
            content: event.transcript,
            timestamp: Date.now(),
          });
        }
        break;

      case 'response.audio.playing':
        setIsSpeaking(true);
        break;

      case 'response.audio.done':
      case 'response.done':
      case 'response.cancelled':
        setIsSpeaking(false);
        break;

      default:
        break;
    }
  }, [addTranscriptTurn]);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;

    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !nextMuted;
      }
    }

    if (nextMuted && recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
    } else if (!nextMuted) {
      startSpeechRecognition();
    }
  }, [isMuted, startSpeechRecognition]);

  const cleanup = useCallback(() => {
    if (autoSaveRef.current) clearInterval(autoSaveRef.current);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
    }

    if (dcRef.current) {
      dcRef.current.close();
      dcRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.srcObject = null;
      audioElRef.current = null;
    }
  }, []);

  const disconnect = useCallback(async () => {
    const finalTranscript = transcript;
    if (finalTranscript.length > 0 && interviewIdRef.current) {
      await autoSaveTranscript(finalTranscript);
    }
    cleanup();
    setStatus('disconnected');
  }, [transcript, autoSaveTranscript, cleanup]);

  const getElapsedSeconds = useCallback(() => {
    if (!sessionStartRef.current) return 0;
    return Math.floor((Date.now() - sessionStartRef.current) / 1000);
  }, []);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  return {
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
    interviewId: interviewIdRef.current,
    submitUserMessage: handleUserTurnCompleted,
  };
}
