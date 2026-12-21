import Workspace from '../_components/guide/Workspace'
import { pageMetadata } from '../metadata'

export const metadata = pageMetadata({
  path: '/guide',
  title: 'Free product guide · Tisacode',
  description:
    'Turn an idea, a stuck product or a slow process into a small test. Bring back the result and decide what to do next.',
  image: '/images/og-rewired.png',
  alt: 'Tisacode’s orange and chrome invention machine.',
})

export default function GuidePage() {
  return <Workspace />
}
