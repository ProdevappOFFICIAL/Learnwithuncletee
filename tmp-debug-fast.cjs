const { io } = require('socket.io-client');
const API = 'http://localhost:4000/api';
const SOCKET = 'http://localhost:4000/uncleteepedia';
const ADMIN = { user_email: 'utp-smoke-admin@example.test', user_password: 'SmokeTest#2026' };
const STUDENT = { user_email: 'utp-smoke-student@example.test', user_password: 'SmokeTest#2026' };

async function api(path, options = {}) {
  const r = await fetch(`${API}${path}`, {
    method: options.method ?? 'GET',
    headers: { 'content-type': 'application/json', ...(options.token ? { authorization: `Bearer ${options.token}` } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${path} ${r.status}: ${j.message}`);
  return j;
}
async function login(creds, scope) {
  return (await api(`/auth/login/${scope}`, { method: 'POST', body: { ...creds, deviceId: `dbg-${scope}-${Date.now()}` } })).data.accessToken;
}
const connect = (token) => new Promise((resolve, reject) => {
  const s = io(SOCKET, { transports: ['websocket'], auth: token ? { token } : {}, reconnection: false });
  s.on('connect', () => resolve(s)); s.on('connect_error', reject);
});
const join = (s, id) => new Promise((resolve, reject) => s.emit('join', { sessionId: id }, (r) => r?.ok ? resolve(r) : reject(new Error(r?.message))));
const command = (s, event, payload = {}) => new Promise((resolve, reject) => s.emit(event, { ...payload, requestId: `dbg-${Date.now()}` }, (r) => r?.ok ? resolve(r) : reject(new Error(r?.message))));

(async () => {
  const adminToken = await login(ADMIN, 'admin');
  const studentToken = await login(STUDENT, 'student');
  const comp = (await api('/uncleteepedia/competitions', { method: 'POST', token: adminToken, body: {
    title: `Debug Fast ${Date.now()}`, format: 'SIXTY_SECONDS', gameplayMode: 'SHARED_LIVE',
    eligibilityLevel: 'ALL', overallDurationSeconds: 120, pointsPerCorrect: 10,
    shuffleQuestions: false, shuffleOptions: false, settings: { autoAdvance: true },
  } })).data;
  await api(`/uncleteepedia/competitions/${comp.id}/questions`, { method: 'POST', token: adminToken, body: { questions: [
    { question: 'D1', options: ['A','B'], correctOption: 0 },
    { question: 'D2', options: ['A','B'], correctOption: 0 },
  ] } });
  const session = (await api(`/uncleteepedia/competitions/${comp.id}/sessions`, { method: 'POST', token: adminToken, body: {} })).data;
  const joined = await api('/uncleteepedia/join', { method: 'POST', token: studentToken, body: { code: comp.joinCode } });
  console.log('join', JSON.stringify({ sessionId: joined.data.sessionId, participant: joined.data.participant?.id }));
  const hostSocket = await connect(adminToken);
  await join(hostSocket, session.id);
  await command(hostSocket, 'host:start');
  const state = await api(`/uncleteepedia/sessions/${session.id}/player-state`, { token: studentToken });
  console.log('player-state', JSON.stringify({
    status: state.data.session?.status,
    mode: state.data.competition?.gameplayMode,
    attempt: state.data.attempt,
    question: state.data.question,
    currentRound: state.data.currentRound,
  }, null, 2));
  const player = await connect(studentToken);
  const joinedSocket = await join(player, session.id);
  console.log('socket-role', joinedSocket.role, 'state question', joinedSocket.state?.question?.id, 'attempt', joinedSocket.state?.attempt?.id);
  player.disconnect();
  await api(`/uncleteepedia/competitions/${comp.id}`, { method: 'DELETE', token: adminToken });
})().catch((e) => { console.error(e); process.exitCode = 1; });
