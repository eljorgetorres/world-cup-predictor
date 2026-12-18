import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { buildMatchupTable, getSlotProbs, runSimulation } from './src/utils/simulation.js'

const INITIAL_SIM_ID = '\0virtual:initial-sim'

function initialSimulationPlugin() {
  let moduleSource

  function createModuleSource() {
    const allProbs = {
      elo: runSimulation(60000, 'elo'),
      poisson: runSimulation(60000, 'poisson'),
      hybrid: runSimulation(60000, 'hybrid'),
    }
    const slotProbs = getSlotProbs(40000)
    const matchupTables = {
      elo: buildMatchupTable('elo'),
      poisson: buildMatchupTable('poisson'),
      hybrid: buildMatchupTable('hybrid'),
    }

    return [
      `export const allProbs = ${JSON.stringify(allProbs)};`,
      `export const slotProbs = ${JSON.stringify(slotProbs)};`,
      `export const matchupTables = ${JSON.stringify(matchupTables)};`,
    ].join('\n')
  }

  return {
    name: 'initial-simulation',
    buildStart() {
      moduleSource ??= createModuleSource()
    },
    resolveId(id) {
      if (id === 'virtual:initial-sim') return INITIAL_SIM_ID
    },
    load(id) {
      if (id !== INITIAL_SIM_ID) return

      moduleSource ??= createModuleSource()
      return moduleSource
    },
  }
}

export default defineConfig({
  plugins: [react(), initialSimulationPlugin()],
})
