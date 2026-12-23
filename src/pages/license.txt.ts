import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { dependencies } from '../../package.json'
import license from '../../LICENSE.md?raw'

export async function GET() {
  const notices = new Map<string, string[]>()
  for (const name of Object.keys(dependencies)) {
    const text = (await readFile(join('node_modules', name, 'LICENSE'), 'utf8')).trim()
    const names = notices.get(text)
    if (names) names.push(name)
    else notices.set(text, [name])
  }

  const sections = [license.trim(), 'Third-Party Licenses']
  for (const [text, names] of notices) sections.push(names.join(', ') + '\n\n' + text)
  return new Response(sections.join('\n\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
