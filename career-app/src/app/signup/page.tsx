'use client';

import { Suspense, useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import {
    buildAuthUrl,
    clearPersistedReturnPath,
    DEFAULT_AUTH_REDIRECT,
    persistReturnPath,
    readPersistedReturnPath,
    sanitizeReturnPath
} from '../../lib/safeRedirect.mjs';
import styles from '../login/page.module.css';

function SignupContent() {
    const { signupWithEmail, signInWithGoogle, sendVerificationEmail, user, loading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [verifyNotice, setVerifyNotice] = useState<{ sent: boolean; resending: boolean; msg: string } | null>(null);

    const safeNext = useMemo(() => {
        const param = searchParams.get('next');
        if (param) return sanitizeReturnPath(param, DEFAULT_AUTH_REDIRECT);
        const stored = readPersistedReturnPath();
        return sanitizeReturnPath(stored, DEFAULT_AUTH_REDIRECT);
    }, [searchParams]);

    useEffect(() => {
        const param = searchParams.get('next');
        if (param) {
            persistReturnPath(param);
        }
    }, [searchParams]);

    useEffect(() => {
        if (!loading && user && !verifyNotice) {
            clearPersistedReturnPath();
            router.replace(safeNext);
        }
    }, [user, loading, router, safeNext, verifyNotice]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (!acceptTerms) {
            setError('Please accept the terms and conditions');
            return;
        }

        setIsLoading(true);

        try {
            const result = await signupWithEmail(formData.email, formData.password, safeNext);
            setVerifyNotice({
                sent: result.verificationSent,
                resending: false,
                msg: result.verificationSent
                    ? 'We sent a verification link to your email. Opening it will bring you right back where you started.'
                    : 'Your account is created. You can send a verification email below or continue now.'
            });
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to create account');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendVerification = async () => {
        setVerifyNotice((prev) => (prev ? { ...prev, resending: true } : prev));
        try {
            await sendVerificationEmail(safeNext);
            setVerifyNotice({
                sent: true,
                resending: false,
                msg: 'Verification email sent again. Click the link in your inbox to verify and return.'
            });
        } catch {
            setVerifyNotice((prev) =>
                prev
                    ? { ...prev, resending: false, msg: 'Could not resend verification email right now. Please try again shortly.' }
                    : prev
            );
        }
    };

    const handleContinueAfterSignup = () => {
        clearPersistedReturnPath();
        router.replace(safeNext);
    };

    const handleGoogleSignIn = async () => {
        setError('');
        try {
            const result = await signInWithGoogle(safeNext);
            if (!result.redirected) {
                clearPersistedReturnPath();
                router.replace(safeNext);
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to sign up with Google');
        }
    };

    const loginHref = buildAuthUrl('login', safeNext !== DEFAULT_AUTH_REDIRECT ? safeNext : '');

    return (
        <div className={styles.page}>
            <div className={styles.container}>
                {/* Left Side - Info Gradient Panel */}
                <div className={styles.leftPanel}>
                    <Link href="/" className={styles.logo}>
                        <span className={styles.logoIcon}>🎯</span>
                        <span>Career<span className={styles.logoAi}>.ai</span></span>
                    </Link>

                    <div className={styles.leftContent}>
                        <h2 className={styles.leftTitle}>Get Started with Us</h2>
                        <p className={styles.leftSubtitle}>
                            Complete these easy steps to access your account.
                        </p>

                        <div className={styles.stepsList}>
                            <div className={`${styles.stepItem} ${styles.activeStep}`}>
                                <div className={styles.stepNumberContainer}>
                                    <span className={styles.stepNumber}>1</span>
                                </div>
                                <span className={styles.stepText}>Create your free account</span>
                            </div>

                            <div className={styles.stepItem}>
                                <div className={styles.stepNumberContainer}>
                                    <span className={styles.stepNumber}>2</span>
                                </div>
                                <span className={styles.stepText}>Sync your job applications</span>
                            </div>

                            <div className={styles.stepItem}>
                                <div className={styles.stepNumberContainer}>
                                    <span className={styles.stepNumber}>3</span>
                                </div>
                                <span className={styles.stepText}>Track your dashboard metrics</span>
                            </div>
                        </div>
                    </div>

                    <div className={styles.leftFooter}>
                        <p>© 2026 careerstart.in. All rights reserved.</p>
                    </div>
                </div>

                {/* Right Side - Form */}
                <div className={styles.formSection}>
                    <div className={styles.formContainer}>
                        {verifyNotice ? (
                            <div>
                                <h1 className={styles.title}>Check your inbox</h1>
                                <p className={styles.subtitle}>{verifyNotice.msg}</p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '20px' }}>
                                    <button type="button" className={styles.submitBtn} onClick={handleContinueAfterSignup}>
                                        Continue
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.socialBtn}
                                        onClick={handleResendVerification}
                                        disabled={verifyNotice.resending}
                                    >
                                        {verifyNotice.resending ? 'Sending...' : 'Resend verification email'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <h1 className={styles.title}>Create account</h1>
                                <p className={styles.subtitle}>Start your journey to landing your dream job.</p>

                                {error && <div className={styles.error}>{error}</div>}

                                <div className={styles.socialButtons}>
                                    <button
                                        className={styles.socialBtn}
                                        onClick={handleGoogleSignIn}
                                        type="button"
                                        style={{ gridColumn: '1 / -1' }}
                                    >
                                        <svg viewBox="0 0 24 24" width="20" height="20">
                                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                        </svg>
                                        Continue with Google
                                    </button>
                                </div>

                                <div className={styles.divider}>
                                    <span>Or</span>
                                </div>

                                <form onSubmit={handleSubmit} className={styles.form}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Full Name</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="eg. John Frans"
                                            className={styles.input}
                                            required
                                        />
                                    </div>

                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Email address</label>
                                        <input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="eg. johnfrans@gmail.com"
                                            className={styles.input}
                                            required
                                        />
                                    </div>

                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Password</label>
                                        <div className={styles.passwordInputContainer}>
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={formData.password}
                                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                                placeholder="Create a password"
                                                className={styles.input}
                                                required
                                                minLength={8}
                                            />
                                            <button
                                                type="button"
                                                className={styles.passwordToggle}
                                                onClick={() => setShowPassword(!showPassword)}
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            >
                                                {showPassword ? (
                                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                                        <line x1="1" y1="1" x2="23" y2="23" />
                                                    </svg>
                                                ) : (
                                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                        <circle cx="12" cy="12" r="3" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Confirm password</label>
                                        <div className={styles.passwordInputContainer}>
                                            <input
                                                type={showConfirmPassword ? 'text' : 'password'}
                                                value={formData.confirmPassword}
                                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                                placeholder="Confirm your password"
                                                className={styles.input}
                                                required
                                            />
                                            <button
                                                type="button"
                                                className={styles.passwordToggle}
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                            >
                                                {showConfirmPassword ? (
                                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                                        <line x1="1" y1="1" x2="23" y2="23" />
                                                    </svg>
                                                ) : (
                                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                        <circle cx="12" cy="12" r="3" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className={styles.formGroup}>
                                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={acceptTerms}
                                                onChange={(e) => setAcceptTerms(e.target.checked)}
                                                style={{ marginTop: '3px' }}
                                            />
                                            <span>
                                                I agree to the{' '}
                                                <Link href="/terms" style={{ color: 'var(--accent)', fontWeight: 600 }}>Terms of Service</Link>
                                                {' '}and{' '}
                                                <Link href="/privacy" style={{ color: 'var(--accent)', fontWeight: 600 }}>Privacy Policy</Link>
                                            </span>
                                        </label>
                                    </div>

                                    <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                        {isLoading ? (
                                            <>
                                                <span className={styles.spinner}></span>
                                                Creating account...
                                            </>
                                        ) : (
                                            'Create account'
                                        )}
                                    </button>
                                </form>

                                <p className={styles.switchText}>
                                    Already have an account?{' '}
                                    <Link href={loginHref} className={styles.switchLink}>Sign in</Link>
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function SignupPage() {
    return (
        <Suspense fallback={<div className={styles.page} />}>
            <SignupContent />
        </Suspense>
    );
}
