import { estimateText, proposedWorkload } from './estimates'
import { sourceFor } from './notes'
import { comparison, facts, pending, type Project } from './project'
import { reportText } from './observations'

// Export untrusted text as plain Markdown text or indented code. Links can
// only come from the local catalogue, never from a model or an import.
function plain(text: string) {
  return text
    .replace(/\s+/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[\\`*_{}[\]()#!|~]/g, '\\$&')
    .replace(/\b(https?|ftp):\/\//gi, '$1\\://')
    .replace(/\b(www)\./gi, '$1\\.')
}
function block(text: string) {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => '    ' + line)
    .join('\n')
}

export function markdown(p: Project) {
  const active = facts(p)
  const estimate = proposedWorkload(active)
  const latest = p.decisions.at(-1)?.advice
  const plans = p.decisions.filter(d => d.advice.kind !== 'clarify')
  const attempts = new Map(plans.map((d, index) => [d.experimentId, index + 1]))
  const lines = [
    '# ' + plain(p.name),
    '',
    `${p.mode === 'sample' ? 'Worked sample' : p.mode === 'worksheet' ? 'Self-guided worksheet' : 'Guide'} · ${p.updatedAt.slice(0, 10)}`,
    '',
    '## Next action',
    '',
  ]
  if (!latest || pending(p)) lines.push('Review the latest entry before acting.')
  else if (latest.kind === 'clarify') lines.push(plain(latest.question))
  else {
    lines.push(
      '**' + plain(latest.move) + '**',
      '',
      plain(latest.kind === 'revise' ? latest.changed : latest.rationale),
    )
    if (latest.test)
      lines.push(
        '',
        'Start here — ' + plain(latest.test.steps[0]),
        '',
        plain(latest.test.who + ' ' + latest.test.timebox),
      )
    else lines.push('', 'Reopen if — ' + plain(latest.reverseIf))
  }
  lines.push('', '## Evidence and constraints', '')
  for (const e of p.evidence) {
    const label = [
      e.at.slice(0, 10),
      (e.origin === 'sample' ? 'Sample' : 'User') + ' ' + e.kind,
      e.experimentId && 'Test ' + attempts.get(e.experimentId),
      e.supersedes && 'Replaces entry ' + e.supersedes.slice(1),
      !active.includes(e) && 'superseded',
    ]
      .filter(Boolean)
      .join(' · ')
    lines.push(
      `${e.id.slice(1)}. ${label} — ${e.question ? plain(e.question) + ' ' : ''}${plain(reportText(e))}`,
    )
  }
  if (estimate) lines.push('', estimateText(estimate))
  for (const [index, d] of plans.entries()) {
    const a = d.advice
    if (a.kind === 'clarify') continue
    const { prior, observed } = comparison(p, d.through)
    lines.push(
      '',
      `## Decision ${index + 1} · ${plain(a.move)}`,
      '',
      `${d.at.slice(0, 10)} · Evidence ${a.evidenceIds.map(id => id.slice(1)).join(', ')}${index ? ' · Replaces decision ' + index : ''}`,
      '',
      'Goal — ' + plain(a.frame.goal),
      '',
      'People — ' + plain(a.frame.affected + ' ' + a.frame.decider),
      '',
      'Current approach — ' + plain(a.frame.workaround),
      '',
      'Assumption — ' + plain(a.frame.assumption),
      '',
      'Unknown — ' + plain(a.frame.unknown),
      '',
      'Reason — ' + plain(a.rationale),
      '',
      'Alternative — ' + plain(a.alternative),
      '',
      'Objection — ' + plain(a.objection),
      '',
      'Reconsider if — ' + plain(a.reverseIf),
    )
    if (a.kind === 'revise') {
      if (prior?.advice.test)
        lines.push('', 'Earlier prediction — ' + plain(prior.advice.test.prediction))
      if (observed)
        lines.push(
          '',
          (active.includes(observed) ? 'Report' : 'Report (superseded)') +
            ' — ' +
            plain(reportText(observed)),
        )
      lines.push(
        '',
        `Decision (${a.verdict}) — ${plain(a.changed)}`,
        '',
        'Still open — ' + plain(a.stillOpen),
      )
    }
    const t = a.test
    if (t)
      lines.push(
        '',
        `### Proposed test ${index + 1}`,
        '',
        plain(t.prediction),
        '',
        plain(t.who + ' ' + t.timebox),
        '',
        ...t.steps.map((step, i) => `${i + 1}. ${plain(step)}`),
        '',
        'Measure — ' + plain(t.measure),
        '',
        '- Continue — ' + plain(t.proceed),
        '- Change — ' + plain(t.change),
        '- Stop — ' + plain(t.stop),
        '- Inconclusive — ' + plain(t.inconclusive),
      )
    const doc = p.documents.find(item => item.decisionId === d.id)!
    lines.push('', '### ' + plain(doc.title || 'Draft'), '', block(doc.text))
    if (doc.action)
      lines.push(
        '',
        'Draft only. Permission required — ' + plain(doc.action.permission),
        '',
        'Purpose — ' + plain(doc.action.purpose),
        '',
        'Inputs — ' + plain(doc.action.inputs),
        '',
        'Output — ' + plain(doc.action.output),
        '',
        'Success check — ' + plain(doc.action.successCheck),
      )
    if (a.sourceIds.length) lines.push('', 'Practice references (general principles)', '')
    for (const id of a.sourceIds) {
      const note = sourceFor(id)
      if (!note) continue
      const s = note.source
      const link =
        s.kind === 'local'
          ? s.title
          : `[${s.kind === 'external' ? s.author + ' · ' : ''}${s.title}](${new URL(s.url, 'https://www.tisacode.com')})`
      lines.push(`- ${link} — ${note.principle}`)
    }
  }
  return lines.join('\n') + '\n'
}
