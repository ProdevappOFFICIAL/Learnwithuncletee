import { siteLogoSrc } from '@/lib/branding';

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const money = (kobo: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 }).format(
    (kobo ?? 0) / 100,
  );

const titleCase = (value: unknown) =>
  String(value ?? '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const amountInWords = (koboValue: number): string => {
  const kobo = Math.round(Math.abs(Number(koboValue) || 0));
  const naira = Math.floor(kobo / 100);
  const koboPart = kobo % 100;
  const ones = [
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
  ];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  const underThousand = (value: number): string => {
    let n = value;
    const parts: string[] = [];
    if (n >= 100) {
      parts.push(`${ones[Math.floor(n / 100)]} hundred`);
      n %= 100;
      if (n) parts.push('and');
    }
    if (n >= 20) {
      const t = tens[Math.floor(n / 10)];
      n %= 10;
      parts.push(n ? `${t}-${ones[n]}` : t);
    } else if (n > 0) {
      parts.push(ones[n]);
    }
    return parts.join(' ');
  };

  const groupNames = ['', 'thousand', 'million', 'billion', 'trillion'];
  const wordsFor = (value: number): string => {
    if (value === 0) return 'zero';
    const groups: string[] = [];
    let n = value;
    let index = 0;
    while (n > 0 && index < groupNames.length) {
      const group = n % 1000;
      if (group) groups.unshift(`${underThousand(group)}${groupNames[index] ? ` ${groupNames[index]}` : ''}`);
      n = Math.floor(n / 1000);
      index += 1;
    }
    return groups.join(', ');
  };

  const sign = Number(koboValue) < 0 ? 'minus ' : '';
  const nairaWords = `${wordsFor(naira)} naira`;
  const koboWords = koboPart ? ` and ${underThousand(koboPart)} kobo` : '';
  return `${sign}${nairaWords}${koboWords} only`.replace(/^./, (char) => char.toUpperCase());
};

