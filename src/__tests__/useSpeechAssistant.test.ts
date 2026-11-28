import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSpeechAssistant, type SpeechRecognitionLike } from '../hooks/useSpeechAssistant';

describe('useSpeechAssistant', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
  });

  it('handles start/stop dictation, streams transcript, and cleans up on unmount', () => {
    const instances: SpeechRecognitionLike[] = [];

    class MockSpeechRecognition implements SpeechRecognitionLike {
      continuous = true;
      interimResults = false;
      lang = '';
      onresult: SpeechRecognitionLike['onresult'] = null;
      onerror: SpeechRecognitionLike['onerror'] = null;
      onend: SpeechRecognitionLike['onend'] = null;
      start = vi.fn();
      stop = vi.fn(() => this.onend?.());
      abort = vi.fn();
      constructor() {
        instances.push(this);
      }
    }

    Object.defineProperty(window, 'SpeechRecognition', {
      value: MockSpeechRecognition,
      configurable: true,
    });

    const onTranscript = vi.fn();
    const { result, unmount } = renderHook(() => useSpeechAssistant(onTranscript));

    expect(result.current.isSttSupported).toBe(true);
    expect(result.current.isListening).toBe(false);

    act(() => {
      result.current.startListening();
    });

    const instance = instances[0];
    expect(result.current.isListening).toBe(true);
    expect(instance.continuous).toBe(false);
    expect(instance.interimResults).toBe(true);
    expect(instance.lang).toBe('en-US');

    act(() => {
      instance.onresult?.({
        results: {
          length: 1,
          0: { length: 1, 0: { transcript: 'Should I open windows?' } },
        },
      });
    });

    expect(result.current.transcript).toBe('Should I open windows?');
    expect(onTranscript).toHaveBeenCalledWith('Should I open windows?');

    act(() => {
      result.current.stopListening();
    });
    expect(result.current.isListening).toBe(false);

    unmount();
    expect(instance.abort).toHaveBeenCalled();
  });

  it('speaks recommendation text via speechSynthesis and cancels on unmount', () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();

    Object.defineProperty(window, 'speechSynthesis', {
      value: { speak: speakMock, cancel: cancelMock },
      configurable: true,
    });

    class MockUtterance {
      text: string;
      lang = '';
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      configurable: true,
    });

    const { result, unmount } = renderHook(() => useSpeechAssistant());
    expect(result.current.isTtsSupported).toBe(true);

    act(() => {
      result.current.speak('Switch to induction cooking.', 'card-1');
    });

    expect(result.current.isSpeaking).toBe(true);
    expect(result.current.speakingId).toBe('card-1');
    expect(speakMock).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.cancelSpeech();
    });
    expect(result.current.isSpeaking).toBe(false);
    expect(cancelMock).toHaveBeenCalled();

    unmount();
    expect(cancelMock).toHaveBeenCalledTimes(3);
  });
});
