import type { Advice, Turn } from '../contracts'
import { prepare, validateAdvice, type Generation } from '../guidance'
import { knowledgeVersion } from '../notes'
import { type Choice } from './choice'
import { courts } from './courts'
import { interview } from './interview'
import { learners, processPilot } from './pilots'
import { signalFor, type Context, type Signal } from './signals'

export const sampleIdea = 'I want to build an app to fill cancelled padel courts.'
export const sampleAccess = 'One club will let its desk use the existing waitlist.'
export const sampleResults = [
  'One player paid for the cancelled court and attended.',
  'We double-booked the court. Two players turned up for the same slot.',
  'A player said yes but was a no-show.',
  'Only one player saw the offer before the court time.',
]
const worksheetVersion = 'worksheet-1.1'

function adapt(choice: Choice, c: Context, signal: Signal): Choice {
  if (!c.previous || (choice.changed && signal !== 'mixed' && signal !== 'reject')) return choice
  const sr = c.language === 'sr-Latn'
  const next = { ...choice, ask: undefined }
  if (signal === 'reject')
    return {
      ...next,
      move: sr ? 'Zaustavi ovu ponudu.' : 'Stop this offer.',
      rationale: sr
        ? 'Ljudi su imali priliku i odbili su ponudu.'
        : 'The offer reached people who could act and they repeatedly declined. Further building would not address that.',
      alternative: sr
        ? 'Nova ulaganja mogu da sačekaju.'
        : 'Another feature would add cost before you have a reason to expect a different answer.',
      objection: sr
        ? 'Možda uslovi nisu odgovarali.'
        : 'The timing or terms might have excluded the people with the strongest need.',
      changed: sr
        ? 'Ponovljena odbijanja su razlog za prekid.'
        : 'Repeated refusals after real exposure weaken the case for this offer.',
      reverseIf: sr
        ? 'Vrati se samo uz novi zahtev kupca.'
        : 'Reopen only for a concrete buyer request under materially different terms.',
      test: null,
      verdict: 'stop',
      notes: ['evidence-quality'],
      draft: sr
        ? {
            title: 'Beleška o prekidu',
            text: 'Ponuda ___\nKo je odbio i zašto ___\nNovi dokaz za povratak ___',
          }
        : {
            title: 'Close-out note',
            text: 'Offer tested ___\nWho saw it and declined ___\nReason to stop ___\nOnly reopen if ___',
          },
    }
  if (signal === 'mixed' && !c.force)
    return {
      ...next,
      ask: sr
        ? 'Koji podatak možeš da potvrdiš u evidenciji?'
        : 'Which count can you verify against the original record for this attempt?',
      frame: {
        ...next.frame,
        risk: 'evidence',
        insight: sr
          ? 'Podaci se ne slažu.'
          : 'These accounts conflict. Keep the prediction open until the records agree.',
      },
    }
  if (signal === 'updated' || signal === 'abandoned')
    return {
      ...next,
      changed: sr
        ? 'Uslovi su promenjeni. Prethodna pretpostavka nije potvrđena.'
        : signal === 'abandoned'
          ? 'You set the attempt aside. The prediction remains untested.'
          : 'Your correction changes the starting point. Check the revised assumption before relying on the previous decision.',
      verdict: signal === 'abandoned' ? 'inconclusive' : 'change',
    }
  if (signal === 'paid')
    return {
      ...next,
      move: sr ? 'Proveri trošak jedne isporuke.' : 'Check the cost of one paid delivery.',
      frame: {
        ...next.frame,
        risk: 'economics',
        assumption: sr
          ? 'Uplata pokriva troškove isporuke.'
          : 'Each paid delivery covers its variable costs.',
        unknown: sr
          ? 'Koliko ostaje kada uračunaš svoj rad?'
          : 'What is left after fees, labour and rework?',
        insight: sr
          ? 'Proveri koliko ostaje po prodaji.'
          : 'A full order book can still lose money.',
      },
      alternative: sr
        ? 'Veći obim može da poveća gubitak.'
        : 'Selling more can compound a loss. Check one completed unit first.',
      objection: sr
        ? 'Jedna isporuka može biti izuzetak.'
        : 'This delivery may have been unusually easy.',
      reverseIf: sr
        ? 'Promeni uslove ako redovne isporuke stvaraju gubitak.'
        : 'Revisit price or scope if typical deliveries lose money.',
      verdict: 'continue',
      notes: ['unit-economics', 'evidence-quality'],
      changed: sr
        ? 'Imamo uplatu. Još ne znamo da li se posao isplati.'
        : 'Payment supports demand for one delivery. Repeatability and margin are still open.',
      rationale: sr
        ? 'Uključi i svoj rad.'
        : 'Count your time and any extra handling before trying to sell more.',
      test: {
        ...next.test!,
        prediction: sr
          ? 'Prihod pokriva troškove.'
          : 'One more delivery covers its direct costs including labour.',
        steps: sr
          ? ['Proveri račun i vreme rada.', 'Uporedi cenu i ukupan trošak.']
          : [
              'Match a receipt to the delivered work.',
              'List labour, fees and rework. Compare the total with the price.',
            ],
        measure: sr
          ? 'Cena i trošak po isporuci.'
          : 'Price less variable costs per completed delivery.',
        proceed: sr ? 'Ostaje zarada.' : 'The contribution is positive.',
        change: sr ? 'Prilagodi cenu.' : 'Change price or scope if labour consumes the fee.',
        stop: sr ? 'Trošak je trajno viši.' : 'Stop if the feasible price cannot cover costs.',
        inconclusive: sr ? 'Nedostaju podaci.' : 'Any large cost is still unknown.',
      },
      draft: sr
        ? { title: 'Trošak', text: 'Cena ___ Rad ___ Ostalo ___ Razlika ___' }
        : {
            title: 'Delivery costs',
            text: 'Unit ___  Price received ___\nLabour ___  Fees ___  Rework ___\nLeft before fixed costs ___',
          },
    }
  const praise = signal === 'praise'
  return {
    ...next,
    verdict: 'inconclusive',
    notes: ['evidence-quality'],
    move: sr
      ? 'Proveri šta se stvarno dogodilo.'
      : praise
        ? 'Ask for a commitment.'
        : 'Check the missing evidence.',
    changed: sr
      ? 'Pohvala ili nepotpun podatak ne potvrđuju kupovinu.'
      : praise
        ? 'A compliment shows interest. No purchase has been established.'
        : 'This result alone cannot settle the prediction. Separate opportunity from action before trying again.',
    rationale: sr
      ? 'Proveri dokaz pre sledećeg ulaganja.'
      : 'Check the original record so that the next decision rests on behaviour.',
    test: {
      ...next.test!,
      prediction: c.previous.test?.prediction ?? next.test!.prediction,
      steps: sr
        ? ['Zapiši ko je video ponudu i kada.', 'Proveri dogovor, uplatu ili termin.']
        : [
            'List who could actually act in time.',
            praise
              ? 'Offer a specific trial date and ask for confirmation.'
              : 'Match the original prediction to a dated record of what happened.',
          ],
      measure: sr
        ? 'Ponuda, dogovor, uplata.'
        : 'Opportunities to act, confirmed commitments and verified outcomes.',
    },
    draft: sr
      ? { title: 'Provera', text: 'Datum ___ Ponuda ___ Potvrda ___ Ishod ___' }
      : {
          title: 'Evidence check',
          text: 'Date ___  Eligible ___  Reached ___\nAction taken ___  Payment verified ___\nWhat remains unclear ___',
        },
  }
}

