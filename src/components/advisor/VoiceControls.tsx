import { memo } from 'react';

interface VoiceInputButtonProps {
  isSupported: boolean;
  isListening: boolean;
  onStart: () => void;
  onStop: () => void;
}

/**
 * Accessible 44x44px microphone dictation toggle with motion-safe status indicator
 * and fixed-height disabled fallback when Web Speech Recognition is unsupported.
 */
export const VoiceInputButton = memo(function VoiceInputButton({
  isSupported,
  isListening,
  onStart,
  onStop,
}: VoiceInputButtonProps) {
  const titleText = !isSupported
    ? 'Voice dictation is not supported in this browser'
    : isListening
      ? 'Stop voice dictation'
      : 'Dictate air quality question';
  const tone = isListening
    ? 'bg-error text-on-error'
    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-high';

  return (
    <button
      type="button"
      data-testid="voice-input-btn"
      disabled={!isSupported}
      aria-label={isListening ? 'Stop voice dictation' : 'Dictate air quality question'}
      aria-pressed={isListening}
      title={titleText}
      onClick={isListening ? onStop : onStart}
      className={`min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center transition-colors disabled:opacity-40 ${tone}`}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {isListening ? 'mic_off' : 'mic'}
      </span>
    </button>
  );
});

/**
 * Non-color-dependent recording indicator paired with explicit "Listening..." text.
 */
export const VoiceListeningBadge = memo(function VoiceListeningBadge({
  isListening,
}: {
  isListening: boolean;
}) {
  if (!isListening) return null;
  return (
    <span
      role="status"
      data-testid="voice-listening-badge"
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-bold"
    >
      <span
        className="material-symbols-outlined text-[14px] motion-safe:animate-pulse"
        aria-hidden="true"
      >
        mic
      </span>
      <span>Listening...</span>
    </span>
  );
});

interface VoiceOutputButtonProps {
  isSupported: boolean;
  isSpeakingThis: boolean;
  onClick: () => void;
}

/**
 * Accessible 44x44px read-aloud toggle for AI recommendations (user-initiated per WCAG 1.4.2).
 */
export const VoiceOutputButton = memo(function VoiceOutputButton({
  isSupported,
  isSpeakingThis,
  onClick,
}: VoiceOutputButtonProps) {
  const tone = isSpeakingThis
    ? 'bg-secondary text-on-secondary'
    : 'bg-surface-container text-on-surface hover:bg-surface-container-high';

  return (
    <button
      type="button"
      data-testid="voice-output-btn"
      disabled={!isSupported}
      aria-label={isSpeakingThis ? 'Stop reading recommendation' : 'Read recommendation aloud'}
      aria-pressed={isSpeakingThis}
      title={
        isSupported
          ? 'Read recommendation aloud'
          : 'Text-to-Speech is not supported in this browser'
      }
      onClick={onClick}
      className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors disabled:opacity-50 ${tone}`}
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        {isSpeakingThis ? 'stop_circle' : 'volume_up'}
      </span>
      <span>{isSpeakingThis ? 'Stop Reading' : 'Read Advice Aloud'}</span>
    </button>
  );
});
