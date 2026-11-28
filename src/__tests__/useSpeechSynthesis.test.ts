import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';

describe('useSpeechSynthesis', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
  });

  it('reports unsupported when speechSynthesis is unavailable', () => {
    const { result } = renderHook(() => useSpeechSynthesis());
    expect(result.current.isSupported).toBe(false);

    act(() => result.current.speak('Hello'));
    expect(result.current.isSpeaking).toBe(false);
  });

  it('speaks user-initiated text and cancels on re-trigger or unmount', () => {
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

    const { result, unmount } = renderHook(() => useSpeechSynthesis());
    expect(result.current.isSupported).toBe(true);

    act(() => result.current.speak('Switch to induction cooking.', 'card-1'));
    expect(result.current.isSpeaking).toBe(true);
    expect(result.current.speakingId).toBe('card-1');
    expect(speakMock).toHaveBeenCalledTimes(1);

    act(() => result.current.cancel());
    expect(result.current.isSpeaking).toBe(false);

    unmount();
    expect(cancelMock).toHaveBeenCalledTimes(3);
  });
});
