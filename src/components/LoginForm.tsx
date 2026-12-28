import { useState, type FormEvent } from 'react'
import { auth, hasBackend } from '../lib/api';
import styles from '../styles/LoginForm.module.css'
import { GraduationCap } from 'lucide-react';
interface LoginFormProps {
    onSwitchToRegister: () => void;
}

function LoginForm({ onSwitchToRegister }: LoginFormProps) {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');

    const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        const formData = new FormData(e.currentTarget);
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;

        try {
            await auth.login(email, password);
        } catch (error: any) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }
    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.header}>
                    <div className={styles.iconWrapper}>
                        <GraduationCap size={24} />
                    </div>
                    <h1 className={styles.title}>Student Task Manager</h1>
                    <p className={styles.subtitle}>Teachers assign tasks, students track deadlines and progress.</p>
                </div>
                <div>
                    <button type="button" className={styles.submitBtn} onClick={() => auth.startDemo('teacher')}>
                        Open demo as teacher
                    </button>
                    <button type="button" className={styles.secondaryBtn} onClick={() => auth.startDemo('student')}>
                        Open demo as student
                    </button>
                    <p className={styles.demoNote}>No sign-up. You can switch between the roles at any time.</p>
                </div>
                {hasBackend && (
                    <>
                        <div className={styles.divider}>or sign in</div>
                        <form onSubmit={handleLogin}>
                            <div className={styles.formGroup}>
                                <label className={styles.label} htmlFor="email">Email</label>
                                <input id="email" className={styles.input} required name="email" type="email" placeholder="example@university.edu" />
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label} htmlFor="password">Password</label>
                                <input id="password" className={styles.input} required name="password" type="password" placeholder="••••••••" />
                            </div>
                            {error && <p role="alert" className={styles.error}>{error}</p>}
                            <button type="submit" className={styles.submitBtn} disabled={loading}>
                                {loading ? 'Signing in...' : 'Sign In'}
                            </button>
                        </form>
                        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: '#6b7280' }}>
                            Don't have an account?{' '}
                            <button type="button" onClick={onSwitchToRegister} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontWeight: '600', padding: 0 }}>
                                Sign Up
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
export default LoginForm;