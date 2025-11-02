// adapted from https://github.com/c-hive/gha-npm-cache/blob/1d899ca6403e4536a2855679ab78f5b89a870863/src/save.js

import * as cache from '@actions/cache'
import * as core from '@actions/core'

// This should catch some EBADF errors seen in the post cache step.
// Same as https://github.com/actions/cache/blob/0638051e9af2c23d10bb70fa9beffcad6cff9ce3/src/save.ts#L10
process.on('uncaughtException', e => core.info(`[warning] ${e.message}`))


async function run(): Promise<void> {
  try {
    if (!core.getBooleanInput("disableCache")){
      core.info(`Caching Unison codebase`)
      const cacheId = await cache.saveCache(["~/.unison"], "unison")
      core.info("cache identifier: " + cacheId)
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    core.info(`[warning] Caught ${msg}, ignoring it`)
  }

  // Explicit termination to make sure we don't hang with some dangling promises.
  // Same as https://github.com/actions/cache/blob/0c45773b623bea8c8e75f6c82b208c3cf94ea4f9/src/saveImpl.ts#L116-L123
  process.exit(0)
}

run()
