import { currentDatetimeString, XrpcResponseError } from '@atproto/lex'
import { SpaceClient, SpaceManager, personalspace } from '@atproto/lex-space'
import { dev } from './lexicons/index.js'
import { getAuthenticatedClient } from './session.js'

const vaultSchema = dev.atprotospaces.notes.vault
const noteSchema = dev.atprotospaces.notes.note

function parseArgs(argv: string[]) {
  const [command = 'help', ...rest] = argv
  const positional: string[] = []
  let tags: string[] | undefined

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]
    if (arg === '--tags' && i + 1 < rest.length) {
      tags = rest[++i]
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    } else {
      positional.push(arg)
    }
  }

  return { command, positional, tags }
}

function printHelp(): void {
  console.log(`
Personal Space Notes CLI (ATProto Spaces + Eurosky)

Usage:
  npm run notes -- <command> [options]

Commands:
  init                              Create (or open) your personal notes space
  add <title> <body> [--tags a,b]   Save a private note in your personal space
  list                              List all private notes in your space
  get <rkey>                        Read a specific note by its record key
  delete <rkey>                     Delete a note by its record key
  info                              Show your space URI and policy details
  help                              Show this help message
`)
}

async function openOrCreateSpace() {
  const client = await getAuthenticatedClient()

  try {
    const space = await SpaceClient.createSpace(client.agent, vaultSchema, {
      policy: personalspace.policy.$build({}),
    })
    return { client, space, created: true }
  } catch (err) {
    if (err instanceof XrpcResponseError && err.error === 'SpaceAlreadyExists') {
      const space = SpaceClient.openSpace(
        vaultSchema,
        { authority: client.assertDid },
        { agent: client.agent }
      )
      return { client, space, created: false }
    }
    throw err
  }
}

function openExistingSpace(client: Awaited<ReturnType<typeof getAuthenticatedClient>>) {
  return SpaceClient.openSpace(
    vaultSchema,
    { authority: client.assertDid },
    { agent: client.agent }
  )
}

async function main(): Promise<void> {
  const { command, positional, tags } = parseArgs(process.argv.slice(2))

  if (command === 'help' || command === '--help' || command === '-h') {
    printHelp()
    return
  }

  if (command === 'init') {
    const { space, created } = await openOrCreateSpace()
    console.log(created ? 'Personal space created!' : 'Personal space already exists.')
    console.log(`Space URI: ${space.uri}`)
    return
  }

  const client = await getAuthenticatedClient()
  const space = openExistingSpace(client)

  switch (command) {
    case 'add': {
      const [title, body] = positional
      if (!title || !body) {
        console.error('Usage: npm run notes -- add "<title>" "<body>" [--tags tag1,tag2]')
        process.exitCode = 1
        return
      }
      const note = noteSchema.$build({
        title,
        body,
        ...(tags?.length ? { tags } : {}),
        createdAt: currentDatetimeString(),
      })
      const { uri, cid } = await space.create(note)
      console.log('Private note saved!')
      console.log(`URI: ${uri}`)
      console.log(`CID: ${cid}`)
      break
    }

    case 'list': {
      let count = 0
      for await (const item of space.listAll(noteSchema.$type)) {
        count++
        const rkey = item.rkey
        if (item.valid) {
          const tagText = item.value.tags?.length ? ` [${item.value.tags.join(', ')}]` : ''
          console.log(`- ${rkey}: ${item.value.title}${tagText} (${item.value.createdAt})`)
        } else {
          console.log(`- ${rkey}: <invalid record>`)
        }
      }
      if (count === 0) {
        console.log('No notes found yet. Add one with: npm run notes -- add "Title" "Body"')
      }
      break
    }

    case 'get': {
      const [rkey] = positional
      if (!rkey) {
        console.error('Usage: npm run notes -- get <rkey>')
        process.exitCode = 1
        return
      }
      const { value, uri } = await space.get(noteSchema.$type, { rkey })
      console.log(`URI: ${uri}`)
      console.log(`Title: ${value.title}`)
      console.log(`Created: ${value.createdAt}`)
      if (value.tags?.length) {
        console.log(`Tags: ${value.tags.join(', ')}`)
      }
      console.log(`\n${value.body}`)
      break
    }

    case 'delete': {
      const [rkey] = positional
      if (!rkey) {
        console.error('Usage: npm run notes -- delete <rkey>')
        process.exitCode = 1
        return
      }
      await space.delete(noteSchema.$type, { rkey })
      console.log(`Deleted note ${rkey}.`)
      break
    }

    case 'info': {
      const manager = new SpaceManager(space.agent, space.uri)
      const details = await manager.getSpace()
      console.log(`DID: ${client.assertDid}`)
      console.log(`Space URI: ${space.uri}`)
      console.log(`Policy: ${JSON.stringify(details.policy, null, 2)}`)
      break
    }

    default:
      console.error(`Unknown command: ${command}`)
      printHelp()
      process.exitCode = 1
  }
}

main().catch((err) => {
  console.error('Error:', err instanceof Error ? err.message : err)
  process.exitCode = 1
})
