import { geometry } from './labs/geometry.ts'
import { algebra } from './labs/algebra.ts'
import { calculus } from './labs/calculus.ts'
import type { Lab } from './math.ts'
import type { State } from './panels.ts'
import type { Size } from './plot.ts'

export function diagram(lab: Lab, s: State, view: Size) {
  switch (lab) {
    case 'geometry':
      return geometry(view, s.a, s.b, s.rearranging, s.progress)
    case 'algebra':
      return algebra(view, s.matrix)
    case 'calculus':
      return calculus(view, s.x, s.h, s.curve)
  }
}
