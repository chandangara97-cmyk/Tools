import React, { useState } from 'react';
import { useAuth, Role } from '../services/auth';
import ulbs from '../data/himachalUlbs.json';
import { townSlug } from '../services/townPath';
import { DEMO_MODE, getDemoProfile, setDemoProfile } from '../config/demo';

const TYPES: [Role, string, string][] = [
  ['admin', 'Administrator', 'All modules and settings'],
  ['supervisor', 'Supervisor', 'Review, approvals and reports'],
  ['surveyor', 'Surveyor', 'Property survey and records'],
  ['assessor', 'Assessment officer', 'Assessment of properties'],
  ['cashier', 'Cashier', 'Bills, payments and receipts'],
  ['monitor', 'Monitoring officer', 'Reports and monitoring'],
  ['public', 'Citizen', 'Search your dues'],
];
const KEY = 'user_type_chosen';
const ULB_KEY = 'chosen_ulb';
const ULBS = Object.entries(ulbs as Record<string, string[]>);
const ulbName = (slug: string) => ULBS.flatMap(([, n]) => n).find((n) => townSlug(n) === slug) ?? slug;

/** Forget the choice so the question is asked again. */
export function askUserTypeAgain() {
  try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(ULB_KEY); } catch { /* ignore */ }
  location.reload();
}

/**
 * Full-screen ULB and user type step, asked once per browser session.
 * The choice never grants access: a signed-in account can only continue as its own role.
 * In demo mode (no passwords) any type may be tried.
 */
export const UserTypeGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role, ulb, isSuper, signOut } = useAuth();
  const mine = `${user?.uid}:${role}`;
  const [chosen, setChosen] = useState(() => {
    try { return sessionStorage.getItem(KEY); } catch { return null; }
  });
  const [error, setError] = useState('');
  // demo and the platform owner choose a ULB; a ULB login is fixed to its own
  const canChoose = DEMO_MODE || isSuper;
  const [town, setTown] = useState(() => (canChoose ? '' : ulb ?? ''));
  if (chosen === mine) return <>{children}</>;

  const pick = (r: Role) => {
    if (!DEMO_MODE && r !== role) {
      const own = TYPES.find(([id]) => id === role)?.[1] ?? 'another user type';
      setError(`This ID is registered as ${own}. Select ${own}, or sign out and use a different ID.`);
      return;
    }
    const value = `${user?.uid}:${r}`;
    try { sessionStorage.setItem(KEY, value); sessionStorage.setItem(ULB_KEY, town); } catch { /* ignore */ }
    // every new choice starts from the home screen
    history.replaceState(null, '');
    if (DEMO_MODE && (r !== role || town !== getDemoProfile().ulb)) {
      setDemoProfile({ role: r, ulb: town, head: null }); // reloads the page
      return;
    }
    setChosen(value);
  };

  return (
    <main className="portal portal-gate">
      <header className="portal-head">
        <h1>{town ? ulbName(town) : 'C&E Consultancy'}</h1>
        <p>ULB Online Digital Platform, Himachal Pradesh</p>
      </header>
      {!town ? (
        <>
          <h2>Select your urban local body</h2>
          {ULBS.map(([district, names]) => (
            <section key={district}>
              <h2>{district} district</h2>
              <div className="portal-grid">
                {names.map((n) => (
                  <button key={n} type="button" className="portal-tile portal-ulb" onClick={() => setTown(townSlug(n))}>{n}</button>
                ))}
              </div>
            </section>
          ))}
        </>
      ) : (
        <>
          <h2>Select your user type</h2>
          {error && <p role="alert" className="portal-error">{error}</p>}
          <div className="portal-grid">
            {TYPES.filter(([id]) => !isSuper || DEMO_MODE || id === 'admin').map(([id, name, note]) => (
              <button key={id} type="button" className="portal-tile" onClick={() => pick(id)}>
                <strong>{name}</strong><span>{note}</span>
              </button>
            ))}
          </div>
          {canChoose && <button type="button" className="portal-link" onClick={() => setTown('')}>Change ULB</button>}
        </>
      )}
      {!DEMO_MODE && <button type="button" className="portal-link" onClick={() => void signOut()}>Sign out</button>}
    </main>
  );
};
