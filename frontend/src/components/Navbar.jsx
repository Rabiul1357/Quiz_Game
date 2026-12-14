import { BookOpenCheck, ShieldCheck, GraduationCap } from 'lucide-react';

export function Navbar({ activeSection, onSwitchSection }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <BookOpenCheck size={22} />
          </div>
          <div>
            <h1 className="brand-title">MCQ Studio</h1>
            <p className="brand-sub">Chapter-wise MCQ Solver &amp; JSON Question Bank</p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main sections">
          <button
            type="button"
            className={`nav-tab ${activeSection === 'user' ? 'active' : ''}`}
            onClick={() => onSwitchSection('user')}
          >
            <GraduationCap size={18} />
            User Section
          </button>
          <button
            type="button"
            className={`nav-tab ${activeSection === 'admin' ? 'active' : ''}`}
            onClick={() => onSwitchSection('admin')}
          >
            <ShieldCheck size={18} />
            Admin Section
          </button>
        </nav>
      </div>
    </header>
  );
}
