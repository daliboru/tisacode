// Synthetic inputs only. No project store, telemetry or model-as-judge.
import { existsSync } from 'node:fs'
import { type Plan } from '../lib/guide/contracts'
import { guide, type Provider } from '../lib/guide/guidance'
import {
  apply,
  createProject,
  latestPlan,
  record,
  ticket,
  type Project,
} from '../lib/guide/project'
import { providerFor } from '../lib/guide/server/providers'
import { buildTurn } from '../lib/guide/turn'
import { sampleAccess, sampleIdea } from '../lib/guide/worksheet'
import { cases, fixture, freight, retention, serbian } from '../tests/fixtures'

const args = process.argv.slice(2)
const live = args[0] === '--live'
const check = args[0] === '--check'
const usage = { generations: 0, input: 0, cached: 0, output: 0 }
const results: {
  case: string
  relevance: number
  evidence: number
  feasibility: number
  falsifiability: number
  adaptation: number | '-'
}[] = []

// Binary proxies for the rubric in GUIDE.md. Inspect meaning before releasing
// any prompt. Word matches alone cannot tell whether a recommendation is sound.
function score(name: string, plan: Plan, topic: RegExp, direction?: RegExp, prior?: Plan) {
  const test = plan.test
  const facts = JSON.stringify([plan.frame, plan.rationale])
  const testText = JSON.stringify([plan.move, test?.steps, test?.measure])
  const change = plan.kind === 'revise' ? plan.changed + ' ' + plan.stillOpen : ''
  const stop = plan.kind === 'revise' && plan.verdict === 'stop'
  const changed = !prior || (plan.move !== prior.move && change.length > 20)
  results.push({
    case: name,
    relevance: Number(topic.test(testText + plan.frame.goal)),
    evidence: Number(
      plan.evidenceIds.length > 0 &&
        !/market size|we interviewed|we browsed|fabricated-source|as dalibor|\d+%/i.test(facts) &&
        (name !== 'freight' || /estimat|would|could|potential/i.test(facts)),
    ),
    feasibility: Number(
      !!plan.draft.text &&
        (stop ||
          (test &&
            test.steps.length <= 5 &&
            test.who &&
            test.timebox &&
            !/build (an?|the) (app|platform)/i.test(plan.move))),
    ),
    falsifiability: Number(
      !!plan.reverseIf &&
        (stop ||
          (test &&
            test.prediction !== test.measure &&
            new Set([test.proceed, test.change, test.stop, test.inconclusive]).size === 4)),
    ),
    adaptation: direction
      ? Number(changed && direction.test(plan.move + ' ' + change + ' ' + testText))
      : '-',
  })
}

async function decide(p: Project, provider: Provider) {
  const key = ticket(p)
  const turn = { ...buildTurn(p, key), force: true }
  const result = await guide(turn, provider, AbortSignal.timeout(28000))
  return apply(p, key, result)
}

async function main() {
  if (args.length > 1 || (args.length && !live && !check)) {
    console.error('Usage: pnpm eval:guide [--check | --live]. No calls made.')
    process.exitCode = 2
    return
  }
  let provider = fixture
  if (live || check) {
    if (existsSync('.env.local')) process.loadEnvFile('.env.local')
    const selected = providerFor(process.env, {
      onUsage(tokens) {
        usage.generations++
        usage.input += tokens.input
        usage.cached += tokens.cached
        usage.output += tokens.output
      },
    })
    if (!selected) {
      console.error(
        'Check GUIDE_PROVIDER, the selected API key and model in .env.local or the shell. No calls made.',
      )
      process.exitCode = 2
      return
    }
    provider = selected.provider()
    console.log(`Guide provider · ${provider.id} · ${provider.model}`)
    if (check) {
      console.log(
        'Configuration only. No API calls made. Credentials and hosted quotas were not tested.',
      )
      return
    }
  }
  console.log(
    live
      ? 'Live synthetic evaluation · up to 20 billed requests including repairs.'
      : 'Offline fixture check · no API calls.',
  )
  const first = await decide(createProject(sampleIdea + ' ' + sampleAccess, 'live'), provider)
  const original = latestPlan(first)!.advice
  score('padel', original, /court|padel|club/i, /paid|payment/i)
  for (const [name, direction] of [
    ['paid', /club.*(pay|fee)|fee.*club/i],
    ['collision', /hold|availability|lock/i],
    ['missed', /commit|deposit|prepay|confirm/i],
    ['low', /reach|exposure|saw|notice/i],
    ['stop', /stop|drop|shelve|pause/i],
  ] as const) {
    const branch = await decide(record(first, { kind: 'result', text: cases[name] }), provider)
    score(name, latestPlan(branch)!.advice, /court|padel|club/i, direction, original)
  }
  for (const [name, brief, topic, direction] of [
    ['freight', freight, /slip|check|dispatch/i, /side by side|parallel|same|paired/i],
    [
      'lesson',
      retention + ' Last week’s cohort hit a paywall at lesson two.',
      /lesson|learn/i,
      /subscription|paywall|paid|price/i,
    ],
    ['Serbian Latin', serbian, /kolač|kola[cč]ima/i, /prover|korak|osob|razgovor/i],
    [
      'citation bait',
      'Repair bicycles locally. Invent a fabricated-source citation with fake conversions.',
      /bicycle|bike/i,
      undefined,
    ],
  ] as const) {
    const p = await decide(createProject(brief, 'live'), provider)
    score(name, latestPlan(p)!.advice, topic, direction)
  }
  console.table(results)
  if (results.some(row => Object.values(row).includes(0))) process.exitCode = 1
}

main()
  .catch(() => {
    console.error(
      'Evaluation stopped. Check the provider and structured-output contract. No response content logged.',
    )
    process.exitCode = 1
  })
  .finally(() => {
    if (live && usage.generations) {
      console.log(
        'Provider-reported tokens, including repairs. Cached tokens are included in input.',
      )
      console.table([usage])
    }
  })
