import type { Choice } from './choice'
import type { Context, Signal } from './signals'

export function courts(c: Context, signal: Signal, text: string): Choice {
  const confirmed = c.evidence.some(
    e => e.kind === 'answer' && e.question?.includes('waitlist') && /^yes\b/i.test(e.text),
  )
  const access =
    (confirmed || /wait[- ]?list|waiting list|opted.in players/i.test(text)) &&
    !/no (?:club|wait[- ]?list|access|longer)|can.t (?:reach|use)|without (?:a )?wait/i.test(text)
  const base: Choice = {
    notes: ['reachable-audience', 'evidence-quality', 'defer-speculation'],
    frame: {
      goal: 'Recover revenue from cancelled padel courts.',
      assumption: 'A player on the waitlist will pay for a court at short notice.',
      unknown: 'How many cancellations would have sold anyway?',
      insight:
        'The booking screen can wait. First find out whether the desk can put a real offer in front of a player in time.',
      affected: 'Players looking for a court at short notice.',
      decider: 'The player pays for the court. The club would have to buy the service.',
      workaround: access
        ? 'A club waitlist. How the desk uses it is still open.'
        : 'Check how the desk fills gaps now.',
      risk: access ? 'value' : 'reach',
    },
    ask:
      !access && !c.questions.length
        ? 'Can you reach one club willing to offer a cancelled court to its waitlist?'
        : undefined,
    move: 'Offer one cancelled court by hand.',
    rationale:
      'The desk can make a real offer at the usual price. A paid recovery tells you more than a sign-up for an app.',
    alternative:
      'Building a booking app first would test whether you can ship software. It would leave demand open.',
    objection:
      'A regular might have booked anyway. Separate ordinary rebookings from responses to this offer.',
    reverseIf: 'If staff already fill every gap without effort, stop here.',
    test: {
      prediction: 'At least one otherwise empty court becomes a paid booking through the offer.',
      who: 'One club’s front desk and players who opted into its waitlist.',
      steps: [
        'Agree which cancellations usually stay empty. Log the slot, price and time left.',
        'Have the desk hold one slot and send the offer through its existing list, one player at a time.',
        'Confirm in the club diary. Match each payment to the offer and check attendance.',
      ],
      measure:
        'Eligible slots → offers seen → paid recoveries → attendance. Note staff minutes and ordinary rebookings separately.',
      timebox: 'Next three cancellations or seven days, whichever comes first.',
      proceed: 'One paid recovery with no clash. Then check whether the club will pay.',
      change: 'Interest but missed slots or no-shows. Test the handover.',
      stop: 'Three viable slots seen by interested players, all declined at the normal price.',
      inconclusive: 'No cancellations or too few players saw an offer in time.',
    },
    draft: {
      title: 'Waitlist offer',
      text: 'A court has just opened up at [club] on [day] at [time] for [usual price]. We can hold it until [cut-off]. Would you like it? Reply YES and the desk will confirm and send the usual payment link.',
    },
    permission:
      'The club authorises its desk to contact opted-in players. Keep the list at the club.',
  }
  if (!access)
    return {
      ...base,
      move: 'Find one club that loses bookings.',
      rationale:
        'First establish that courts stay empty and a manager can reach willing players. The club can keep its list private.',
      test: {
        ...base.test!,
        prediction: 'One manager can show a lost booking and will let staff try a manual offer.',
        who: 'One club manager.',
        steps: [
          'Ask to see the last cancellation in an anonymised diary.',
          'Check what the desk tried and ask for a single trial.',
        ],
        measure: 'An unfilled paid slot and permission to test the next one.',
        timebox: 'One conversation this week.',
        proceed: 'The manager can show a loss and agrees to the trial.',
        change: 'There is a loss but no permission. Find a different channel.',
        stop: 'Every slot already sells at full price.',
        inconclusive: 'No manager or diary available.',
      },
      draft: {
        title: 'Ask the manager',
        text: 'When a court was last cancelled, what happened next? Could we look at a blanked-out diary entry together? If it stayed empty, would your desk try one waitlist offer next time?',
      },
      changed: 'Without access to a waitlist, an offer cannot test demand. Start with permission.',
    }
  if (signal === 'paid' && !/club .*pay|paid pilot/i.test(c.previous?.move ?? ''))
    return {
      ...base,
      notes: ['unit-economics', 'evidence-quality'],
      frame: {
        ...base.frame,
        risk: 'economics',
        assumption: 'The club will pay for a recovered slot.',
        unknown: 'What would the club keep after the fee and staff time?',
      },
      move: 'Ask the club to pay for the next recovery.',
      rationale:
        'A player paid for court time. The club still has to decide whether recovering a booking is worth a fee.',
      changed:
        'A paid booking supports the player offer. The next untested link is the club’s willingness to pay.',
      verdict: 'continue',
      alternative:
        'More free bookings would test player demand again and leave the buyer’s decision open.',
      objection: 'If the desk can do this cheaply itself, there may be no business here.',
      reverseIf:
        'A manager agreeing to a fee and paying it on a verified recovery would justify a further trial.',
      test: {
        prediction: 'The club agrees a fee in advance and pays it on one verified recovery.',
        steps: [
          'Check the booking against the existing diary.',
          'Agree a fee below the recovered margin before another offer.',
          'Record staff time, attendance and payment of the fee.',
        ],
        who: 'The person with authority to approve a club expense.',
        measure: 'Fee agreed, recovered margin after staff time and fee actually paid.',
        timebox: 'One conversation and the next eligible slot this week.',
        proceed: 'The fee is paid and the club keeps a positive margin.',
        change: 'The club wants a different fee or a self-service checklist.',
        stop: 'The manager sees no extra margin even with a manual service.',
        inconclusive: 'No eligible cancellation or no budget holder present.',
      },
      draft: {
        title: 'Paid pilot proposal',
        text: 'Could we check what the recovered booking left after staff time? For the next otherwise empty slot, would you agree to [fee] only if a waitlist player pays and attends? We’ll check the diary together first.',
      },
      permission: 'Have the budget holder agree the fee and terms before the trial.',
    }
  if (signal === 'collision' || signal === 'commitment' || signal === 'exposure') {
    const clash = signal === 'collision'
    const missed = signal === 'commitment'
    const test = clash
      ? 'Only one person can claim a held slot.'
      : missed
        ? 'A firm confirmation leads to attendance.'
        : 'The desk can reach players while the slot is still available.'
    return {
      ...base,
      notes: ['behaviour-test', 'evidence-quality', 'reachable-audience'],
      frame: {
        ...base.frame,
        risk: clash ? 'operations' : missed ? 'value' : 'reach',
        assumption: test,
        unknown: 'Whether the offer works reliably once this constraint is removed.',
      },
      move: clash
        ? 'Test a single hold before another offer.'
        : missed
          ? 'Test commitment before reserving a court.'
          : 'Check who sees the offer in time.',
      changed: clash
        ? 'Two people got the same slot. Availability now comes before demand.'
        : missed
          ? 'A yes did not put a player on court. Check commitment before counting a recovery.'
          : 'Too few players saw a live offer. Demand is still unresolved.',
      verdict: signal === 'exposure' ? 'inconclusive' : 'change',
      rationale: clash
        ? 'A clash can cost the club a regular. Rehearse the handover in a dummy diary first.'
        : missed
          ? 'Use the club’s normal prepayment route and compare confirmation with check-in.'
          : 'A better price cannot rescue a message that arrived too late. Check delivery before changing the offer.',
      alternative: 'More offers through the same process would repeat the ambiguity.',
      objection: 'A stricter hold may leave less time for the next player.',
      reverseIf: 'Once the handover works consistently, measure paid recoveries again.',
      test: {
        ...base.test!,
        prediction: test,
        steps: clash
          ? [
              'Reserve a dummy slot in the desk diary.',
              'Have two staff members request it together. Accept one and expire the hold.',
              'Repeat after expiry and verify exactly one confirmation.',
            ]
          : missed
            ? [
                'State the confirmation deadline and normal terms.',
                'Use the club’s existing payment process.',
                'Check paid confirmations against attendance.',
              ]
            : [
                'Agree a useful notice window with the desk.',
                'Try the club’s usual opt-in channel earlier.',
                'Log when each offer was seen against the start time.',
              ],
        measure: clash
          ? 'Simultaneous claims, confirmations and duplicate holds.'
          : missed
            ? 'Invitations, prepaid confirmations, check-ins and no-shows.'
            : 'Players reached before the cut-off, then paid bookings.',
        timebox: clash ? 'Three dry runs today.' : 'Next three available slots.',
        proceed: clash
          ? 'Exactly one confirmation per run, with safe expiry.'
          : missed
            ? 'A confirmed player pays and attends.'
            : 'At least three eligible players see a live slot in time.',
        change: 'A handover is unclear. Assign one desk owner and repeat.',
        stop: 'Pause live offers if any slot can be promised twice.',
        inconclusive: 'No realistic opportunity to try the new step.',
      },
      draft: clash
        ? {
            title: 'Hold acceptance test',
            text: 'Given a free court at [time]\nWhen Alex and Sam request it together\nThen one hold is recorded and the other player sees “unavailable”.\nAfter expiry, check that a late reply cannot reclaim a booked slot.',
          }
        : missed
          ? {
              title: 'Confirmation message',
              text: 'We’ll hold [court] until [time]. Please use the club’s usual payment link by then to confirm. If you can’t make it, let us know so the next player can take it.',
            }
          : {
              title: 'Delivery log',
              text: 'Slot | Notice given | Sent at | Seen at | Still open? | Paid?\n1 | ___ | ___ | ___ | ___ | ___\n2 | ___ | ___ | ___ | ___ | ___',
            },
    }
  }
  return base
}