const formatDate = (value: unknown) => {
  const date = new Date(String(value ?? ''));
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatDateTime = (value: unknown) => {
  const date = new Date(String(value ?? ''));
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const buildPaymentReceiptHtml = (payment: any, student?: any) => {
  const admission =
    student?.student?.studentCode ??
    payment?.student?.student?.studentCode ??
    student?.studentCode ??
    payment?.student?.studentCode ??
    '';
  const studentName = student?.user_name ?? payment?.student?.user_name ?? payment?.studentName ?? '';
  const className =
    payment?.className ??
    student?.student?.className ??
    payment?.student?.student?.className ??
    student?.class?.name ??
    payment?.student?.class?.name ??
    '';

  const amountKobo = Number(payment?.amountKobo ?? 0);
  const isReversal = amountKobo < 0 || /^reversal$/i.test(String(payment?.status ?? ''));
  const status = String(payment?.status ?? 'RECORDED').toUpperCase();
  const statusKey = ['CONFIRMED', 'PAID'].includes(status)
    ? 'paid'
    : status === 'PENDING'
      ? 'pending'
      : ['REVERSED', 'REJECTED'].includes(status)
        ? 'reversed'
        : 'neutral';

  const logoUrl = `${window.location.origin}${siteLogoSrc()}`;
  const receiptNo = String(payment?.receiptNo ?? '—');
  const dateLong = formatDate(payment?.paidAt);
  const dateTime = formatDateTime(payment?.paidAt);
  const category = titleCase(payment?.category || 'Payment');
  const method = titleCase(payment?.method || '—');
  const session = String(payment?.session ?? '—');
  const term = String(payment?.term ?? '—');
  const reference = String(payment?.transactionId ?? '—');
  const description = String(payment?.description ?? '').trim() || '—';

  const statusNote =
    statusKey === 'pending'
      ? 'This payment has been submitted and is awaiting administrator approval. It will count toward the ledger once approved.'
      : statusKey === 'reversed' || isReversal
        ? 'This entry is a reversal or was reversed. It is shown for ledger transparency and adjusts the amount collected accordingly.'
        : 'This receipt confirms that the amount above has been recorded in the school ledger for the student named below.';

  const details: Array<[string, string]> = [
    ['Payment category', category],
    ['Payment method', method],
    ['Transaction reference', reference],
    ['Session / term', `${session} · ${term}`],
    ['Description', description],
  ];

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Receipt ${escapeHtml(receiptNo)} · Learnwithuncletee</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --green-950: #041F12;
      --green-900: #052E1A;
      --green-800: #064A2A;
      --green-700: #0B6B3A;
      --green-100: #D4F0DD;
      --green-50: #EAF7EF;
      --lime: #B7E36B;
      --lime-soft: #E7F7C8;
      --cream: #FFFDF7;
      --ink: #15221A;
      --muted: #637067;
      --line: #DDE9E1;
      --amber-bg: #FFF4DA;
      --amber-text: #8A5A00;
      --rose-bg: #FFE9E9;
      --rose-text: #9F1D1D;
      --slate-bg: #EEF2F5;
      --slate-text: #334155;
    }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: 'DM Sans', 'Segoe UI', Arial, sans-serif;
      color: var(--ink);
      background: #E8F0EA;
      padding: 26px 14px 40px;
    }
    .toolbar {
      max-width: 210mm;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 8px;
    }
    .toolbar button {
      min-height: 40px;
      border-radius: 8px;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--green-900);
      font: 700 13px 'DM Sans', sans-serif;
      padding: 0 16px;
      cursor: pointer;
    }
    .toolbar button.primary {
      background: var(--green-900);
      color: #fff;
      border-color: var(--green-900);
    }
    .toolbar button:hover { filter: brightness(1.04); }
    .paper {
      position: relative;
      width: 210mm;
      min-height: 297mm;
      max-width: 100%;
      margin: 0 auto;
      background: var(--cream);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(5, 46, 26, 0.18);
      border: 1px solid #CBDDD0;
    }
    .watermark {
      position: absolute;
      inset: 120px 0 auto 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      opacity: 0.045;
      transform: rotate(-14deg);
      font-family: 'Manrope', 'DM Sans', sans-serif;
      font-weight: 800;
      font-size: 92px;
      line-height: 0.98;
      text-align: center;
      color: var(--green-900);
      letter-spacing: -2px;
      user-select: none;
    }
    .hero {
      position: relative;
      overflow: hidden;
      background:
        radial-gradient(circle at 88% 12%, rgba(183, 227, 107, 0.24), transparent 34%),
        radial-gradient(circle at 6% 90%, rgba(11, 107, 58, 0.55), transparent 44%),
        linear-gradient(135deg, var(--green-950) 0%, var(--green-900) 55%, var(--green-800) 100%);
      color: #fff;
      padding: 30px 34px 28px;
    }
    .hero::after {
      content: '';
      position: absolute;
      right: -60px;
      bottom: -110px;
      width: 300px;
      height: 300px;
      border-radius: 50%;
      border: 34px solid rgba(183, 227, 107, 0.12);
    }
    .hero-top { position: relative; z-index: 1; display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; }
    .brand { display: flex; align-items: center; gap: 15px; min-width: 0; }
    .logo-wrap {
      position: relative;
      width: 68px;
      height: 68px;
      border-radius: 50%;
      background: #fff;
      border: 3px solid var(--lime);
      box-shadow: 0 0 0 5px rgba(183, 227, 107, 0.18), 0 10px 24px rgba(0, 0, 0, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
    }
    .logo-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .logo-fallback {
      display: none;
      width: 100%;
      height: 100%;
      align-items: center;
      justify-content: center;
      background: var(--green-50);
      color: var(--green-900);
      font: 800 22px 'Manrope', sans-serif;
    }
    .school-name { font-family: 'Manrope', 'DM Sans', sans-serif; font-weight: 800; font-size: 25px; line-height: 1.05; letter-spacing: -0.4px; }
    .school-sub { margin-top: 5px; color: rgba(255, 255, 255, 0.72); font-size: 11.5px; line-height: 1.45; max-width: 310px; }
    .receipt-mark { text-align: right; flex-shrink: 0; }
    .receipt-kicker { font-size: 10px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--lime); }
    .receipt-title { margin-top: 4px; font-family: 'Manrope', 'DM Sans', sans-serif; font-weight: 800; font-size: 20px; line-height: 1.05; }
    .receipt-no { margin-top: 8px; display: inline-flex; align-items: center; border-radius: 999px; padding: 6px 11px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.18); font: 700 11px ui-monospace, SFMono-Regular, Menlo, monospace; color: #f7fbf8; }
    .lime-strip { height: 10px; background: linear-gradient(90deg, var(--lime) 0%, #D6F29A 48%, var(--lime) 100%); }
    .body { position: relative; z-index: 1; padding: 28px 34px 34px; }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }
    .status-pill::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .status-paid { background: var(--green-50); color: var(--green-700); border: 1px solid var(--green-100); }
    .status-pending { background: var(--amber-bg); color: var(--amber-text); border: 1px solid #F3D58E; }
    .status-reversed { background: var(--rose-bg); color: var(--rose-text); border: 1px solid #F4B8B8; }
    .status-neutral { background: var(--slate-bg); color: var(--slate-text); border: 1px solid #D8E0E8; }
    .amount-card {
      display: grid;
      grid-template-columns: 1.45fr 1fr;
      gap: 22px;
      align-items: center;
      border-radius: 16px;
      padding: 22px 24px;
      background: linear-gradient(135deg, #F4FAF6 0%, #EAF7EF 100%);
      border: 1px solid var(--green-100);
      margin-bottom: 18px;
    }
    .label { font-size: 10px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: var(--muted); }
    .amount { margin-top: 6px; font-family: 'Manrope', 'DM Sans', sans-serif; font-size: 42px; font-weight: 800; letter-spacing: -1.4px; line-height: 1; color: var(--green-900); }
    .amount.negative { color: var(--rose-text); }
    .words { margin-top: 10px; font-size: 12.5px; line-height: 1.55; color: var(--muted); max-width: 430px; }
    .amount-side { display: grid; gap: 11px; justify-items: end; text-align: right; }
    .date-chip { font-size: 12px; font-weight: 700; color: var(--green-900); }
    .date-chip span { display: block; margin-top: 3px; font-size: 11px; font-weight: 500; color: var(--muted); }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
    .panel {
      border: 1px solid var(--line);
      border-radius: 14px;
      background: #fff;
      padding: 17px 18px;
    }
    .panel-title { display: flex; align-items: center; gap: 8px; font-size: 10px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; color: var(--green-700); margin-bottom: 12px; }
    .panel-title::before { content: ''; width: 18px; height: 3px; border-radius: 99px; background: var(--lime); }
    .student-name { font-family: 'Manrope', 'DM Sans', sans-serif; font-size: 20px; font-weight: 800; line-height: 1.2; color: var(--green-900); }
    .student-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 13px; }
    .mini-label { font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }
    .mini-value { margin-top: 3px; font-size: 12.5px; font-weight: 700; color: var(--ink); word-break: break-word; }
    dl { margin: 0; display: grid; gap: 9px; }
    .kv { display: flex; justify-content: space-between; gap: 14px; padding-bottom: 8px; border-bottom: 1px dashed var(--line); }
    .kv:last-child { border-bottom: 0; padding-bottom: 0; }
    .kv dt { font-size: 11px; color: var(--muted); flex-shrink: 0; }
    .kv dd { margin: 0; font-size: 11.5px; font-weight: 700; color: var(--ink); text-align: right; word-break: break-word; }
    .ledger { width: 100%; border-collapse: collapse; margin-top: 2px; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
    .ledger th { width: 32%; text-align: left; padding: 11px 14px; background: var(--green-50); color: var(--green-800); font-size: 10px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; border-bottom: 1px solid var(--line); vertical-align: top; }
    .ledger td { padding: 11px 14px; font-size: 12px; font-weight: 600; color: var(--ink); border-bottom: 1px solid var(--line); vertical-align: top; word-break: break-word; }
    .ledger tr:last-child th, .ledger tr:last-child td { border-bottom: 0; }
    .ledger tr:nth-child(even) td { background: #FCFEFC; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
    .note {
      margin-top: 16px;
      border-radius: 12px;
      padding: 12px 14px;
      background: var(--green-50);
      border-left: 4px solid var(--lime);
      font-size: 11px;
      line-height: 1.6;
      color: var(--green-800);
    }
    .note.warning { background: var(--amber-bg); border-left-color: #E3A82B; color: var(--amber-text); }
    .note.danger { background: var(--rose-bg); border-left-color: #D9534F; color: var(--rose-text); }
    .footer {
      margin-top: 26px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      align-items: end;
    }
    .signature { border-top: 1.5px solid #A9B8AE; padding-top: 8px; max-width: 220px; }
    .signature strong { display: block; font-size: 11.5px; color: var(--ink); }
    .signature span { display: block; margin-top: 2px; font-size: 10px; color: var(--muted); }
    .issued { text-align: right; font-size: 10.5px; line-height: 1.65; color: var(--muted); }
    .issued strong { color: var(--green-900); }
    .contact-line { margin-top: 20px; padding-top: 12px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; font-size: 9.5px; font-weight: 600; letter-spacing: 0.02em; color: var(--muted); }
    @media (max-width: 760px) {
      body { padding: 12px 8px 24px; }
      .paper { border-radius: 12px; }
      .hero { padding: 22px 20px; }
      .hero-top { flex-direction: column; }
      .receipt-mark { text-align: left; }
      .body { padding: 20px; }
      .amount-card, .info-grid, .footer { grid-template-columns: 1fr; }
      .amount-side { justify-items: start; text-align: left; }
      .amount { font-size: 34px; }
      .issued { text-align: left; }
    }
    @media print {
      @page { size: A4; margin: 0; }
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { width: 210mm; max-width: none; min-height: 297mm; border: 0; border-radius: 0; box-shadow: none; margin: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <button type="button" onclick="window.close()">Close</button>
    <button type="button" class="primary" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <article class="paper">
    <div class="watermark" aria-hidden="true">LEARN<br />WITH<br />UNCLE TEE</div>
    <header class="hero">
      <div class="hero-top">
        <div class="brand">
          <div class="logo-wrap">
            <img src="${escapeHtml(logoUrl)}" alt="Learnwithuncletee logo" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <span class="logo-fallback">LT</span>
          </div>
          <div>
            <div class="school-name">Learnwithuncletee</div>
            <div class="school-sub">Uncle Tee Schools and Colleges Ltd. · Lubricating the wheel of education</div>
          </div>
        </div>
        <div class="receipt-mark">
          <div class="receipt-kicker">Official School Receipt</div>
          <div class="receipt-title">${isReversal ? 'Reversal Entry' : 'Payment Receipt'}</div>
          <div class="receipt-no">${escapeHtml(receiptNo)}</div>
        </div>
      </div>
    </header>
    <div class="lime-strip"></div>

    <div class="body">
      <div class="amount-card">
        <div>
          <div class="label">${statusKey === 'pending' ? 'Amount submitted' : isReversal ? 'Reversal amount' : 'Amount received'}</div>
          <div class="amount ${amountKobo < 0 ? 'negative' : ''}">${escapeHtml(money(amountKobo))}</div>
          <div class="words">${escapeHtml(amountInWords(amountKobo))}</div>
        </div>
        <div class="amount-side">
          <span class="status-pill status-${statusKey}">${escapeHtml(status)}</span>
          <div class="date-chip">${escapeHtml(dateLong)}<span>${escapeHtml(dateTime)}</span></div>
        </div>
      </div>

      <div class="info-grid">
        <section class="panel">
          <div class="panel-title">Student</div>
          <div class="student-name">${escapeHtml(studentName || 'Student')}</div>
          <div class="student-meta">
            <div>
              <div class="mini-label">Admission No.</div>
              <div class="mini-value mono">${escapeHtml(admission || '—')}</div>
            </div>
            <div>
              <div class="mini-label">Class</div>
              <div class="mini-value">${escapeHtml(className || '—')}</div>
            </div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-title">Receipt summary</div>
          <dl>
            <div class="kv"><dt>Receipt number</dt><dd class="mono">${escapeHtml(receiptNo)}</dd></div>
            <div class="kv"><dt>Payment date</dt><dd>${escapeHtml(dateLong)}</dd></div>
            <div class="kv"><dt>Session / term</dt><dd>${escapeHtml(session)} · ${escapeHtml(term)}</dd></div>
            <div class="kv"><dt>Entry type</dt><dd>${isReversal ? 'Reversal / adjustment' : 'Payment'}</dd></div>
          </dl>
        </section>
      </div>

      <table class="ledger">
        <tbody>
          ${details
            .map(
              ([label, value]) =>
                `<tr><th>${escapeHtml(label)}</th><td class="${label === 'Transaction reference' ? 'mono' : ''}">${escapeHtml(value)}</td></tr>`,
            )
            .join('')}
        </tbody>
      </table>

      <p class="note ${statusKey === 'pending' ? 'warning' : statusKey === 'reversed' || isReversal ? 'danger' : ''}">${escapeHtml(statusNote)}</p>

      <footer class="footer">
        <div class="signature">
          <strong>Authorised Signature</strong>
          <span>School Bursar · Learnwithuncletee</span>
        </div>
        <div class="issued">
          <strong>Issued by the School Bursary</strong><br />
          Keep this receipt for your records.<br />
          Verify with receipt no. <span class="mono">${escapeHtml(receiptNo)}</span>
        </div>
      </footer>

      <div class="contact-line">
        <span>Uncle Tee Secondary School Ondo, Valentino Ondo City</span>
        <span>info@learnwithuncletee.org · +234 703 933 4594</span>
        <span>Facebook: LearnWithUncleTee · YouTube: LearnWithUncletee</span>
      </div>
    </div>
  </article>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { try { window.print(); } catch (e) {} }, 320);
    });
  </script>
</body>
</html>`;
};

export const printPaymentReceipt = (payment: any, student?: any) => {
  const win = window.open('', '_blank', 'width=900,height=980');
  if (!win) {
    window.alert('Allow pop-ups to print the receipt.');
    return;
  }
  win.document.open();
  win.document.write(buildPaymentReceiptHtml(payment, student));
  win.document.close();
};
