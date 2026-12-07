import React, { useState } from 'react';
import { authApi, setToken } from '../../api';
import { AuthUser } from '../../types';
import { Brand } from '../../components/Logo';
import { MoonDrawing } from '../../components/Hand';

interface Props {
  mode: 'login' | 'signup';
  go: (path: string) => void;
  onAuthed: (u: AuthUser) => void;
}

export const AuthPage: React.FC<Props> = ({ mode, go, onAuthed }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = signup
      ? await authApi.register({ username, password, firstName, lastName })
      : await authApi.login(username, password);
    setBusy(false);
    if (res.success && res.data) {
      setToken(res.data.token);
      onAuthed(res.data.user);
    } else {
      setError(res.error?.message || 'That did not work. Check the details and try again.');
    }
  };

  return (
    <div className="auth">
      <aside className="auth-side">
        <Brand onClick={() => go('/')} inverted />
        <MoonDrawing className="moon" />
        <div>
          <blockquote>A good report is half the fix.</blockquote>
          <p>File what you find in the Okami lab. An analyst reproduces it, rates it and awards the points.</p>
        </div>
        <small>An educational lab. Only test the Okami lab you were given.</small>
      </aside>
      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <h1>{signup ? 'Make an account' : 'Sign in'}</h1>
          <p className="sub">{signup ? 'A username is all you need. Your email is made for you.' : 'Pick up where your reports left off.'}</p>
          {error && <div className="err" role="alert">{error}</div>}
          {signup && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.2rem' }}>
              <label>First name
                <input className="line-in" value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={60} autoComplete="given-name" />
              </label>
              <label>Last name
                <input className="line-in" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={60} autoComplete="family-name" />
              </label>
            </div>
          )}
          <label>Username
            <div className="handle">
              <input
                className="line-in"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/@.*$/, '').toLowerCase())}
                required
                autoComplete="username"
                placeholder="yourname"
                pattern="[a-z0-9][a-z0-9._\-]{2,29}"
                title="3 to 30 characters: letters, numbers, dot, underscore or dash"
              />
              <span>@okami.ai</span>
            </div>
          </label>
          <label>Password
            <input className="line-in" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} />
          </label>
          <button type="submit" className="btn solid" style={{ width: '100%', marginTop: '.4rem' }} disabled={busy}>
            {busy ? 'One moment' : signup ? 'Create account' : 'Sign in'}
          </button>
          <div className="swap">
            {signup ? 'Already registered? ' : 'No account yet? '}
            <button type="button" className="link" onClick={() => go(signup ? '/login' : '/signup')}>{signup ? 'Sign in' : 'Make one'}</button>
          </div>
          {!signup && (
            <div className="demo">
              Just looking around?{' '}
              <button type="button" className="link" onClick={() => { setUsername('student'); setPassword('student123'); }}>Fill in the demo student</button>
            </div>
          )}
        </form>
      </main>
    </div>
  );
};
