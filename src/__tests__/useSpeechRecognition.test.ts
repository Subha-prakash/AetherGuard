import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

describe('useSpeechRecognition', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });

  it('reports unsupported gracefully when Web Speech API is absent', () => {
    const { result } = renderHook(() => useSpeechRecognition());
    expect(result.current.isSupported).toBe(false);

    act(() => {
      result.current.startListening();
    });
    expect(result.current.speechError).toContain('not supported');
  });

  it('handles dictation, sanitizes to 300 chars, recovers from errors, and aborts on unmount', () => {
    const instances: SpeechRecognition[] = [];

    class MockSpeechRecognition extends EventTarget implements SpeechRecognition {
      continuous = true;
      interimResults = false;
      lang = '';
      onresult: ((event: SpeechRecognitionEvent) => void) | null = null;
      onerror: ((event: SpeechRecognitionErrorEvent) => void) | null = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn(() => this.onend?.());
      abort = vi.fn();
      constructor() {
        super();
        instances.push(this);
      }
    }

    window.SpeechRecognition = MockSpeechRecognition;
    const onTranscript = vi.fn();
    const { result, unmount } = renderHook(() => useSpeechRecognition(onTranscript));

    expect(result.current.isSupported).toBe(true);
    act(() => result.current.startListening());

    const instance = instances[0];
    expect(result.current.isListening).toBe(true);
    expect(instance.continuous).toBe(false);

    act(() => {
      const longText = `${'a'.repeat(320)}<b>tag</b>`;
      const event = {
        results: {
          length: 1,
          0: { length: 1, isFinal: true, 0: { transcript: longText, confidence: 0.9 } },
        },
      } as unknown as SpeechRecognitionEvent;
      instance.onresult?.(event);
    });

    expect(result.current.transcript).toHaveLength(300);
    expect(onTranscript).toHaveBeenCalled();

    act(() => {
      instance.onerror?.({ error: 'not-allowed', message: '' } as SpeechRecognitionErrorEvent);
    });
    expect(result.current.isListening).toBe(false);
    expect(result.current.speechError).toContain('Microphone permission denied');

    unmount();
    expect(instance.abort).toHaveBeenCalled();
  });
});
