import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as SpeechWindow;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function checkTtsSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function extractTranscript(event: SpeechRecognitionEventLike): string {
  const parts: string[] = [];
  for (let i = 0; i < event.results.length; i += 1) {
    const firstAlt = event.results[i]?.[0];
    if (firstAlt?.transcript) parts.push(firstAlt.transcript);
  }
  return parts.join(' ').trim();
}

function mapSpeechError(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return 'Microphone permission denied. Please allow mic access in your browser.';
  }
  if (code === 'no-speech') return 'No speech detected. Please try dictating again.';
  return `Voice input error: ${code}`;
}

/**
 * Encapsulates browser-native Web Speech API Speech-to-Text and Text-to-Speech
 * with strict TypeScript types, reduced-noise cleanup, and progressive enhancement.
 */
export function useSpeechAssistant(onTranscriptChange?: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscriptChange);
  useEffect(() => {
    onTranscriptRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  const isSttSupported = Boolean(getSpeechRecognitionCtor());
  const isTtsSupported = checkTtsSupport();

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError('Voice dictation is not supported in this browser.');
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new Ctor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const nextText = extractTranscript(event);
      setTranscript(nextText);
      onTranscriptRef.current?.(nextText);
    };
    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      setSpeechError(mapSpeechError(event.error));
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setSpeechError(null);
    setIsListening(true);
    recognition.start();
  }, []);

  const cancelSpeech = useCallback(() => {
    if (!checkTtsSupport()) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setSpeakingId(null);
  }, []);

  const speak = useCallback((text: string, id = 'default') => {
    if (!checkTtsSupport() || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingId(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeakingId(null);
    };
    setIsSpeaking(true);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      }
      if (checkTtsSupport()) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    isListening,
    transcript,
    speechError,
    isSttSupported,
    startListening,
    stopListening,
    isSpeaking,
    speakingId,
    isTtsSupported,
    speak,
    cancelSpeech,
  };
}
