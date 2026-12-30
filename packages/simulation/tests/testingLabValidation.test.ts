import { getTestingLabValidation } from 'frontend/src/components/Sidepanel/Panels/TestingLab/testingLabValidation'
import type { FSAProjectGraph, PDAProjectGraph, ProjectGraph, TMProjectGraph } from 'frontend/src/types/ProjectTypes'
import type { Preferences } from 'frontend/src/stores/usePreferencesStore'
import { simulateTM } from '../src/simulateTM'

const state = (id: number, isFinal = false) => ({ id, isFinal, x: id * 20, y: 0 })
const tm: TMProjectGraph = {
  projectType: 'TM',
  initialState: 0,
  states: [state(0), state(1)],
  transitions: [{ id: 0, from: 0, to: 1, read: 'A', write: 'B', direction: 'R' }]
}

const fsa: FSAProjectGraph = {
  projectType: 'FSA',
  initialState: 0,
  states: tm.states,
  transitions: [{ id: 0, from: 0, to: 1, read: 'A' }]
}

const pda: PDAProjectGraph = {
  projectType: 'PDA',
  initialState: 0,
  states: tm.states,
  transitions: [{ id: 0, from: 0, to: 1, read: 'A', push: '', pop: '' }]
}

const disconnected = <G extends ProjectGraph>(graph: G): G =>
  ({ ...graph, states: [...graph.states, state(2, true)] })

const reachable = <G extends ProjectGraph>(graph: G): G =>
  ({ ...graph, states: [state(0), state(1, true)] })

const preferences: Preferences = {
  theme: 'system', color: 'red', showGrid: true,
  ctrlZoom: true, pauseTM: true, language: 'en'
}

describe('Testing Lab execution validation', () => {
  test.each([null, 99])('a TM without an existing initial state (%s) cannot execute', initialState => {
    expect(getTestingLabValidation({ ...tm, initialState })).toMatchObject({
      noInitialState: true, automataIsInvalid: true
    })
  })

  test('a TM without final states can execute but still shows the warning', () => {
    expect(getTestingLabValidation(tm)).toEqual({
      noInitialState: false, noFinalState: true, pathToFinal: false, automataIsInvalid: false
    })
  })

  test('an unreachable final state warns without disabling TM execution', () => {
    expect(getTestingLabValidation(disconnected(tm))).toEqual({
      noInitialState: false, noFinalState: false, pathToFinal: false, automataIsInvalid: false
    })
  })

  test.each([true, false])('a non-final TM transition changes the tape and rejects (pauseTM=%s)', pauseTM => {
    for (const graph of [tm, disconnected(tm)]) {
      expect(getTestingLabValidation(graph).automataIsInvalid).toBe(false)
      const result = simulateTM(graph, 'A', { ...preferences, pauseTM })
      expect(result.accepted).toBe(false)
      expect(result.tape).toEqual({ pointer: 1, trace: ['B'] })
      expect(result.trace.map(({ to }) => to)).toEqual([0, 1])
    }
  })

  test('a TM with a reachable final state still accepts normally', () => {
    expect(getTestingLabValidation(reachable(tm)).automataIsInvalid).toBe(false)
    expect(simulateTM(reachable(tm), 'A', preferences).accepted).toBe(true)
  })

  test.each([fsa, pda])('FSA/PDA validation still requires both valid endpoints and a path', graph => {
    expect(getTestingLabValidation({ ...graph, initialState: null }).automataIsInvalid).toBe(true)
    expect(getTestingLabValidation(graph).automataIsInvalid).toBe(true)
    expect(getTestingLabValidation(disconnected(graph)).automataIsInvalid).toBe(true)
    expect(getTestingLabValidation(reachable(graph)).automataIsInvalid).toBe(false)
  })

  test.each([tm, fsa, pda])('an initial and final state with no transitions is valid', graph => {
    const oneState = { ...graph, states: [state(0, true)], transitions: [] }
    expect(getTestingLabValidation(oneState)).toEqual({
      noInitialState: false, noFinalState: false, pathToFinal: true, automataIsInvalid: false
    })
  })
})
