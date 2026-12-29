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
import styles from './page.module.css';

function LoginContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { loginWithEmail, signInWithGoogle, user, loading } = useAuth();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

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
        if (!loading && user) {
            clearPersistedReturnPath();
            router.replace(safeNext);
        }
    }, [user, loading, router, safeNext]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            await loginWithEmail(formData.email, formData.password);
            clearPersistedReturnPath();
            router.replace(safeNext);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to sign in');
        } finally {
            setIsLoading(false);
        }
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
            setError(err instanceof Error ? err.message : 'Failed to sign in with Google');
        }
    };

    const signupHref = buildAuthUrl('signup', safeNext !== DEFAULT_AUTH_REDIRECT ? safeNext : '');

    return (
        <div className={styles.page}>
            <div className={styles.card}>
                {/* Left matte dark form panel */}
                <div className={styles.formSection}>
                    <div className={styles.brandRow}>
                        <Link href="/" className={styles.logo}>
                            <span>careerstart</span>
                            <span className={styles.logoAi}>.in</span>
                        </Link>
                        <Link href="/" className={styles.backLink}>← Home</Link>
                    </div>

                    <div className={styles.formContainer}>
                        <h1 className={styles.title}>Sign in</h1>
                        <p className={styles.subtitle}>Access your ATS scans, saved jobs &amp; daily alerts.</p>

                        {error && <div className={styles.error}>{error}</div>}

                        <form onSubmit={handleSubmit} className={styles.form}>
                            <div className={styles.formGroup}>
                                <label htmlFor="login-email" className={styles.srOnly}>Email</label>
                                <input
                                    id="login-email"
                                    type="email"
                                    autoComplete="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="Enter Email"
                                    className={styles.input}
                                    required
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label htmlFor="login-password" className={styles.srOnly}>Password</label>
                                <div className={styles.passwordInputContainer}>
                                    <input
                                        id="login-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        placeholder="Enter Password"
                                        className={styles.input}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className={styles.passwordToggle}
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? (
                                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                                <line x1="1" y1="1" x2="23" y2="23" />
                                            </svg>
                                        ) : (
                                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                <circle cx="12" cy="12" r="3" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <span className={styles.spinner}></span>
                                        Signing in...
                                    </>
                                ) : (
                                    'Sign In'
                                )}
                            </button>
                        </form>

                        <div className={styles.divider}>
                            <span>or sign in via</span>
                        </div>

                        <button
                            className={styles.socialBtn}
                            onClick={handleGoogleSignIn}
                            type="button"
                        >
                            <svg viewBox="0 0 24 24" width="18" height="18">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                            Continue with Google
                        </button>

                        <p className={styles.switchText}>
                            Don&apos;t have an account?{' '}
                            <Link href={signupHref} className={styles.switchLink}>Sign up free</Link>
                        </p>
                    </div>

                    <div aria-hidden="true" />
                </div>

                {/* Right transparent glass window over landscape */}
                <div className={styles.showcasePane} aria-hidden="true">
                    <div className={styles.monitorWrap}>
                        <div className={styles.monitorShell}>
                            <div className={styles.monitorScreen}>
                                <span className={styles.screenBrand}>
                                    careerstart<span className={styles.screenDot}>.in</span>
                                </span>
                                <span className={styles.screenTag}>Live Jobs · ATS Tools</span>
                            </div>
                            <span className={styles.monitorLed} />
                        </div>
                        <div className={styles.monitorShadow} />
                    </div>
                    <div className={styles.showcaseCaption}>
                        ATS Checker · Job Calendar · Daily Alerts
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className={styles.page} />}>
            <LoginContent />
        </Suspense>
    );
}
