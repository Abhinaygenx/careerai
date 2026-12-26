'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
    User,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    signOut as firebaseSignOut,
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendEmailVerification
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
    DEFAULT_AUTH_REDIRECT,
    isAuthDomainSameOrigin,
    persistReturnPath,
    sanitizeReturnPath
} from '../lib/safeRedirect.mjs';

const POPUP_FALLBACK_CODES = new Set([
    'auth/popup-blocked',
    'auth/operation-not-supported-in-this-environment',
    'auth/cancelled-popup-request'
]);

const MOBILE_BROWSER_MSG =
    'Google sign-in popup was blocked or is not supported in this browser. Please open this page in Chrome or Safari, or sign in with email and password.';

interface GoogleSignInResult {
    redirected: boolean;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    signInWithGoogle: (returnPath?: string) => Promise<GoogleSignInResult>;
    loginWithEmail: (email: string, password: string) => Promise<User>;
    signupWithEmail: (email: string, password: string, returnPath?: string) => Promise<{ user: User; verificationSent: boolean }>;
    sendVerificationEmail: (returnPath?: string) => Promise<boolean>;
    refreshUser: () => Promise<User | null>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Complete any pending same-origin Google redirect sign-in
        getRedirectResult(auth)
            .then((result) => {
                if (result?.user) {
                    setUser(result.user);
                }
            })
            .catch(() => {
                // Ignore stale/cancelled redirect errors on normal page loads
            });

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const signInWithGoogle = async (returnPath?: string): Promise<GoogleSignInResult> => {
        const safeTarget = sanitizeReturnPath(returnPath, DEFAULT_AUTH_REDIRECT);
        try {
            const cred = await signInWithPopup(auth, googleProvider);
            setUser(cred.user);
            return { redirected: false };
        } catch (error: unknown) {
            const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: unknown }).code) : '';
            if (code === 'auth/popup-closed-by-user') {
                throw new Error('Google sign-in was cancelled. Please try again.');
            }
            if (POPUP_FALLBACK_CODES.has(code)) {
                const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '';
                const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
                if (isAuthDomainSameOrigin(authDomain, currentHost)) {
                    persistReturnPath(safeTarget);
                    await signInWithRedirect(auth, googleProvider);
                    return { redirected: true };
                }
                throw new Error(MOBILE_BROWSER_MSG);
            }
            throw error;
        }
    };

    const loginWithEmail = async (email: string, password: string): Promise<User> => {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        setUser(cred.user);
        return cred.user;
    };

    const sendVerificationEmail = async (returnPath?: string): Promise<boolean> => {
        const current = auth.currentUser;
        if (!current || current.emailVerified) return false;
        const safeTarget = sanitizeReturnPath(returnPath, DEFAULT_AUTH_REDIRECT);
        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://careerstart.in';
        await sendEmailVerification(current, {
            url: `${origin}${safeTarget}`,
            handleCodeInApp: false
        });
        return true;
    };

    const signupWithEmail = async (
        email: string,
        password: string,
        returnPath?: string
    ): Promise<{ user: User; verificationSent: boolean }> => {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        setUser(cred.user);
        let verificationSent = false;
        try {
            const safeTarget = sanitizeReturnPath(returnPath, DEFAULT_AUTH_REDIRECT);
            const origin = typeof window !== 'undefined' ? window.location.origin : 'https://careerstart.in';
            await sendEmailVerification(cred.user, {
                url: `${origin}${safeTarget}`,
                handleCodeInApp: false
            });
            verificationSent = true;
        } catch {
            verificationSent = false;
        }
        return { user: cred.user, verificationSent };
    };

    const refreshUser = async (): Promise<User | null> => {
        const current = auth.currentUser;
        if (!current) return null;
        await current.reload();
        await current.getIdToken(true);
        const reloaded = auth.currentUser;
        setUser(reloaded ? Object.assign(Object.create(Object.getPrototypeOf(reloaded)), reloaded) : null);
        return reloaded;
    };

    const logout = async () => {
        await firebaseSignOut(auth);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                signInWithGoogle,
                loginWithEmail,
                signupWithEmail,
                sendVerificationEmail,
                refreshUser,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
