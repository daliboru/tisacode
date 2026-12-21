import type { Choice } from './choice'
import type { Context } from './signals'

export function processPilot(text: string, estimate: string | undefined, result: string): Choice {
  const freight = /delivery slips?/i.test(text)
  const item = freight ? 'slip' : /\binvoices?\b/i.test(text) ? 'invoice' : 'case'
  const operator = /dispatcher/i.test(text) ? 'the dispatcher' : 'the person doing the work'
  const issues = result.replace(
    /\b(?:no|zero|0) (?:extra |material )?(?:errors?|mistakes?|exceptions?|rework)\b/gi,
    '',
  )
  const exceptions = /(?:error|mistake|exception|missed|slower|rework)/i.test(issues)
  const frame = {
    goal: freight
      ? 'Spend less time checking delivery slips without missing errors.'
      : 'Reduce time per ' + item + ' without losing accuracy.',
    assumption: 'The proposed check stays faster after time spent on exceptions.',
    unknown: 'How often extra review is needed and what a missed error costs.',
    risk: 'operations' as const,
    affected: freight
      ? 'The person checking delivery slips.'
      : 'Whoever does the work and handles exceptions.',
    decider: 'Check who can sign off a process change.',
    workaround: freight
      ? 'Manual checks on delivery slips.'
      : 'Record how a typical case gets done today.',
    insight: estimate ?? 'Time the difficult cases as well as the easy ones. Rework still counts.',
  }
  return {
    frame,
    notes: ['parallel-pilot', 'unit-economics'],
    move: exceptions
      ? 'Isolate the exceptions before switching.'
      : 'Run the two checks side by side.',
    rationale:
      'Keep the original check in charge. A faster first pass can hide a queue of corrections for someone else.',
    alternative:
      'A full switch risks missed errors. Compare the same work before buying or building anything.',
    objection:
      'The person may remember the first answer. Alternate which route goes first or use a second checker.',
    reverseIf:
      'A material error or no time saved after review is enough to keep the existing process.',
    changed: exceptions
      ? 'Exceptions now need their own timing and error check. Measure them separately before changing the process.'
      : result
        ? 'Check the reported result against the same cases on both routes. One fast pass can still hide extra work.'
        : undefined,
    verdict: exceptions ? 'change' : 'inconclusive',
    test: {
      prediction: 'The proposed route takes fewer total minutes with no extra material errors.',
      who: 'Involve ' + operator + ' and whoever reviews disputed cases.',
      steps: [
        exceptions
          ? 'Take each disputed ' + item + ' and one ordinary comparison.'
          : 'Pick ten ordinary and awkward ' +
            item +
            's from the same shift. Remove personal details.',
        'Time both checks independently on each ' +
          item +
          '. Keep the normal record authoritative.',
        'Log extra review and rework minutes, then reconcile disagreements with the reviewer.',
      ],
      measure:
        'Minutes per ' +
        item +
        ', including review and exceptions, plus missed errors for each route.',
      timebox: 'One shift, then a 15-minute review.',
      proceed:
        'Lower total time on comparable cases and no extra material errors. Widen the pilot.',
      change: 'Only routine cases improve. Route exceptions to the existing check.',
      stop: 'No net time saving or a material error that cannot be caught safely.',
      inconclusive: 'No awkward cases in the sample or missing review times.',
    },
    draft: {
      title: 'Paired observation sheet',
      text:
        item.charAt(0).toUpperCase() +
        item.slice(1) +
        ' ID | Type | Old min | New min | Extra review min | Rework min | Errors old/new | Decision\n01 | Ordinary | ___ | ___ | ___ | ___ | ___ | ___\n02 | Exception | ___ | ___ | ___ | ___ | ___ | ___\nReviewer sign-off ___',
    },
    permission:
      'The process owner approves anonymised copies. No operational change during the pilot.',
  }
}

