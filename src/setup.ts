import * as cli from '@actions/exec'
import * as core from '@actions/core'
import * as tc from '@actions/tool-cache'
import * as cache from '@actions/cache'

const ucmVersion = core.getInput('version')
const unisonGithubRepo = 'https://github.com/unisonweb/unison'

function getArch(arch: string): string {
  if (arch === 'x64') {
    return 'x64'
  } else if (arch === 'arm' || arch === 'arm64') {
    return 'arm64'
  } else {
    throw new Error(`Unison setup does not have support for the ${arch} architecture`)
  }
}

function getOS(platform: string): string {
  if (platform === 'linux') {
    return 'linux'
  } else if (platform === 'darwin') {
    return 'macos'
  } else {
    throw new Error(`Unison setup does not have support for the ${platform} platform`)
  }
}

async function execOutput(cmd: string, ...args: string[]): Promise<string> {
  let output = ''
  const options = {
    listeners: {
      stdout: (data: Buffer) => {
        output += data.toString()
      },
    },
  }
  await cli.exec(cmd, args.filter(Boolean), options)
  return output.trim()
}

async function downloadUCM(): Promise<string> {
  const architecture = getArch(process.arch)
  const operatingSystem = getOS(process.platform)
  const urlEncodedVersion = encodeURIComponent(`release/${ucmVersion}`)
  const downloadURL = `${unisonGithubRepo}/releases/download/${urlEncodedVersion}/ucm-${operatingSystem}-${architecture}.tar.gz`
  const downloaded = await tc.downloadTool(downloadURL)
  core.info("Download UCM result : " + downloaded)
  const archive = `${downloaded}.tar.gz`
  await cli.exec('mv', [downloaded, archive])
  const unisonDir = "unison"
  if (archive.endsWith('.tar.gz')) {
    await cli.exec("mkdir", [unisonDir])
    await cli.exec('tar', ['-xzf', archive, "--directory", unisonDir])
  }
  return unisonDir
}

async function ucm(...args: string[]): Promise<string> {
  const previous = tc.find('ucm', ucmVersion)
  if (previous) {
    core.addPath(previous)
  } else {
    const unisonDir = await downloadUCM()
    const binaryName = "unison"
    const ucmCached = await tc.cacheDir(unisonDir, binaryName, 'ucm', ucmVersion)
    core.addPath(ucmCached)
  }

  return execOutput('ucm', ...args)
}

async function run(): Promise<void> {
  try {
    if (!core.getBooleanInput("disableCache")){
      await core.group("Restoring Unison codebase cache", async () => {
        const result = await cache.restoreCache(["~/.unison"], "unison")
        core.setOutput("ucm-cache-restored", result != undefined)
      })
    }
    await core.group('Install UCM', async () => {
      await ucm('--version')
      core.setOutput('ucm-version', ucmVersion)
    })
    // Enabling auto-migration in Unison
    await cli.exec('echo UNISON_MIGRATION="auto" >> $GITHUB_ENV')
  } finally { }
}

run()
