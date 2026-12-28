import { Send, X } from 'lucide-react';
import { type FormEvent } from 'react';
import { ACCENT_MAP, type AccentConfig, type AccentTheme, type ChatMessage, type SkyMode } from './types';

interface ControlColourSkyModalProps {
  open: boolean;
  onClose: () => void;
  accentTheme: AccentTheme;
  onSelectAccent: (a: AccentTheme) => void;
  skyMode: SkyMode;
  onSelectSky: (s: SkyMode) => void;
}

export function ControlColourSkyModal({
  open,
  onClose,
  accentTheme,
  onSelectAccent,
  skyMode,
  onSelectSky,
}: ControlColourSkyModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Colour and sky settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="admin-v40-card w-full max-w-md rounded-[26px] p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">Colour &amp; sky</h2>
            <p className="text-xs text-[#F4EFF4]/60">
              Background and accent are chosen separately.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close colour and sky modal"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#F4EFF4]/70 hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#F4EFF4]/60">
              Colour preset
            </p>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {(Object.keys(ACCENT_MAP) as AccentTheme[]).map((key) => {
                const item = ACCENT_MAP[key];
                const selected = accentTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectAccent(key)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-[11px] transition-all ${
                      selected
                        ? 'border-white bg-white/12 text-[#F4EFF4]'
                        : 'border-white/10 bg-white/4 text-[#F4EFF4]/70 hover:bg-white/8'
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full border border-white/30"
                      style={{ backgroundColor: item.swatch }}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#F4EFF4]/60">
              Sky animation
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { id: 'stars' as const, label: 'Stars' },
                { id: 'aurora' as const, label: 'Aurora' },
                { id: 'still' as const, label: 'Still' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSky(s.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                    skyMode === s.id
                      ? 'border-white bg-white text-[#141414]'
                      : 'border-white/10 bg-white/5 text-[#F4EFF4]/75 hover:bg-white/10'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ControlAiDrawerProps {
  open: boolean;
  onClose: () => void;
  movieTitle?: string;
  accentStyle: AccentConfig;
  messages: ChatMessage[];
  onClearMessages: () => void;
  chatInput: string;
  setChatInput: (v: string) => void;
  sending: boolean;
  onSend: (e?: FormEvent, presetPrompt?: string) => void;
}

export function ControlAiDrawer({
  open,
  onClose,
  movieTitle,
  accentStyle,
  messages,
  onClearMessages,
  chatInput,
  setChatInput,
  sending,
  onSend,
}: ControlAiDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Nollywood AI Advisor drawer"
      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/12 bg-[#140D13]/95 p-5 shadow-2xl backdrop-blur-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">Nollywood AI Advisor</h2>
          <p className="text-[11px] text-[#F4EFF4]/60">
            {movieTitle ? `Auditing: ${movieTitle}` : 'Select a movie to audit & write'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearMessages}
            className="rounded-full border border-white/12 px-2.5 py-1 text-[11px] text-[#F4EFF4]/75 hover:bg-white/10"
          >
            New chat
          </button>
          <button
            type="button"
            aria-label="Close AI Advisor"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#F4EFF4]/70 hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          'Audit this movie for 1,000+ words',
          'Which sections are still missing?',
          'Suggest 4 Nigerian word/name meanings',
          'Review cast portrayal coverage',
        ].map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSend(undefined, prompt)}
            className="rounded-full border border-white/12 bg-white/6 px-2.5 py-1 text-[11px] text-[#F4EFF4]/85 hover:bg-white/14"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="admin-v40-subcard rounded-2xl p-4 text-xs leading-relaxed text-[#F4EFF4]/65">
            Ask me to audit the active movie&apos;s SEO readiness, check which sections need depth, or draft
            cultural word meanings grounded in your movie data.
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-8 bg-white/12 text-[#F4EFF4]'
                  : 'mr-4 border border-white/10 bg-white/5 text-[#F4EFF4]/90 whitespace-pre-wrap'
              }`}
            >
              {msg.text}
            </div>
          ))
        )}
      </div>

      <form onSubmit={(e) => onSend(e)} className="mt-4 flex gap-2 border-t border-white/10 pt-3">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Ask AI about this movie..."
          className="admin-v40-input flex-1 rounded-full px-4 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={sending || !chatInput.trim()}
          className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 ${accentStyle.bg}`}
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          Send
        </button>
      </form>
    </aside>
  );
}

