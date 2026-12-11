const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const money = (kobo: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 }).format((kobo ?? 0) / 100);

export const printPaymentReceipt = (payment: any, student?: any) => {
  const admission = student?.student?.studentCode ?? payment?.student?.student?.studentCode ?? '';
  const studentName = student?.user_name ?? payment?.student?.user_name ?? '';
  const className =
    payment?.className ??
    student?.student?.className ??
    payment?.student?.student?.className ??
    student?.class?.name ??
    '';
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) {
    window.alert('Allow pop-ups to print the receipt.');
    return;
  }
  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeHtml(payment.receiptNo)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; margin: 0; padding: 32px; color: #14261c; }
    .sheet { max-width: 720px; margin: 0 auto; border: 1px solid #d7e1da; padding: 32px; }
    .head { display: flex; justify-content: space-between; gap: 24px; border-bottom: 2px solid #0b6b3a; padding-bottom: 18px; }
    h1 { margin: 0; font-size: 24px; color: #0b6b3a; }
    .muted { color: #5f6f65; font-size: 13px; }
    .badge { display: inline-block; padding: 6px 10px; border-radius: 999px; background: #e8f5ee; color: #0b6b3a; font-size: 12px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th, td { text-align: left; padding: 11px 8px; border-bottom: 1px solid #e3ebe6; font-size: 14px; vertical-align: top; }
    th { color: #5f6f65; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
    .amount { font-size: 28px; font-weight: 800; color: #0b6b3a; margin-top: 8px; }
    .footer { margin-top: 30px; display: flex; justify-content: space-between; gap: 24px; font-size: 12px; color: #5f6f65; }
    .sign { margin-top: 44px; border-top: 1px solid #9fb0a6; padding-top: 8px; width: 220px; }
    @media print { body { padding: 0; } .sheet { border: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <h1>Learnwithuncletee</h1>
        <div class="muted">Official school payment receipt</div>
      </div>
      <div style="text-align:right">
        <span class="badge">${escapeHtml(payment.status)}</span>
        <div class="muted" style="margin-top:8px">${escapeHtml(payment.receiptNo)}</div>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;gap:24px;margin-top:22px">
      <div>
        <div class="muted">Received from</div>
        <strong>${escapeHtml(studentName)}</strong><br />
        <span class="muted">${escapeHtml(admission)} · ${escapeHtml(className)}</span>
      </div>
      <div style="text-align:right">
        <div class="muted">Payment date</div>
        <strong>${new Date(payment.paidAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
      </div>
    </div>
    <div class="amount">${money(payment.amountKobo)}</div>
    <table>
      <tbody>
        <tr><th>Payment category</th><td>${escapeHtml(String(payment.category).replaceAll('_', ' '))}</td></tr>
        <tr><th>Payment method</th><td>${escapeHtml(payment.method)}</td></tr>
        <tr><th>Transaction reference</th><td>${escapeHtml(payment.transactionId)}</td></tr>
        <tr><th>Description</th><td>${escapeHtml(payment.description ?? '—')}</td></tr>
        <tr><th>Session / term</th><td>${escapeHtml(payment.session)} · ${escapeHtml(payment.term)}</td></tr>
      </tbody>
    </table>
    <div class="footer">
      <div>
        <div>Issued by the school bursary.</div>
        <div>Keep this receipt for your records.</div>
      </div>
      <div class="sign">Authorised signature</div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:20px">
    <button onclick="window.print()" style="padding:10px 18px;border:0;border-radius:6px;background:#0b6b3a;color:#fff;font-weight:700;cursor:pointer">Print receipt</button>
  </div>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
  win.document.close();
};
