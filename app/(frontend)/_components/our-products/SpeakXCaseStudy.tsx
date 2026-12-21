import Link from 'next/link'
import { Arrow, Label } from '../Editorial'
import styles from '../../editorial.module.css'

const SPEAK_X_URL = 'https://speak-x.com/'

const figures = [
  { value: '3', label: 'languages to learn' },
  { value: '9', label: 'languages the tutor explains in' },
  { value: '5', label: 'free lessons on every platform' },
]

const aroundTheConversation = [
  {
    title: 'Words, with review.',
    description: 'New ones every day, old ones right when they would start to fade.',
  },
  {
    title: 'Idioms, unlocked one at a time.',
    description: 'The phrases people use and a textbook leaves out.',
  },
  {
    title: 'Lessons at your level.',
    description: 'One question at the start. Too easy or too hard, you move the level yourself.',
  },
  {
    title: 'A streak.',
    description: 'One dot a day.',
  },
  {
    title: 'Web and Telegram, one account.',
    description: 'Same progress, same word list, same subscription.',
  },
]

const platforms = [
  {
    name: 'Pričaj Mađarski',
    detail: 'Hungarian, explained in 2 languages',
    domain: 'pricajmadjarski.com',
    href: 'https://pricajmadjarski.com',
  },
  {
    name: 'Govori slovensko',
    detail: 'Slovenian, explained in 5 languages',
    domain: 'govorislovensko.si',
    href: 'https://govorislovensko.si',
  },
  {
    name: 'English Please',
    detail: 'British English, explained in 6 languages',
    domain: 'englishplease.app',
    href: 'https://englishplease.app',
  },
]

const SectionHeading: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <>
    <span className={styles.mono}>{label}</span>
    <h3>{children}</h3>
  </>
)

const SpeakXCaseStudy: React.FC = () => {
  return (
    <article id="speak-x" className={styles.study}>
      <Label>Case study № 01</Label>
      <h2>Speak-X. The last chapter, moved to the front.</h2>

      <section id="overview">
        <SectionHeading label="01 / Overview">Three languages. One engine.</SectionHeading>
        <div>
          <p>
            Speak-X is the home of three language platforms: Pričaj Mađarski for Hungarian, Govori
            slovensko for Slovenian and English Please for British English. They are made for adults
            who need the language for something. An interview, a job, a move.
          </p>
          <p>
            On all three you speak from the first lesson. A few minutes a day with an AI tutor, by
            voice or by text, in the browser or on Telegram.
          </p>
        </div>
        <dl className={styles.figures}>
          {figures.map(figure => (
            <div key={figure.label} className="flex flex-col-reverse justify-end">
              <dt>{figure.label}</dt>
              <dd>{figure.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="problem">
        <SectionHeading label="02 / Problem">
          Conversation waits in the last chapter.
        </SectionHeading>
        <div>
          <p>A clerk at the consulate asks where you were born. In Hungarian.</p>
          <p>
            You know the answer. You know the words, too. You have read them more often than you
            would admit.
          </p>
          <p>Silence.</p>
          <p>
            Most people understand more than they can say, and most courses are in no hurry to
            change that. Conversation is kept for the last chapter.
          </p>
          <p className="font-bold">An adult with an interview this month will not read that far.</p>
          <p>
            The same goes for the first shift in Slovenia and the job interview in English. You need
            the sentences for this month. The textbook has them down for the last chapter.
          </p>
        </div>
      </section>

      <section id="solution">
        <SectionHeading label="03 / Solution">Chapter one is a conversation.</SectionHeading>
        <div>
          <p>We moved the last chapter to the front.</p>
          <p>
            You pick a situation (the citizenship interview, the job interview, the shift, the
            paperwork) and the tutor builds a short lesson around it. You answer out loud or in
            writing. It corrects you in the language you already speak, remembers where you slipped
            and reads the right answer aloud.
          </p>
          <p>Here’s what happens between conversations.</p>
          <ul className="list-disc pl-5 space-y-2">
            {aroundTheConversation.map(item => (
              <li key={item.title}>
                {item.title} {item.description}
              </li>
            ))}
          </ul>
          <p>
            Now the part we geek out about. <strong>All three platforms run on one engine.</strong>{' '}
            It handles lessons, words, review, idioms, progress, sign-in, subscriptions, and even
            the emails. Each language brings its own content, voice and look. The languages it
            explains in are packs, added one by one.
          </p>
          <p>
            Oh, and British English can be explained in Chinese (Simplified). It is on the list,
            right after Italian.
          </p>
        </div>
      </section>

      <section id="results">
        <SectionHeading label="04 / Results">
          The next language does not start from page one.
        </SectionHeading>
        <div>
          <p>
            Three platforms run on that engine, each with its own site, its own Telegram bot and its
            own prices.
          </p>
          <ul className="space-y-2">
            {platforms.map(platform => (
              <li key={platform.domain}>
                <span className="font-bold">{platform.name}.</span> {platform.detail}.{' '}
                <a
                  href={platform.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  {platform.domain}
                </a>
              </li>
            ))}
          </ul>
          <p className="font-bold">An improvement made for one language reaches all of them.</p>
          <p>
            No hockey-stick chart here. The numbers we can stand behind are the three at the top,
            and you can count them yourself on the site.
          </p>
        </div>
      </section>

      <section id="visit">
        <SectionHeading label="05 / Next chapter">
          The next chapter is not ours to pick.
        </SectionHeading>
        <div>
          <p>
            The next platform is decided by who asks for it. A language you cannot find, a school, a
            company with staff to teach.
          </p>
          <p>
            The clerk will still ask where you were born. We only moved the chapter where you
            answer.
          </p>
        </div>
        <div className={styles.actions}>
          <a href={SPEAK_X_URL} target="_blank" rel="noopener noreferrer" className={styles.button}>
            Open Speak-X <Arrow />
          </a>
          <Link href="/#contact" className={styles.link}>
            Talk to us <Arrow />
          </Link>
        </div>
      </section>
    </article>
  )
}

export default SpeakXCaseStudy
