'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AuthLink from '@/components/auth/AuthLink';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
    BarChart3, FileText, Mail, Mic2, Zap,
    LayoutDashboard, User, LogOut,
    Moon, Sun, X, ArrowLeft,
    CalendarDays, Sparkles, GraduationCap, BookOpen
} from 'lucide-react';
import styles from './Header.module.css';

export default function Header() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { user, logout } = useAuth();
    const { isDark, toggleTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [mobileMenuOpen]);

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error('Failed to logout', error);
        }
    };

    const closeMobileMenu = () => setMobileMenuOpen(false);

    // Prevent hydration mismatch
    const showAuth = mounted && user;

    return (
        <>
            <header className={styles.header}>
                <div className={styles.container}>
                    <Link href="/" className={styles.logo}>
                        <span className={styles.logoText}>careerstart<span className={styles.logoAi}>.in</span></span>
                    </Link>

                    <nav className={styles.nav}>
                        <div className={styles.navLinks}>
                            <div className={styles.dropdown}>
                                <button className={styles.navLink}>
                                    Products
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                        <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </button>
                                <div className={styles.dropdownMenu}>
                                    <Link href="/ats-checker" className={styles.dropdownItem}>
                                        <span className={styles.dropdownIcon}><BarChart3 size={18} strokeWidth={1.75} /></span>
                                        <div>
                                            <span className={styles.dropdownTitle}>ATS Score Checker</span>
                                            <span className={styles.dropdownDesc}>Get your resume score in 60 seconds</span>
                                        </div>
                                    </Link>
                                    <Link href="/resume-builder" className={styles.dropdownItem}>
                                        <span className={styles.dropdownIcon}><FileText size={18} strokeWidth={1.75} /></span>
                                        <div>
                                            <span className={styles.dropdownTitle}>AI Resume Builder</span>
                                            <span className={styles.dropdownDesc}>Create ATS-optimized resumes</span>
                                        </div>
                                    </Link>
                                    <Link href="/cover-letter" className={styles.dropdownItem}>
                                        <span className={styles.dropdownIcon}><Mail size={18} strokeWidth={1.75} /></span>
                                        <div>
                                            <span className={styles.dropdownTitle}>AI Cover Letters</span>
                                            <span className={styles.dropdownDesc}>Generate personalized cover letters</span>
                                        </div>
                                    </Link>
                                    <Link href="/mock-interview" className={styles.dropdownItem}>
                                        <span className={styles.dropdownIcon}><Mic2 size={18} strokeWidth={1.75} /></span>
                                        <div>
                                            <span className={styles.dropdownTitle}>AI Mock Interviews</span>
                                            <span className={styles.dropdownDesc}>Practice with AI interviewer</span>
                                        </div>
                                    </Link>
                                    <Link href="/job-search" className={styles.dropdownItem}>
                                        <span className={styles.dropdownIcon}><Sparkles size={18} strokeWidth={1.75} /></span>
                                        <div>
                                            <span className={styles.dropdownTitle}>AI Job Search Suite</span>
                                            <span className={styles.dropdownDesc}>Evaluate, tailor CV, rank &amp; track jobs</span>
                                        </div>
                                    </Link>
                                    <Link href="/auto-apply" className={styles.dropdownItem}>
                                        <span className={styles.dropdownIcon}><Zap size={18} strokeWidth={1.75} /></span>
                                        <div>
                                            <span className={styles.dropdownTitle}>AI Auto Apply</span>
                                            <span className={styles.dropdownDesc}>Automate job applications</span>
                                        </div>
                                    </Link>
                                </div>
                            </div>
                            <Link href="/internships/calendar" className={styles.navLinkHighlight}>
                                Job Calendar
                            </Link>
                            <Link href="/pricing" className={styles.navLink}>Pricing</Link>
                            <Link href="/internships" className={styles.navLink}>Internships Hub</Link>
                            <Link href="/resources" className={styles.navLink}>Resources</Link>
                        </div>
                    </nav>

                    <div className={styles.actions}>
                        {/* Theme Toggle */}
                        {mounted && (
                            <button
                                onClick={toggleTheme}
                                className={styles.themeToggle}
                                aria-label="Toggle theme"
                                title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            >
                                {isDark ? <Sun size={17} strokeWidth={1.75} /> : <Moon size={17} strokeWidth={1.75} />}
                            </button>
                        )}

                        {showAuth ? (
                            <div className={styles.userMenu}>
                                <button className={styles.userButton}>
                                    <div className={styles.avatar}>
                                        {user.displayName?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || 'U'}
                                    </div>
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                        <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </button>
                                <div className={styles.userMenuDropdown}>
                                    <Link href="/dashboard" className={styles.userMenuItem}>
                                        <span><LayoutDashboard size={15} strokeWidth={1.75} /></span> Dashboard
                                    </Link>
                                    <Link href="/profile" className={styles.userMenuItem}>
                                        <span><User size={15} strokeWidth={1.75} /></span> Profile
                                    </Link>
                                    <div style={{ height: '1px', background: 'var(--border-light)', margin: '4px 0' }}></div>
                                    <button onClick={handleLogout} className={`${styles.userMenuItem} ${styles.logout}`}>
                                        <span><LogOut size={15} strokeWidth={1.75} /></span> Sign Out
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <AuthLink mode="login" className={styles.signIn}>Sign In</AuthLink>
                                <AuthLink mode="signup" className={styles.getStarted}>Get Started Now</AuthLink>
                            </>
                        )}
                    </div>

                    <div className={styles.mobileHeaderActions}>
                        <Link href="/internships/calendar" className={styles.mobileCalendarBtn}>
                            <CalendarDays size={15} strokeWidth={2} />
                            <span>Job Calendar</span>
                        </Link>
                        <button
                            className={styles.mobileMenuBtn}
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                            aria-expanded={mobileMenuOpen}
                        >
                            <span className={`${styles.hamburger} ${mobileMenuOpen ? styles.active : ''}`}></span>
                        </button>
                    </div>
                </div>
            </header>

            {/* ─────────────────────────────────────────────────────────────
                Mobile Menu — rendered OUTSIDE <header> so position:fixed
                covers the full viewport (header has height:62px which
                would clip any children using overflow:hidden)
            ───────────────────────────────────────────────────────────── */}
            <div
                className={`${styles.mobileMenu} ${mobileMenuOpen ? styles.open : ''}`}
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation menu"
            >
                <div className={styles.mobileMenuHeader}>
                    <button
                        type="button"
                        className={styles.mobileBackBtn}
                        onClick={closeMobileMenu}
                        aria-label="Go back"
                    >
                        <ArrowLeft size={17} strokeWidth={2} />
                        <span>Go back</span>
                    </button>
                    <button
                        type="button"
                        className={styles.mobileCloseBtn}
                        onClick={closeMobileMenu}
                        aria-label="Close menu"
                    >
                        <X size={20} strokeWidth={2} />
                    </button>
                </div>
                <div className={styles.mobileMenuInner}>
                    <nav className={styles.mobileNav}>
                        <Link href="/ats-checker" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><BarChart3 size={17} strokeWidth={1.75} /></span> ATS Score Checker
                        </Link>
                        <Link href="/resume-builder" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><FileText size={17} strokeWidth={1.75} /></span> AI Resume Builder
                        </Link>
                        <Link href="/cover-letter" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><Mail size={17} strokeWidth={1.75} /></span> AI Cover Letters
                        </Link>
                        <Link href="/mock-interview" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><Mic2 size={17} strokeWidth={1.75} /></span> AI Mock Interviews
                        </Link>
                        <Link href="/job-search" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><Sparkles size={17} strokeWidth={1.75} /></span> AI Job Search Suite
                        </Link>
                        <Link href="/auto-apply" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><Zap size={17} strokeWidth={1.75} /></span> AI Auto Apply
                        </Link>
                        <div className={styles.mobileDivider} />
                        <Link href="/internships/calendar" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><CalendarDays size={17} strokeWidth={1.75} /></span> Job Calendar
                        </Link>
                        <div className={styles.mobileDivider} />
                        <Link href="/pricing" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><Sparkles size={17} strokeWidth={1.75} /></span> Pricing
                        </Link>
                        <Link href="/internships" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><GraduationCap size={17} strokeWidth={1.75} /></span> Internships Hub
                        </Link>
                        <Link href="/resources" className={styles.mobileNavLink} onClick={closeMobileMenu}>
                            <span><BookOpen size={17} strokeWidth={1.75} /></span> Resources
                        </Link>
                    </nav>

                    <div className={styles.mobileActions}>
                        {mounted && (
                            <button
                                onClick={() => { toggleTheme(); }}
                                className={styles.mobileSignIn}
                                style={{ fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '8px' }}
                            >
                                {isDark ? <><Sun size={15} strokeWidth={1.75} /> Switch to Light Mode</> : <><Moon size={15} strokeWidth={1.75} /> Switch to Dark Mode</>}
                            </button>
                        )}
                        {showAuth ? (
                            <>
                                <Link href="/dashboard" className={styles.mobileSignIn} onClick={closeMobileMenu}>Dashboard</Link>
                                <button
                                    onClick={handleLogout}
                                    className={styles.mobileSignIn}
                                    style={{ color: '#ff6b6b', borderColor: 'rgba(255,107,107,0.3)', fontFamily: 'inherit' }}
                                >
                                    Sign Out
                                </button>
                            </>
                        ) : (
                            <>
                                <AuthLink mode="login" className={styles.mobileSignIn} onClick={closeMobileMenu}>Sign In</AuthLink>
                                <AuthLink mode="signup" className={styles.mobileGetStarted} onClick={closeMobileMenu}>Get Started Now</AuthLink>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
