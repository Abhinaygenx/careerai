import Link from 'next/link';
import AuthLink from '@/components/auth/AuthLink';
import styles from './Footer.module.css';

export default function Footer() {
    return (
        <footer className={styles.footer}>
            {/* CTA Section */}
            <div className={styles.cta}>
                <div className={styles.ctaContent}>
                    <h2 className={styles.ctaTitle}>Ready to Land Your Dream Job?</h2>
                    <p className={styles.ctaSubtitle}>
                        Join 50,000+ students who are getting hired faster with careerstart.in
                    </p>
                    <div className={styles.ctaActions}>
                        <AuthLink mode="signup" className={styles.ctaButton}>
                            Check Your ATS Score Free
                        </AuthLink>
                        <Link href="/internships/calendar" className={styles.ctaSecondary}>
                            Explore Job Calendar
                        </Link>
                    </div>
                </div>
            </div>

            {/* Main Footer */}
            <div className={styles.main}>
                <div className={styles.container}>
                    <div className={styles.grid}>
                        {/* Brand Column */}
                        <div className={styles.brand}>
                            <Link href="/" className={styles.logo}>
                                <span className={styles.logoText}>careerstart<span className={styles.logoAi}>.in</span></span>
                            </Link>
                            <p className={styles.brandDesc}>
                                India&apos;s #1 AI-powered hiring platform. Get hired faster with intelligent resume optimization and career tools.
                            </p>
                        </div>

                        {/* Products */}
                        <div className={styles.column}>
                            <h3 className={styles.columnTitle}>Products</h3>
                            <ul className={styles.columnLinks}>
                                <li><Link href="/ats-checker">ATS Score Checker</Link></li>
                                <li><Link href="/resume-score-checker">Resume Score Checker</Link></li>
                                <li><Link href="/free-ats-score">Free ATS Score Online</Link></li>
                                <li><Link href="/job-search">AI Job Search Suite</Link></li>
                                <li><Link href="/resume-builder">AI Resume Builder</Link></li>
                                <li><Link href="/cover-letter">AI Cover Letters</Link></li>
                                <li><Link href="/mock-interview">AI Mock Interviews</Link></li>
                                <li><Link href="/auto-apply">AI Auto Apply</Link></li>
                            </ul>
                        </div>

                        {/* Resources */}
                        <div className={styles.column}>
                            <h3 className={styles.columnTitle}>Resources</h3>
                            <ul className={styles.columnLinks}>
                                <li><Link href="/blog">Career Blog</Link></li>
                                <li><Link href="/resources">All Resources</Link></li>
                                <li><Link href="/blog/free-resume-tester-online">Free Resume Tester Guide</Link></li>
                                <li><Link href="/blog/cv-screening-tool-guide">CV Screening Tool Guide</Link></li>
                                <li><Link href="/blog/ats-friendly-resume-format-2026">ATS Resume Format 2026</Link></li>
                                <li><Link href="/internships">CS Internships Hub</Link></li>
                                <li><Link href="/internships/calendar">Job Calendar</Link></li>
                            </ul>
                        </div>

                        {/* Company */}
                        <div className={styles.column}>
                            <h3 className={styles.columnTitle}>Company</h3>
                            <ul className={styles.columnLinks}>
                                <li><Link href="/about">About &amp; Founder</Link></li>
                                <li><Link href="/pricing">Pricing</Link></li>
                                <li><Link href="/contact">Contact</Link></li>
                            </ul>
                        </div>

                        {/* Legal */}
                        <div className={styles.column}>
                            <h3 className={styles.columnTitle}>Legal</h3>
                            <ul className={styles.columnLinks}>
                                <li><Link href="/privacy">Privacy Policy</Link></li>
                                <li><Link href="/terms">Terms of Service</Link></li>
                                <li><Link href="/refund">Refund Policy</Link></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className={styles.bottom}>
                <div className={styles.container}>
                    <p className={styles.copyright}>
                        © 2026 careerstart.in · Founded by{' '}
                        <Link href="/about" style={{ color: 'var(--text-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                            Abhinay Kumar Yadav
                        </Link>
                        . All rights reserved.
                    </p>
                </div>
            </div>
        </footer>
    );
}
