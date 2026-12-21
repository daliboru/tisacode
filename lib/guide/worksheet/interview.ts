import type { Choice } from './choice'
import { cleanExcerpt, type Context } from './signals'

export function interview(c: Context): Choice {
  const answer = (index: number) => {
    const match = c.evidence.find(e => e.kind === 'answer' && e.question === c.questions[index])
    return match && cleanExcerpt(match.text)
  }
  const who = answer(0)
  const workaround = answer(1)
  const subject = cleanExcerpt(c.evidence.find(e => e.kind === 'brief')!.text)
  const asked = c.questions.length
  if (c.language === 'sr-Latn')
    return {
      notes: ['last-occasion', 'reachable-audience'],
      frame: {
        goal: subject,
        risk: 'value',
        insight:
          'Lakše je pohvaliti ideju nego promeniti naviku. Prvo proveri kako se ljudi danas snalaze.',
        assumption: 'Nekome je problem dovoljno važan da već troši vreme ili novac na njega.',
        affected: who || 'Još ne znamo kome je najvažnije.',
        decider: 'Proveri ko odlučuje i plaća.',
        workaround: workaround || 'Još nije poznato.',
        unknown: 'Da li bi neko promenio dosadašnji način rada?',
      },
      ask: [
        'S kim možeš ove nedelje da razgovaraš o ovom problemu?',
        'Kako je ta osoba poslednji put rešila problem?',
      ][asked],
      move: 'Proveri jedan stvaran primer pre ulaganja.',
      rationale:
        'Jedan konkretan događaj otkriva koliko problem košta i ko može da odluči o promeni.',
      alternative: 'Anketa o ideji bi merila utisak. Za odluku nam treba primer ponašanja.',
      objection: 'Poznanik možda želi da te ohrabri.',
      reverseIf: 'Ako već postoji jednostavno i jeftino rešenje, zadrži ga.',
      test: {
        prediction: 'Jedna osoba pokazuje stvaran trošak i pristaje na mali probni korak.',
        who: who || 'Jedna osoba koja se nedavno susrela sa problemom.',
        steps: [
          'Zatraži kratak razgovor bez predstavljanja rešenja.',
          'Zapiši šta se dogodilo, koliko je trajalo i ko je platio.',
          'Predloži da jednom zajedno isprobate jednostavniji postupak.',
        ],
        measure: 'Konkretan primer, utrošeno vreme ili novac i dogovoren termin probe.',
        timebox: 'Jedan razgovor od 15 minuta ove nedelje.',
        proceed: 'Postoji trošak i dogovoren je termin probe.',
        change: 'Ako odlučuje neko drugi, razgovaraj s tom osobom.',
        stop: 'Ako se postupak lako završava bez dodatnog troška, stani.',
        inconclusive: 'Nema stvarnog primera ili nisi došao do prave osobe.',
      },
      draft: {
        title: 'Razgovor o poslednjem slučaju',
        text: `Tema za beleške — ${subject}\n\nMožeš li da mi pokažeš kako je to izgledalo prošli put?\nŠta ti je oduzelo najviše vremena?\nKo je odlučio i koliko je koštalo?\nKada bi imalo smisla da zajedno probamo drugačije?`,
      },
      permission: 'Pitaj za dozvolu pre nego što zabeležiš odgovore.',
    }
  return {
    notes: ['last-occasion', 'reachable-audience', 'discovery-risks'],
    frame: {
      goal: subject,
      risk: 'value',
      insight:
        'Find the last time someone spent time or money on this. It gives you a baseline for what your idea has to beat.',
      assumption: 'Someone already makes an effort to get this outcome.',
      affected: who || 'Identify one person who experienced it recently.',
      decider: 'Check who can authorise a change and who pays.',
      workaround: workaround || 'Ask to see the last workaround.',
      unknown: 'Would that person set aside time or money to try a different way?',
    },
    ask: ['Who could show you a recent example this week?', 'How did they handle it last time?'][
      asked
    ],
    move: 'Reconstruct one real occasion.',
    rationale:
      'An account of what actually happened can reveal a cost, a buyer and a cheap way to help in the same conversation.',
    alternative:
      'A survey about the idea would measure enthusiasm before you know what people already do.',
    objection:
      'A helpful acquaintance may be doing you a favour. Look for time or money they had already committed.',
    reverseIf: 'If the current option is cheap and satisfactory, keep it.',
    test: {
      prediction:
        'One person can show a costly workaround and agrees a time to try a simpler approach.',
      who: who || 'One reachable person who recently needed this outcome.',
      steps: [
        'Ask for 15 minutes. Leave the pitch at home.',
        'Trace the last occasion from trigger to cost and decision maker.',
        'Offer to try one step manually together. Ask for a date.',
      ],
      measure: 'Observed workaround, time or money spent, and a date agreed for a trial.',
      timebox: 'One conversation this week, no spend.',
      proceed: 'A real cost and a booked trial. Try one manual delivery.',
      change: 'The person affected cannot decide. Ask for an introduction to the buyer.',
      stop: 'Keep the existing option if there is no meaningful cost to remove.',
      inconclusive: 'No recent example, or only a polite compliment.',
    },
    draft: {
      title: 'Interview script',
      text: `My topic — ${subject}\n\nCould you show me how you handled this last time?\nWhat took the most effort?\nWho chose that approach and what did it cost?\nWhen would it be useful to try one step together?\n\nLast occasion ___  Cost ___  Decision maker ___  Trial date ___`,
    },
    permission: 'Ask for consent before taking notes. Keep identifying details out.',
  }
}
