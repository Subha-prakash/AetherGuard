import { useCallback, useEffect, useMemo, useState } from 'react';

function detectTtsSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Single-responsibility hook for user-initiated Text-to-Speech playback (WCAG 1.4.2 compliant),
 * canceling any active utterance on re-trigger or unmount.
 */
export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const isSupported = useMemo(() => detectTtsSupport(), []);

  const cancel = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setSpeakingId(null);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, id = 'default') => {
      if (!isSupported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      const resetState = () => {
        setIsSpeaking(false);
        setSpeakingId(null);
      };
      utterance.onend = resetState;
      utterance.onerror = resetState;
      setIsSpeaking(true);
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported]
  );

  useEffect(() => {
    return () => {
      if (isSupported) window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  return {
    isSupported,
    isSpeaking,
    speakingId,
    speak,
    cancel,
  };
}
