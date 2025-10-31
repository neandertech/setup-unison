import * as cli from '@actions/exec'
import * as core from '@actions/core'
import * as tc from '@actions/tool-cache'
import * as fs from 'node:fs'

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
  let ucmBinary = ''
  const downloaded = await tc.downloadTool(downloadURL)
  console.log(downloaded)
  const archive = `${downloaded}.tar.gz`
  await cli.exec('mv', [downloaded, archive])
  fs.readdir('.', (err, files) => { files.forEach((file) => { console.log(file)})})
  ucmBinary = archive
  if (!ucmBinary) core.setFailed(`Couldn't download UCM`)
  if (ucmBinary.endsWith('.tar.gz')) {
    await cli.exec('tar', ['-xz', ucmBinary])
    ucmBinary = "ucm"
  }
  return ucmBinary
}

async function ucm(...args: string[]): Promise<string> {
  const previous = tc.find('ucm', ucmVersion)
  if (previous) {
    core.addPath(previous)
  } else {
    const ucmBinary = await downloadUCM()
    const binaryName = "ucm"
    const ucmCached = await tc.cacheFile(ucmBinary, binaryName, 'ucm', ucmVersion)
    core.addPath(ucmCached)
  }

  return execOutput('ucm', ...args)
}

async function run(): Promise<void> {
  try {
    await core.group('Install UCM', async () => {
      await ucm('--version')
      core.setOutput('ucm-version', ucmVersion)
    })
  } finally { }
}

run()
