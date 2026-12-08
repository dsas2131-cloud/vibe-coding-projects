import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PHASE, addRep, canAddRep, createSession, finish, groupNumber, isFinished,
  pause, resolveBoundary, resume, statusFor, tick,
} from '../src/training/session.js';

test('reps are truncated to the remaining slots of the current group', () => {
  let state = createSession();
  state = addRep(state, { reps: 5, target: 10 }, 3);
  assert.equal(state.count, 3);
  assert.equal(state.pendingBoundary, null);
  state = addRep(state, { reps: 5, target: 10 }, 4);
  assert.equal(state.count, 5, 'two hands in one frame must not overfill the group');
  assert.equal(state.pendingBoundary, 5);
  assert.equal(addRep(state, { reps: 5, target: 10 }, 1), state, 'no credit while a boundary is pending');
});

test('group boundary waits for animation then enters rest or finishes', () => {
  let state = { ...createSession(), count: 5, pendingBoundary: 5 };
  const resting = resolveBoundary(state, { target: 10, rest: 60 });
  assert.equal(resting.phase, PHASE.REST);
  assert.equal(resting.restLeft, 60);
  assert.equal(addRep(resting, { reps: 5, target: 10 }, 1).count, 5, 'rest blocks counting');
  state = resting;
  for (let i = 0; i < 60; i++) state = tick(state);
  assert.equal(state.restLeft, 0);
  assert.equal(state.phase, PHASE.ACTIVE);
  assert.equal(state.seconds, 60);

  let last = addRep({ ...createSession(), count: 9 }, { reps: 5, target: 10 }, 2);
  assert.equal(last.count, 10);
  assert.equal(last.pendingBoundary, 10);
  const done = resolveBoundary(last, { target: 10, rest: 60 });
  assert.equal(done.phase, PHASE.FINISHED);
  assert.equal(done.ended, true);
  assert.equal(isFinished(done), true);
});

test('pause excludes time and resumes into a pending rest', () => {
  let state = pause({ ...createSession(), count: 5, phase: PHASE.REST, restLeft: 20 });
  assert.equal(state.phase, PHASE.PAUSED);
  const before = state.seconds;
  state = tick(state);
  assert.equal(state.seconds, before);
  assert.equal(canAddRep(state), false);
  state = resume(state);
  assert.equal(state.phase, PHASE.REST);
  assert.equal(state.restLeft, 20);
  state = pause(state);
  assert.equal(resume(state).phase, PHASE.REST);
});

test('ending manually is idempotent and keeps the count for saving', () => {
  let state = { ...createSession(), count: 4 };
  state = finish(state);
  assert.equal(state.phase, PHASE.FINISHED);
  assert.equal(state.count, 4);
  assert.equal(finish(state), state);
  assert.equal(isFinished(state), true);
});

test('status and group labels match saved records', () => {
  assert.equal(statusFor(10, 10), '已完成');
  assert.equal(statusFor(9, 10), '部分完成');
  assert.equal(statusFor(0, 10), '提前结束');
  assert.equal(groupNumber({ count: 0 }, { reps: 5, sets: 3 }), 1);
  assert.equal(groupNumber({ count: 5 }, { reps: 5, sets: 3 }), 2);
  assert.equal(groupNumber({ count: 15 }, { reps: 5, sets: 3 }), 3);
  assert.equal(groupNumber({ count: 9 }, { reps: 1, sets: 8 }), 8);
});

test('hidden pages cannot accept new repetitions', () => {
  assert.equal(canAddRep(createSession(), true), false);
  assert.equal(canAddRep(createSession(), false), true);
});
