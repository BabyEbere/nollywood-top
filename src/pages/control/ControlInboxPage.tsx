import { Mail } from 'lucide-react';
import type { AccentConfig, ContactSubmission } from './types';

interface ControlInboxPageProps {
  accentStyle: AccentConfig;
  messages: ContactSubmission[];
}

export function ControlInboxPage({ accentStyle, messages }: ControlInboxPageProps) {
  return (
    <div className="space-y-5">
      <section className="admin-v40-card rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">
              Contact Form Submissions
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#F4EFF4]">
              Inbox ({messages.length})
            </h2>
          </div>
          <span className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${accentStyle.bg}`}>
            {messages.length} {messages.length === 1 ? 'message' : 'messages'}
          </span>
        </div>

        {messages.length === 0 ? (
          <div className="py-12 text-center">
            <Mail className="mx-auto h-8 w-8 text-[#F4EFF4]/30" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#F4EFF4]/65">
              No contact messages yet. Submissions from /contact will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {messages.map((item) => (
              <article key={item.id} className="admin-v40-subcard rounded-2xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#F4EFF4]">{item.name}</span>
                    <span className="font-mono text-xs text-[#F4EFF4]/60">{item.email}</span>
                    <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[11px] text-[#F0B400]">
                      {item.topic}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#F4EFF4]/50">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#F4EFF4]/85 whitespace-pre-wrap">
                  {item.message}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

