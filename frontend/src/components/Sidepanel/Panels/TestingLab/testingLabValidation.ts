import { closureWithPredicate } from '@automatarium/simulation/src/closureWithPredicate'
import type { ProjectGraph } from 'frontend/src/types/ProjectTypes'

export const getTestingLabValidation = (graph: ProjectGraph) => {
  const initial = graph.states.find(state => state.id === graph.initialState)
  const noInitialState = !initial
  const noFinalState = !graph.states.some(state => state.isFinal)
  // The initial state can itself be final, even if it has no transitions (#359).
  const pathToFinal = !noInitialState && !noFinalState && (
    initial.isFinal || Array.from(closureWithPredicate(graph, graph.initialState, () => true))
      .some(({ state }) => graph.states.find(s => s.id === state)?.isFinal)
  )

  // A Turing machine may halt at a non-final state after changing its tape.
  // Keep the warnings, but allow execution when it has a valid initial state.
  const automataIsInvalid = noInitialState ||
    (graph.projectType !== 'TM' && (noFinalState || !pathToFinal))

  return { noInitialState, noFinalState, pathToFinal, automataIsInvalid }
}
