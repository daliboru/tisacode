import type { Risk, Stage } from './contracts'

export const knowledgeVersion = 'practice-1.0'
type Source =
  | { kind: 'external'; author: string; title: string; url: string }
  | { kind: 'case'; title: string; url: string; documented: string }
  | { kind: 'local'; title: string }

export type Note = {
  id: string
  discipline: string
  trigger: string
  risks: Risk[]
  stages: Stage[]
  principle: string
  limit: string
  question: string
  source: Source
}

// The principle, limit and question are our applications. Only "documented"
// describes an outcome from a case. None is evidence about a visitor's business.
export const notes: Note[] = [
  {
    id: 'discovery-risks',
    discipline: 'Product discovery',
    trigger: 'idea product app users learners lesson return paywall ideja korisnici',
    risks: ['value', 'usability', 'feasibility', 'economics'],
    stages: ['understand', 'choose'],
    principle:
      'Separate desire, ability to use it, ability to deliver it and viability for the business. Test whichever could overturn the plan first.',
    limit: 'A usable prototype cannot establish that someone will pay.',
    question: 'Which one of those could make all the other work pointless?',
    source: {
      kind: 'external',
      author: 'Marty Cagan',
      title: 'The Four Big Risks',
      url: 'https://www.svpg.com/four-big-risks/',
    },
  },
  {
    id: 'reachable-audience',
    discipline: 'Distribution',
    trigger: 'audience channel waitlist club reach market access customers local buyers kupci klub',
    risks: ['reach', 'value'],
    stages: ['understand', 'choose', 'learn'],
    principle: 'Start with a group you can actually reach who share a specific need and occasion.',
    limit:
      'A convenient group can be too small to sustain the business. Check this before scaling.',
    question: 'Who could put the offer in front of the next person who needs it?',
    source: {
      kind: 'external',
      author: 'Seth Godin',
      title: 'The smallest viable audience',
      url: 'https://seths.blog/2022/05/the-smallest-viable-audience/',
    },
  },
  {
    id: 'defer-speculation',
    discipline: 'Engineering',
    trigger: 'build app software platform automate custom integrate aplikacija izgradim',
    risks: ['feasibility', 'value', 'reach'],
    stages: ['choose', 'learn'],
    principle:
      'A speculative feature takes time to build and makes every later change more expensive. Try the critical operation by hand first.',
    limit:
      'Keep the safeguards and tests you already need. A manual trial cannot settle technical performance.',
    question: 'What has to be built for this test to tell the truth?',
    source: {
      kind: 'external',
      author: 'Martin Fowler',
      title: 'Yagni',
      url: 'https://martinfowler.com/bliki/Yagni.html',
    },
  },
  {
    id: 'behaviour-test',
    discipline: 'Software design',
    trigger:
      'bug regression fails release booking hold concurrency software acceptance failure code test',
    risks: ['feasibility', 'operations'],
    stages: ['choose', 'learn'],
    principle:
      'List the behaviours at risk. Make one failure reproducible, change only enough to pass, then rerun the other checks.',
    limit: 'A green test answers only the behaviour you specified.',
    question: 'Given one concrete input, what should happen, including when two requests collide?',
    source: {
      kind: 'external',
      author: 'Kent Beck',
      title: 'Canon TDD',
      url: 'https://newsletter.kentbeck.com/p/canon-tdd',
    },
  },
  {
    id: 'summit-deadline',
    discipline: 'Delivery',
    trigger: 'deadline summit conference event launch reuse fixed date venue rok događaj',
    risks: ['feasibility', 'operations'],
    stages: ['choose', 'learn'],
    principle:
      'Work backwards from the immovable date. Rehearse the live path and fallback before generalising it for another event.',
    limit: 'One fixed date alone does not justify a reusable platform.',
    question: 'Which interaction must work in the room, even if the rest is manual?',
    source: {
      kind: 'case',
      title: 'Tisacode · Summit platform',
      url: '/work/summit-platform',
      documented:
        'The team supported four fixed-date summits and developed prototypes into a platform organisers could rebrand.',
    },
  },
  {
    id: 'speakx-costs',
    discipline: 'Operating a product',
    trigger:
      'lesson learner subscription voice platform pricing retention paywall message language lekcija pretplata',
    risks: ['economics', 'usability'],
    stages: ['understand', 'choose', 'learn'],
    principle:
      'Keep the shared operation separate from the offer. Check whether frequent use still leaves a margin before extending a trial.',
    limit: 'Another product’s prices and conversion rates say nothing about yours.',
    question: 'What does it cost to serve a customer who uses this every day?',
    source: {
      kind: 'case',
      title: 'Tisacode · Speak-X',
      url: '/our-products',
      documented:
        'Three language products share an engine. Prices can vary by platform and processing each voice message costs money.',
    },
  },
  {
    id: 'last-occasion',
    discipline: 'Customer interviews',
    trigger:
      'idea interview conversation feedback users customer business start biznis počnem pokrenem',
    risks: ['reach', 'value', 'usability'],
    stages: ['understand', 'choose'],
    principle:
      'Ask for the last real occasion. Reconstruct the workaround, who helped and who signed off the cost.',
    limit: 'A friendly answer about future intent is a weak signal. Ask to see what happened.',
    question: 'Can you walk me through the last time, from the trigger to the receipt?',
    source: { kind: 'local', title: 'Tisacode practice · The last occasion' },
  },
  {
    id: 'evidence-quality',
    discipline: 'Evidence',
    trigger:
      'paid no-show declined views nobody result proof trial compliment exposure result pilot dokaz platio',
    risks: ['evidence', 'value', 'reach', 'usability'],
    stages: ['choose', 'learn'],
    principle:
      'Count eligible people reached, attempts, completed actions and payment separately. Classify a broken test as inconclusive.',
    limit:
      'One purchase proves one sale. It cannot establish repeatability or another buyer’s willingness to pay.',
    question: 'Did the right person get a real opportunity to act?',
    source: { kind: 'local', title: 'Tisacode practice · The strength of a signal' },
  },
  {
    id: 'unit-economics',
    discipline: 'Unit economics',
    trigger:
      'cost price paid fee margin revenue payment pay budget losses service subscription cena plaća',
    risks: ['economics'],
    stages: ['understand', 'choose', 'learn'],
    principle:
      'Compare the actual price per completed unit with the work, acquisition and variable costs needed to deliver it, including exceptions.',
    limit: 'A positive contribution still has to cover fixed costs. Unpaid labour can hide a loss.',
    question:
      'Who pays, how much stays after one more delivery, and what inputs are still guesses?',
    source: { kind: 'local', title: 'Tisacode practice · One more delivery' },
  },
  {
    id: 'parallel-pilot',
    discipline: 'Process improvement',
    trigger:
      'manual dispatcher document process operations weekly checks slips minutes review errors freight ručno minuta',
    risks: ['operations', 'feasibility'],
    stages: ['understand', 'choose', 'learn'],
    principle:
      'Run old and proposed paths on the same cases. Time review, exceptions and rework separately, and compare errors.',
    limit:
      'A time estimate is provisional. Keep the existing process in charge until errors and reversibility are understood.',
    question: 'Which awkward case would wipe out the apparent saving?',
    source: { kind: 'local', title: 'Tisacode practice · Side by side' },
  },
]

export function sourceFor(id: string) {
  return notes.find(note => note.id === id)
}
