const API = 'http://localhost:4000/api';
const ADMIN = { user_email: 'utp-smoke-admin@example.test', user_password: 'SmokeTest#2026' };
const STUDENT = { user_email: 'utp-smoke-student@example.test', user_password: 'SmokeTest#2026' };
const ok = (m) => console.log(`  ✓ ${m}`);
const assert = (c, m) => { if (!c) throw new Error(m); ok(m); };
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
const login = async (creds, scope) => (await api(`/auth/login/${scope}`, { method: 'POST', body: { ...creds, deviceId: `rest-${scope}-${Date.now()}` } })).data.accessToken;
async function create(adminToken, studentToken, body) {
  const comp = (await api('/uncleteepedia/competitions', { method: 'POST', token: adminToken, body: {
    format: 'SIXTY_SECONDS', gameplayMode: 'SHARED_LIVE', eligibilityLevel: 'ALL',
    overallDurationSeconds: 120, shuffleQuestions: false, shuffleOptions: false,
    settings: { autoAdvance: true }, ...body,
  } })).data;
  await api(`/uncleteepedia/competitions/${comp.id}/questions`, { method: 'POST', token: adminToken, body: { questions: [
    { question: 'R1', options: ['A','B'], correctOption: 0 },
    { question: 'R2', options: ['A','B'], correctOption: 0 },
  ] } });
  const session = (await api(`/uncleteepedia/competitions/${comp.id}/sessions`, { method: 'POST', token: adminToken, body: {} })).data;
  await api('/uncleteepedia/join', { method: 'POST', token: studentToken, body: { code: comp.joinCode } });
  await api(`/uncleteepedia/sessions/${session.id}/start`, { method: 'POST', token: adminToken, body: {} });
  return { comp, session };
}
(async () => {
  const adminToken = await login(ADMIN, 'admin');
  const studentToken = await login(STUDENT, 'student');
  console.log('\nShared rapid-fire REST');
  const shared = await create(adminToken, studentToken);
  const state = (await api(`/uncleteepedia/sessions/${shared.session.id}/player-state`, { token: studentToken })).data;
  assert(state.question?.id, 'shared player receives first question');
  const started = performance.now();
  const answered = await api(`/uncleteepedia/attempts/${state.attempt.id}/answers`, { method: 'POST', token: studentToken, body: {
    attemptId: state.attempt.id, questionId: state.question.id, optionIndex: 0, clientRequestId: `rest-${Date.now()}`,
  } });
  const elapsed = performance.now() - started;
  assert(answered.data.state?.question?.id !== state.question.id, 'answer response contains next question');
  assert(answered.data.isCorrect === undefined, 'answer response hides correctness');
  console.log(`  ✓ round trip ${Math.round(elapsed)}ms`);
  await api(`/uncleteepedia/sessions/${shared.session.id}/end`, { method: 'POST', token: adminToken, body: {} });

  console.log('\nHot Seat REST');
  const hot = await create(adminToken, studentToken, { gameplayMode: 'HOT_SEAT', title: `REST Hot ${Date.now()}` });
  const hotState = (await api(`/uncleteepedia/sessions/${hot.session.id}/player-state`, { token: studentToken })).data;
  const hotAnswer = await api(`/uncleteepedia/attempts/${hotState.attempt.id}/answers`, { method: 'POST', token: studentToken, body: {
    attemptId: hotState.attempt.id, roundId: hotState.currentRound.id, questionId: hotState.question.id,
    optionIndex: 0, clientRequestId: `hot-${Date.now()}`,
  } });
  assert(hotAnswer.data.state.currentRound?.roundNumber === 2, 'hot seat answer response opens round 2');
  assert(hotAnswer.data.state.question.correctOption === undefined, 'hot seat next question hides answer');
  await api(`/uncleteepedia/sessions/${hot.session.id}/end`, { method: 'POST', token: adminToken, body: {} });

  for (const c of [shared.comp, hot.comp]) {
    await api(`/uncleteepedia/competitions/${c.id}`, { method: 'DELETE', token: adminToken });
  }
  ok('cleanup complete');
})().catch((e) => { console.error('\nFAST REST FAILED:', e.message); process.exitCode = 1; });
