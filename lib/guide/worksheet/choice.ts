import type { Experiment, Frame, Plan } from '../contracts'

export type Choice = {
  frame: Frame
  notes: string[]
  ask?: string
  move: string
  rationale: string
  alternative: string
  objection: string
  reverseIf: string
  test: Experiment | null
  draft: Plan['draft']
  permission?: string
  verdict?: 'change' | 'continue' | 'stop' | 'inconclusive'
  changed?: string
  stillOpen?: string
}
