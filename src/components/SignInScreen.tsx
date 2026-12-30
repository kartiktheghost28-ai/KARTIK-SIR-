import { ArrowRight, BookOpen, FileText, Radio } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SignInScreenProps {
  onSignIn: () => void;
  signingIn: boolean;
  error: string | null;
}

const HIGHLIGHTS = [
  {
    title: 'Live & Video Classes',
    description: 'Join scheduled Meet, Zoom, or YouTube Live classes and catch up with embedded recorded lectures anytime.',
    image: '/src/assets/images/course_live_class_1798626932849.jpg',
    alt: 'Educator conducting an online live class in a bright studio',
    icon: Radio,
    meta: 'Live · Video',
  },
  {
    title: 'PDF Notes & Articles',
    description: 'Read formatted study guides, formula sheets, and shared PDF handouts cleanly inside the app.',
    image: '/src/assets/images/course_science_notes_1798626931055.jpg',
    alt: 'Open science notebook with geometric sketches and optical prism',
    icon: FileText,
    meta: 'PDF · Article · Image',
  },
  {
    title: 'Audio & Practice Quizzes',
    description: 'Listen to revision audio lessons on the go and test your understanding with instant quiz scoring.',
    image: '/src/assets/images/course_coding_studio_1798626931693.jpg',
    alt: 'Laptop study workspace with headphones on a minimalist desk',
    icon: BookOpen,
    meta: 'Audio · Quiz',
  },
];

export function SignInScreen({ onSignIn, signingIn, error }: SignInScreenProps) {
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: Brand wordmark — Nav links — 1 primary action */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            KARTIK SIR
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <a href="#formats" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Content Formats
            </a>
            <a href="#access" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              How Access Works
            </a>
          </nav>

          <div className="shrink-0">
            <PWAInstallButton variant="subtle" label="Install App" />
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Balanced 2-Column Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#1D4ED8]">
                Online Classes &amp; Learning Hub
              </p>
              <h1
                className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.02em] text-[#0F172A] leading-[1.13]"
                style={{ textWrap: 'balance' }}
              >
                All your classes, notes, and quizzes in one mobile-ready app.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                Sign in with your Google account to attend live sessions, watch recorded lectures, read study PDFs, and track your completed lessons.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2.5 h-12 px-6 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-4 py-3 max-w-md"
                >
                  {error}
                </p>
              )}

              <p className="mt-5 text-xs leading-relaxed text-[#64748B]">
                Private student access · Only the admin can publish or edit content · Installable on Android &amp; iOS
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[240px] sm:min-h-[340px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#E2E8F0]">
                <img
                  src="/src/assets/images/hero_learning_hub_1798626931691.jpg"
                  alt="Student studying online classes on a tablet beside open notebooks"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Content Formats Preview */}
        <section id="formats" className="border-t border-[#E5E7EB] bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                One hub for every study format
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#475569]">
                Your admin organizes batches and uploads lessons across live sessions, recorded media, reading notes, and practice checks.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="bg-[#F7F8FA] border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#E2E8F0] overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-[#64748B]">
                        <Icon className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        <span>{item.meta}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How Access Works */}
        <section id="access" className="border-t border-[#E5E7EB] bg-[#F7F8FA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8]">01</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                  Sign in securely
                </h3>
                <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                  Students log in with Google in one tap. Progress, bookmarks, and quiz scores stay private to each account.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8]">02</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                  Admin-only publishing
                </h3>
                <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                  Only the designated admin account can create courses, post notices, upload classes, or view the student list.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8]">03</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                  Install like a phone app
                </h3>
                <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                  Tap Install App on Android Chrome or Add to Home Screen on iPhone for fullscreen app access with no app store wait.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <span>KARTIK SIR Learning Hub</span>
          <span>Installable Web App for Android, iOS &amp; Desktop</span>
        </div>
      </footer>
    </div>
  );
}
