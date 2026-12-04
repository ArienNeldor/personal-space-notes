# Personal Space Notes (ATProto Spaces + Eurosky)

A playground for exploring **AT Protocol Spaces** (permissioned, non-public data containers on ATProto) using TypeScript and **Eurosky** infrastructure.

This CLI creates a private `personalspace` (`dev.atprotospaces.notes.vault`) on your Personal Data Server (PDS) and lets you create, list, read, and delete private notes (`dev.atprotospaces.notes.note`) that stay outside the public firehose.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Generate TypeScript bindings from Lexicon schemas (optional, already generated in `src/lexicons/`):
   ```bash
   npm run lex:build
   ```

3. Configure your Eurosky / ATProto credentials:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your handle (`ATPROTO_IDENTIFIER`), PDS URL (`ATPROTO_SERVICE`), and account password (`ATPROTO_PASSWORD`).

   > **Note:** ATProto Spaces public beta currently requires your full account password or OAuth; app passwords are not supported yet.

## Usage

```bash
# Create (or open) your personal notes space
npm run notes -- init

# Save a private note
npm run notes -- add "First note" "Testing ATProto Spaces on Eurosky" --tags eurosky,test

# List all notes in your space
npm run notes -- list

# Read a note by its rkey
npm run notes -- get <rkey>

# Delete a note by its rkey
npm run notes -- delete <rkey>

# Show space URI and policy details
npm run notes -- info
```
