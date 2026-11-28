import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sanitizePlainText } from '../utils/sanitize';

const MAX_TRANSCRIPT_LENGTH = 300;

function resolveRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

function extractTranscript(event: SpeechRecognitionEvent): string {
  const parts: string[] = [];
  for (let i = 0; i < event.results.length; i += 1) {
    const firstAlt = event.results[i]?.[0];
    if (firstAlt?.transcript) parts.push(firstAlt.transcript);
  }
  return sanitizePlainText(parts.join(' ')).slice(0, MAX_TRANSCRIPT_LENGTH);
}

function mapRecognitionError(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return 'Microphone permission denied. Please enable mic access in your browser.';
  }
  if (code === 'no-speech') {
    return 'No speech detected. Please try dictating again.';
  }
  return `Voice input error: ${code}`;
}

/**
 * Single-responsibility hook for browser-native Speech-to-Text dictation
 * with 300-character sanitization, error recovery, and unmount abort cleanup.
 */
export function useSpeechRecognition(onTranscriptChange?: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const onTranscriptRef = useRef(onTranscriptChange);
  useEffect(() => {
    onTranscriptRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  const RecognitionCtor = useMemo(() => resolveRecognitionCtor(), []);
  const isSupported = Boolean(RecognitionCtor);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (!RecognitionCtor) {
      setSpeechError('Voice dictation is not supported in this browser.');
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new RecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const cleanText = extractTranscript(event);
      setTranscript(cleanText);
      onTranscriptRef.current?.(cleanText);
    };
    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setSpeechError(mapRecognitionError(event.error));
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setSpeechError(null);
    setIsListening(true);
    recognition.start();
  }, [RecognitionCtor]);

  useEffect(() => {
    return () => {
      const active = recognitionRef.current;
      if (!active) return;
      active.onresult = null;
      active.onerror = null;
      active.onend = null;
      active.abort();
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    speechError,
    startListening,
    stopListening,
  };
}