export function learners(c: Context, text: string): Choice {
  const availability = 'Was a second lesson available to that group when they finished?'
  const access = 'Could those learners open the next lesson without paying?'
  function replyTo(question: string) {
    const answer = c.evidence.findLast(e => e.kind === 'answer' && e.question === question)
    return answer?.text
      .trim()
      .match(/^(yes|no)(?=$|[,.!])/i)?.[1]
      .toLowerCase()
  }
  const cohort =
    /cohort|finishers|sign.?ups|(?:last|this) (?:month|week)|\d+ (?:learners|people|users|students)/i.test(
      text,
    )
  const second =
    !!replyTo(availability) ||
    /lesson (?:two|2)|second lesson|more lessons|only one lesson|next lesson/i.test(text)
  const missing =
    replyTo(availability) === 'no' ||
    /only one lesson|no (?:second|next|more)|(?:isn.t|not) (?:live|ready|available)|nothing (?:else|published)/i.test(
      text,
    )
  const paid =
    replyTo(access) === 'no' ||
    (replyTo(access) !== 'yes' &&
      /paywall|price|paid|subscribe|payment/i.test(text) &&
      !/no paywall|free (?:for|to)|no payment|is free/i.test(text))
  const priceKnown = !!replyTo(access) || paid || /free|no paywall|no payment/i.test(text)
  const questions = [
    !cohort && 'Which group finished lesson one, and how long have they had to come back?',
    !second && !missing && availability,
    !missing && !priceKnown && access,
  ]
  const ask = questions.find((q): q is string => !!q && !c.questions.includes(q))
  const path = missing
    ? 'a real follow-up lesson'
    : paid
      ? 'the subscription offer'
      : 'the route into lesson two'
  return {
    ask,
    notes: ['discovery-risks', 'speakx-costs', 'evidence-quality'],
    frame: {
      goal: 'Help first-lesson finishers return for another lesson.',
      affected: 'Learners who finished the first lesson and had time to return.',
      decider: paid
        ? 'Confirm who controls the subscription.'
        : 'The learner decides whether to continue. Payer unknown.',
      workaround: 'What they practise instead is unknown.',
      assumption: 'Finishers can reach a useful next exercise when they need it.',
      insight:
        'A missing lesson, a locked door and a disappointing lesson can produce the same return rate.',
      unknown: 'Where eligible finishers stop on the way back.',
      risk: paid ? 'economics' : 'usability',
    },
    move: missing
      ? 'Offer one follow-up exercise by hand.'
      : paid
        ? 'Watch a finisher reach the paywall.'
        : 'Trace the return path for one group.',
    rationale: `Check ${path} first. Rewriting lesson one cannot fix a blocked next step.`,
    alternative: 'A reminder changes timing but leaves the access problem unresolved.',
    objection: 'Someone preparing for a single interview may already be finished.',
    reverseIf:
      'If people can continue and choose another way to practise, investigate what was missing from the lesson.',
    test: {
      prediction: `A finisher who can see ${path} will take a measurable next step.`,
      who: 'Three recent finishers from the same sign-up week who consent to a short check.',
      steps: [
        'Confirm the group, time since completion, lessons actually available and payment rules.',
        missing
          ? 'Offer one relevant practice exercise at the next real occasion.'
          : paid
            ? 'Let a finisher view the real terms. Observe whether they start a subscription without prompting.'
            : 'Ask them to show what they would do next. Watch for a missing link or a blocked screen.',
        'Check actual lesson starts in the following week, separately from clicks and purchases.',
      ],
      measure:
        'Eligible finishers, next lesson visible, payment requested, paid, returned and started.',
      timebox: 'Three short observations and one week for a return.',
      proceed: 'At least two start the next exercise independently. Check a wider group.',
      change: 'A repeated access blocker appears. Fix that step first.',
      stop: 'Stop the retention push if these learners already completed their one-off task.',
      inconclusive: 'The follow-up window is incomplete or access cannot be confirmed.',
    },
    draft: {
      title: 'Return-path interview',
      text: `What were you preparing for when you finished lesson one?\nCan you show me what you did next?\n${paid ? 'What did you expect to get for the subscription price?' : 'What, if anything, did you practise afterwards?'}\n\nFinish date | Next lesson visible? | Price shown? | Blocker | Next start date\n___ | ___ | ___ | ___ | ___`,
    },
    permission: 'Ask permission to observe. Record actions without names.',
  }
}