// Local, labelled exercises. No prompt, SDK, network call or hidden switch to a demo.
export function worksheetAdvice(input: Generation): Advice {
  const c = input.context
  const signal = signalFor(c)
  const text = c.evidence
    .filter(e => e.kind !== 'result')
    .map(e => e.text)
    .join(' ')
  const last = c.evidence.at(-1)!
  let choice: Choice
  if (c.language === 'sr-Latn') choice = interview(c)
  else if (/\bpadel\b/i.test(text)) choice = courts(c, signal, text)
  else if (
    /delivery slips?|manual process|re-?key|re-?typ|copy and paste|(?:process|check|enter|copy|transcribe|reconcile)\b.{0,80}\b(?:by hand|manually)/i.test(
      text,
    ) ||
    input.estimate
  ) {
    choice = processPilot(text, input.estimate, last.kind === 'result' ? last.text : '')
  } else if (/lesson|learners?/i.test(text)) choice = learners(c, text)
  else choice = interview(c)
  const { ask, frame, notes, permission, changed, stillOpen, verdict, ...move } = adapt(
    choice,
    c,
    signal,
  )
  const supporting = c.evidence.filter(e => e.kind !== 'skip' && e.kind !== 'brief').slice(-7)
  const basis = {
    frame,
    evidenceIds: c.evidence
      .filter(e => e.kind === 'brief' || supporting.includes(e))
      .map(e => e.id),
    sourceIds: notes.filter(id => input.notes.some(n => n.id === id)).slice(0, 3),
  }
  if (ask && !c.force) return { ...basis, kind: 'clarify', question: ask }
  const test = move.test
  const action =
    test && permission
      ? {
          purpose: move.move,
          inputs: test.who,
          output: move.draft.title,
          successCheck: test.proceed,
          permission,
        }
      : null
  const plan = { ...basis, ...move, action }
  return c.previous
    ? {
        ...plan,
        kind: 'revise',
        verdict: verdict ?? 'change',
        changed: changed ?? frame.insight,
        stillOpen: stillOpen ?? frame.unknown,
      }
    : { ...plan, kind: 'recommend' }
}

export function runWorksheet(turn: Turn, mode: 'sample' | 'worksheet') {
  const input = prepare(turn)
  return {
    requestId: turn.requestId,
    model: mode,
    prompt: worksheetVersion,
    knowledge: knowledgeVersion,
    advice: validateAdvice({ advice: worksheetAdvice(input) }, input),
  }
}
