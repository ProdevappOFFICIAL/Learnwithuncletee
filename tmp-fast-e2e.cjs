const { io } = require('socket.io-client');

const API = 'http://localhost:4000/api';
const SOCKET = 'http://localhost:4000/uncleteepedia';
const ADMIN = { user_email: 'utp-smoke-admin@example.test', user_password: 'SmokeTest#2026' };
const STUDENT = { user_email: 'utp-smoke-student@example.test', user_password: 'SmokeTest#2026' };

const ok = (message) => console.log(`  ✓ ${message}`);
const assert = (condition, message) => {
  if (!condition) throw new Error(`ASSERT FAILED: ${message}`);
  ok(message);
};

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${path} ${response.status}: ${json.message ?? ''}`);
  return json;
}

const connect = (token) =>
  new Promise((resolve, reject) => {
    const socket = io(SOCKET, { transports: ['websocket'], auth: token ? { token } : {}, reconnection: false });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });

const join = (socket, sessionId) =>
  new Promise((resolve, reject) => {
    socket.emit('join', { sessionId }, (res) => (res?.ok ? resolve(res) : reject(new Error(res?.message))));
  });

const command = (socket, event, payload = {}) =>
  new Promise((resolve, reject) => {
    socket.emit(event, { ...payload, requestId: `${event}-${Date.now()}` }, (res) =>
      res?.ok ? resolve(res) : reject(new Error(res?.message)),
    );
  });

const answer = (socket, state, optionIndex = 0) =>
  new Promise((resolve, reject) => {
    const started = performance.now();
    socket.emit(
      'player:answer',
      {
        attemptId: state.attempt.id,
        roundId: state.currentRound?.id,
        questionId: state.question.id,
        optionIndex,
        clientRequestId: `fast-${Date.now()}-${Math.random()}`,
      },
      (res) => {
        if (!res?.ok) reject(new Error(res?.message));
        else resolve({ ...res, elapsedMs: performance.now() - started });
      },
    );
  });

const waitState = (socket, predicate, label, timeout = 8000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('session:state', handler);
      reject(new Error(`timeout: ${label}`));
    }, timeout);
    const handler = (envelope) => {
      if (predicate(envelope.state)) {
        clearTimeout(timer);
        socket.off('session:state', handler);
        resolve(envelope.state);
      }
    };
    socket.on('session:state', handler);
  });

async function login(credentials, scope, deviceId) {
  const res = await api(`/auth/login/${scope}`, {
    method: 'POST',
    body: { ...credentials, deviceId, deviceName: 'Fast E2E' },
  });
  return res.data.accessToken;
}

async function setup(adminToken, studentToken, overrides = {}) {
  const competition = (
    await api('/uncleteepedia/competitions', {
      method: 'POST',
      token: adminToken,
      body: {
        title: `Fast ${Date.now()}`,
        format: 'SIXTY_SECONDS',
        gameplayMode: 'SHARED_LIVE',
        eligibilityLevel: 'ALL',
        overallDurationSeconds: 180,
        pointsPerCorrect: 10,
        shuffleQuestions: false,
        shuffleOptions: false,
        settings: { autoAdvance: true, autoAdvanceDelaySeconds: 1 },
        ...overrides,
      },
    })
  ).data;
  await api(`/uncleteepedia/competitions/${competition.id}/questions`, {
    method: 'POST',
    token: adminToken,
    body: {
      questions: [
        { question: 'Fast Q1', options: ['Right', 'Wrong'], correctOption: 0 },
        { question: 'Fast Q2', options: ['Right', 'Wrong'], correctOption: 0 },
        { question: 'Fast Q3', options: ['Right', 'Wrong'], correctOption: 0 },
      ],
    },
  });
  const session = (
    await api(`/uncleteepedia/competitions/${competition.id}/sessions`, {
      method: 'POST',
      token: adminToken,
      body: {},
    })
  ).data;
  await api('/uncleteepedia/join', {
    method: 'POST',
    token: studentToken,
    body: { code: competition.joinCode },
  });
  return { competition, session };
}

async function main() {
  const adminToken = await login(ADMIN, 'admin', 'fast-admin');
  const studentToken = await login(STUDENT, 'student', 'fast-student');

  console.log('\nShared Live — independent instant rapid-fire');
  const shared = await setup(adminToken, studentToken);
  const host = await connect(adminToken);
  const player = await connect(studentToken);
  const viewer = await connect(null);
  await join(host, shared.session.id);
  await join(player, shared.session.id);
  await join(viewer, shared.session.id);
  await command(host, 'host:start');
  let state = await waitState(player, (s) => s?.question?.id && s?.session?.status === 'LIVE', 'shared q1');
  assert(state.question.correctOption === undefined, 'shared player question hides the answer key');

  const q1Id = state.question.id;
  const first = await answer(player, state, 0);
  assert(first.result.state, 'answer acknowledgement returns the next state directly');
  assert(first.elapsedMs < 2500, `answer-to-next state was ${Math.round(first.elapsedMs)}ms`);
  assert(first.result.state.question.id !== q1Id, 'shared player advanced to the next question instantly');
  assert(first.result.state.question.correctOption === undefined, 'next question still hides the answer key');
  assert(first.result.isCorrect === undefined, 'answer acknowledgement exposes no correctness');
  state = first.result.state;

  const second = await answer(player, state, 0);
  assert(second.result.state.question.id !== state.question.id, 'second answer advanced again');
  state = second.result.state;
  const third = await answer(player, state, 0);
  assert(
    third.result.state.attempt.status === 'SUBMITTED',
    'finished attempt is returned without waiting for the host',
  );

  const hostState = await api(`/uncleteepedia/sessions/${shared.session.id}/state`, { token: adminToken });
  assert(hostState.data.currentRound === null, 'shared live has no shared current round');
  const hostPlayer = hostState.data.participants.find((p) => p.attemptStatus === 'SUBMITTED');
  assert(hostPlayer, 'host sees the contestant finished independently');
  await command(host, 'host:end');
  host.disconnect();
  player.disconnect();
  viewer.disconnect();

  console.log('\nHot Seat — answer acknowledgement advances the round');
  const hot = await setup(adminToken, studentToken, {
    gameplayMode: 'HOT_SEAT',
    title: `Fast Hot ${Date.now()}`,
  });
  const hotHost = await connect(adminToken);
  const hotPlayer = await connect(studentToken);
  await join(hotHost, hot.session.id);
  await join(hotPlayer, hot.session.id);
  await command(hotHost, 'host:start');
  const hotState = await waitState(
    hotPlayer,
    (s) => s?.session?.status === 'LIVE' && s?.question?.id,
    'hot q1',
  );
  const hotFirst = await answer(hotPlayer, hotState, 0);
  assert(hotFirst.result.state.currentRound.roundNumber === 2, 'hot seat round advanced in the answer ack');
  assert(hotFirst.result.state.question.correctOption === undefined, 'hot seat next question hides the answer');
  assert(hotFirst.elapsedMs < 2500, `hot-seat advance took ${Math.round(hotFirst.elapsedMs)}ms`);
  await command(hotHost, 'host:end');
  hotHost.disconnect();
  hotPlayer.disconnect();

  console.log('\nSelf-paced — auto-next in the answer ack');
  const mcq = await setup(adminToken, studentToken, {
    format: 'MULTIPLE_CHOICE',
    gameplayMode: 'SELF_PACED',
    title: `Fast MCQ ${Date.now()}`,
  });
  await api(`/uncleteepedia/sessions/${mcq.session.id}/start`, {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  const attemptView = (
    await api(`/uncleteepedia/sessions/${mcq.session.id}/attempts`, {
      method: 'POST',
      token: studentToken,
      body: {},
    })
  ).data;
  const mcqFirst = await api(`/uncleteepedia/attempts/${attemptView.attempt.id}/answers`, {
    method: 'POST',
    token: studentToken,
    body: {
      attemptId: attemptView.attempt.id,
      questionId: attemptView.question.id,
      optionIndex: 0,
      clientRequestId: `mcq-${Date.now()}`,
    },
  });
  assert(mcqFirst.data.state.question.id !== attemptView.question.id, 'self-paced advanced without a Next call');
  assert(mcqFirst.data.isCorrect === undefined, 'self-paced answer hides correctness');
  const mcqSecond = await api(`/uncleteepedia/attempts/${attemptView.attempt.id}/answers`, {
    method: 'POST',
    token: studentToken,
    body: {
      attemptId: attemptView.attempt.id,
      questionId: mcqFirst.data.state.question.id,
      optionIndex: 0,
      clientRequestId: `mcq2-${Date.now()}`,
    },
  });
  assert(mcqSecond.data.state.attempt.status === 'SUBMITTED', 'last self-paced answer submitted automatically');
  await api(`/uncleteepedia/sessions/${mcq.session.id}/end`, {
    method: 'POST',
    token: adminToken,
    body: {},
  });

  for (const competition of [shared.competition, hot.competition, mcq.competition]) {
    await api(`/uncleteepedia/competitions/${competition.id}`, { method: 'DELETE', token: adminToken });
  }
  ok('fast test competitions cleaned up');
  console.log('\nFast-path checks passed.');
}

main().catch((error) => {
  console.error('\nFAST E2E FAILED:', error.message);
  process.exitCode = 1;
});
