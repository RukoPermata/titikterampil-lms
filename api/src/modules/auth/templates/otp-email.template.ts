export interface OtpEmailTemplateParams {
  fullname: string;
  code: string;
  expiresMinutes?: number;
}

/** Menghindari injeksi HTML dari nama pengguna di dalam template email. */
function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Menghasilkan subjek, HTML kustom bergaya kartu modern Titik Terampil, dan versi teks biasa
 * untuk email kode verifikasi 2FA (mudah dikustomisasi di satu tempat).
 */
export function buildOtpEmailTemplate({
  fullname,
  code,
  expiresMinutes = 5,
}: OtpEmailTemplateParams) {
  const safeName = escapeHtml(fullname || 'Peserta');
  const spacedCode = code.split('').join(' ');

  const subject = `[${code}] Kode Verifikasi Masuk — Titik Terampil`;

  const text = [
    `Halo, ${fullname || 'Peserta'}!`,
    '',
    'Kami menerima permintaan masuk ke akun Titik Terampil Anda.',
    `Kode Verifikasi 2FA Anda: ${code}`,
    '',
    `Kode ini berlaku selama ${expiresMinutes} menit dan hanya dapat digunakan satu kali.`,
    'Jangan bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku dari Titik Terampil.',
    '',
    'Jika Anda tidak merasa melakukan percobaan masuk ini, abaikan email ini dan segera ganti kata sandi Anda.',
    '',
    'Salam hangat,',
    'Tim Keamanan Titik Terampil',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kode Verifikasi Titik Terampil</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#16332f;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f2f6f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d9ebe7;box-shadow:0 8px 24px rgba(22,51,47,0.08);">
          <!-- Header Banner -->
          <tr>
            <td style="background:linear-gradient(135deg,#16332f 0%,#087f76 65%,#25b5a9 100%);padding:28px 32px;text-align:left;">
              <div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">
                titik<span style="color:#9ff3ea;">terampil.</span>
              </div>
              <div style="margin-top:6px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#d6f5f1;font-weight:600;">
                Verifikasi Keamanan 2 Langkah
              </div>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:32px 32px 24px 32px;">
              <p style="margin:0 0 12px 0;font-size:16px;font-weight:700;color:#16332f;">
                Halo, ${safeName}
              </p>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#47635f;">
                Masukkan kode verifikasi berikut pada halaman masuk <strong>Titik Terampil</strong> untuk melanjutkan ke ruang belajar Anda:
              </p>

              <!-- OTP Code Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px 0;">
                <tr>
                  <td align="center" style="background-color:#eaf8f5;border:2px dashed #25b5a9;border-radius:12px;padding:22px 16px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#087f76;margin-bottom:8px;">
                      Kode Verifikasi 6 Digit
                    </div>
                    <div style="font-family:'Courier New',Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:6px;color:#16332f;">
                      ${spacedCode}
                    </div>
                    <div style="margin-top:10px;display:inline-block;background-color:#ffffff;border:1px solid #bfe6e0;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600;color:#087f76;">
                      Berlaku ${expiresMinutes} menit &middot; Sekali pakai
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Warning -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#fff8eb;border-left:4px solid #d97706;border-radius:6px;">
                <tr>
                  <td style="padding:12px 14px;font-size:12.5px;line-height:1.55;color:#78420c;">
                    <strong>Demi keamanan akun Anda:</strong> jangan pernah membagikan kode ini kepada siapa pun. Jika Anda tidak merasa mencoba masuk, abaikan email ini dan segera ubah kata sandi akun Anda.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fbfa;border-top:1px solid #e4efed;padding:18px 32px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#6c8682;">
                Email ini dikirim secara otomatis oleh sistem keamanan <strong>Titik Terampil</strong>.
              </p>
              <p style="margin:4px 0 0 0;font-size:11px;color:#8fa6a2;">
                Bimbingan Belajar &amp; Platform Try Out CBT
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
