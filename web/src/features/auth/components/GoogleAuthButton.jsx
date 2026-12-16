/**
 * Modul: Tombol Autentikasi Google OAuth (FR-02 & FR-03)
 * @author Kaisar Rayfa Al Baihaqqi (103022400110)
 * Tanggung jawab: mengarahkan pengguna ke alur masuk/daftar Google OAuth pada backend NestJS.
 */
'use client';

import { getGoogleAuthUrl } from '../api';

function GoogleLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.31A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.09c.94-2.83 3.58-4.93 6.7-4.93z"
      />
    </svg>
  );
}

/**
 * Menampilkan pemisah dan tombol tautan langsung menuju endpoint Google OAuth backend.
 * @param {Object} props - Properti tombol.
 * @param {string} [props.label] - Teks tombol.
 * @returns {React.ReactElement} Komponen tombol Google OAuth.
 */
export function GoogleAuthButton({ label = 'Lanjutkan dengan Google' }) {
  return (
    <div style={{ marginTop: '14px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '12px',
          color: 'var(--muted)',
          fontSize: '12px',
        }}
      >
        <span style={{ flex: 1, height: '1px', background: 'var(--line)' }} />
        <span>atau</span>
        <span style={{ flex: 1, height: '1px', background: 'var(--line)' }} />
      </div>
      <a
        href={getGoogleAuthUrl()}
        className="button secondary"
        style={{
          width: '100%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          background: '#ffffff',
          color: 'var(--ink)',
          border: '1px solid var(--line)',
          fontWeight: 600,
        }}
      >
        <GoogleLogoIcon />
        <span>{label}</span>
      </a>
    </div>
  );
}
