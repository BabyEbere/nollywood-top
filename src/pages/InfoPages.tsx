import { BookOpen, CheckCircle2, Mail, Scale, Send, ShieldCheck } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { HeadMeta } from '../components/HeadMeta';
import { Link } from '../components/RouterContext';

export function AboutPage() {
  return (
    <>
      <HeadMeta
        title="About Nollywood.top — Editorial Movie Guides & Cast Archive"
        description="Learn how Nollywood.top indexes official Nollywood YouTube releases with full cast tables, director and crew credits, and plot guides."
        canonicalPath="/about"
      />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <article className="glass-panel rounded-[28px] p-6 sm:p-10 space-y-6">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#14532D]">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>About Us</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#181615] sm:text-4xl">
            About Nollywood.top
          </h1>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Nollywood.top is an independent editorial movie guide, cast archive, and discovery hub for Nigerian
            cinema published officially on YouTube. Every channel hub on this site is an unofficial fan guide that
            links directly to official creator channels and uses official YouTube embeds without downloading,
            proxying, or re-hosting video files.
          </p>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Our goal is to help viewers find full-length Nollywood releases easily, check who starred in a film,
            read clear plot synopses and ending explanations, explore director and crew credits, and discover
            similar stories across creator channels.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/channels" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#14532D]">
              Browse Channel Hubs
            </Link>
            <Link to="/cast" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#14532D]">
              Explore Cast Index
            </Link>
            <Link to="/contact" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#181615]">
              Contact Editorial Desk
            </Link>
          </div>
        </article>
      </main>
    </>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Cast or Crew Correction');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to send message');
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <HeadMeta
        title="Contact Us — Nollywood.top Editorial & Creator Support"
        description="Contact Nollywood.top for cast or crew corrections, creator channel submissions, copyright inquiries, or editorial feedback."
        canonicalPath="/contact"
      />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <article className="glass-panel rounded-[28px] p-6 sm:p-10 space-y-6">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#14532D]">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contact Us</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#181615] sm:text-4xl">
            Contact Nollywood.top
          </h1>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Send us cast billing or crew corrections, channel suggestions, or creator attribution requests using the
            form below.
          </p>

          {sent ? (
            <div className="glass-card rounded-2xl border border-[#14532D]/30 p-6 text-sm text-[#14532D]">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Message received</span>
              </div>
              <p className="mt-1.5 text-[#3F3A35]">
                Thank you for reaching out. Our editorial desk will review your submission shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="glass-pill mt-4 rounded-full px-4 py-1.5 text-xs font-medium text-[#181615]"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#9A3412]/30 bg-[#9A3412]/10 px-4 py-2.5 text-xs text-[#9A3412]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#181615]">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Amaka Obi"
                    className="mt-1.5 w-full rounded-xl border border-white/80 bg-white/75 px-3.5 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#181615]">
                    Your Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-white/80 bg-white/75 px-3.5 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-medium text-[#181615]">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/80 bg-white/75 px-3.5 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                >
                  <option value="Cast or Crew Correction">Cast or Crew Correction</option>
                  <option value="Submit a YouTube Channel">Submit a YouTube Channel</option>
                  <option value="Creator / Rights Inquiry">Creator / Rights Inquiry</option>
                  <option value="General Feedback">General Feedback</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-medium text-[#181615]">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  minLength={10}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share the movie title, correction, or channel link..."
                  className="mt-1.5 w-full rounded-xl border border-white/80 bg-white/75 px-3.5 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#14532D] px-6 py-2.5 text-sm font-medium text-[#FBF9F5] shadow-[0_10px_24px_-8px_rgba(20,83,45,0.55)] transition-all hover:bg-[#0F3F22] disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/about" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#181615]">
              About Nollywood.top
            </Link>
            <Link to="/privacy" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#181615]">
              Privacy Policy
            </Link>
            <Link to="/terms" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#181615]">
              Terms of Use
            </Link>
          </div>
        </article>
      </main>
    </>
  );
}

export function PrivacyPage() {
  return (
    <>
      <HeadMeta
        title="Privacy Policy — Nollywood.top"
        description="Read the Nollywood.top Privacy Policy covering YouTube privacy-enhanced embeds, analytics, cookies, and third-party ad slots."
        canonicalPath="/privacy"
      />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <article className="glass-panel rounded-[28px] p-6 sm:p-10 space-y-5">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#14532D]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Privacy Policy</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#181615] sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#5C564F]">Last updated: December 28, 2026</p>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Nollywood.top is a public movie guide and discovery index. We do not require visitor accounts or
            collect personal profiles from general readers.
          </p>
          <h2 className="font-serif text-xl font-semibold text-[#181615]">YouTube Embeds</h2>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Movie guides embed official releases using YouTube&apos;s privacy-enhanced mode
            (<code className="font-mono text-sm">youtube-nocookie.com</code>). When you play a video, YouTube
            processes playback requests under Google&apos;s Privacy Policy.
          </p>
          <h2 className="font-serif text-xl font-semibold text-[#181615]">Advertising &amp; Cookies</h2>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Where Monetag ad placements are enabled, third-party ad scripts may use cookies or browser storage to
            deliver non-intrusive ads and measure impressions. You can manage cookies in your browser settings at any
            time.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/terms" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#14532D]">
              Terms of Use
            </Link>
            <Link to="/contact" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#181615]">
              Contact Us
            </Link>
          </div>
        </article>
      </main>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <HeadMeta
        title="Terms of Use — Nollywood.top"
        description="Review the Nollywood.top Terms of Use, unofficial fan guide attribution policy, and YouTube embed compliance."
        canonicalPath="/terms"
      />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <article className="glass-panel rounded-[28px] p-6 sm:p-10 space-y-5">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#14532D]">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Terms of Use</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#181615] sm:text-4xl">
            Terms of Use
          </h1>
          <p className="text-sm text-[#5C564F]">Last updated: December 28, 2026</p>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            Nollywood.top provides independent editorial plot guides, cast indexes, and curated lists for Nollywood
            releases published officially on YouTube. All film titles, channel names, and video rights belong to
            their respective creators and copyright holders.
          </p>
          <p className="text-base leading-relaxed text-[#3F3A35]">
            We do not host, mirror, or redistribute video files. Every video player embeds the official YouTube
            release directly. If you are a rights holder and want a listing updated or removed, please reach out via
            our <Link to="/contact" className="text-[#14532D] underline">Contact page</Link>.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/privacy" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#14532D]">
              Privacy Policy
            </Link>
            <Link to="/about" className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-[#181615]">
              About Us
            </Link>
          </div>
        </article>
      </main>
    </>
  );
}

