import { curves, snap, type Curve, type Lab } from './math.ts'
import { initial, limits, type State } from './panels.ts'

export type Experiment = { lab: Lab; state: State }

// These fragments work across origins. Never include the page address, other
// experiments, practice answers or browser settings in the portable code.
export function experimentCode(lab: Lab, s: State) {
  const parts: (string | number)[] = ['#mp1', lab]
  if (lab === 'geometry') {
    parts.push(s.a, s.b)
    if (s.rearranging) parts.push('puzzle', s.progress)
    else parts.push('squares')
  } else if (lab === 'algebra') parts.push(...s.matrix)
  else parts.push(s.curve, s.x, s.h)
  return parts.join('/')
}

function readNumber(raw: string, key: keyof typeof limits) {
  if (!/^-?\d(?:\.\d{1,2})?$/.test(raw)) return null
  const n = Number(raw)
  const [min, max, step] = limits[key]
  const next = snap(n, min, max, step)
  return n === next ? next : null
}

export function readExperiment(code: string): Experiment | null {
  if (code.length > 72) return null
  const [version, lab, ...args] = code.split('/')
  if (version !== '#mp1') return null
  const state = initial()
  if (lab === 'geometry') {
    if (args.length === 4 && args[2] === 'puzzle') {
      const progress = readNumber(args[3], 'progress')
      if (progress === null) return null
      state.rearranging = true
      state.progress = progress
    } else if (args.length !== 3 || args[2] !== 'squares') return null
    const a = readNumber(args[0], 'a')
    const b = readNumber(args[1], 'b')
    if (a === null || b === null) return null
    state.a = a
    state.b = b
  } else if (lab === 'algebra') {
    if (args.length !== 4) return null
    for (let i = 0; i < 4; i++) {
      const entry = readNumber(args[i], 'matrix')
      if (entry === null) return null
      state.matrix[i] = entry
    }
  } else if (lab === 'calculus') {
    if (args.length !== 3 || !Object.hasOwn(curves, args[0])) return null
    const x = readNumber(args[1], 'x')
    const h = readNumber(args[2], 'h')
    if (x === null || h === null) return null
    state.curve = args[0] as Curve
    state.x = x
    state.h = h
  } else return null
  return { lab, state }
}
