import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { GetObjectCommand, paginateListObjectsV2, S3Client } from '@aws-sdk/client-s3';
import nextEnv from '@next/env';

const projectDirectory = process.cwd();
const nextExecutable = createRequire(import.meta.url).resolve('next/dist/bin/next');
const requiredSettings = ['R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'];
const authorsKey = 'metadata/authors.json';
const imageExtensions = new Set(['.apng', '.avif', '.bmp', '.gif', '.ico', '.jpeg', '.jpg', '.png', '.webp']);

function isSafeRelativePath(path) {
  return !/[\\\u0000-\u001f\u007f]/.test(path) &&
    path.split('/').every((part) => part && part !== '.' && part !== '..');
}

function readPrefix(name, fallback) {
  const prefix = (process.env[name]?.trim() || fallback).replace(/^\/+|\/+$/g, '');
  if (!isSafeRelativePath(prefix)) throw new Error(`${name} must be a valid R2 folder prefix.`);
  return `${prefix}/`;
}

function readR2Config() {
  const values = requiredSettings.map((name) => process.env[name]?.trim());
  const missing = requiredSettings.filter((_, index) => !values[index]);
  if (missing.length) throw new Error(`Incomplete R2 configuration. Set ${missing.join(', ')}.`);

  const [endpoint, bucket, accessKeyId, secretAccessKey] = values;
  const imagesPrefix = readPrefix('R2_IMAGES_PREFIX', 'assets/images/essays/');
  const authorImagesPrefix = 'assets/images/authors/';
  const imagePrefixes = [imagesPrefix, authorImagesPrefix, 'assets/images/meetings/', 'assets/images/defualt_og.png'].filter(
    (prefix, index, prefixes) => !prefixes.some(
      (other, otherIndex) => otherIndex !== index && prefix.startsWith(other) &&
        (prefix !== other || otherIndex < index),
    ),
  );
  return {
    bucket,
    clientOptions: {
      region: 'auto',
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    },
    essaysPrefix: readPrefix('R2_ESSAYS_PREFIX', 'essays/'),
    imagePrefixes,
  };
}

async function downloadObject(client, bucket, key, file) {
  const { Body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!Body) throw new Error('MissingObjectBody');
  await pipeline(Body, createWriteStream(file, { flags: 'wx' }));
}

async function downloadPrefix(client, bucket, prefix, directory, destinationForKey) {
  let count = 0;
  let objectKey;

  try {
    for await (const page of paginateListObjectsV2({ client }, { Bucket: bucket, Prefix: prefix })) {
      for (const { Key } of page.Contents ?? []) {
        if (!Key?.startsWith(prefix)) continue;
        const destination = destinationForKey(Key, Key.slice(prefix.length));
        if (!destination) continue;
        objectKey = Key;
        if (!isSafeRelativePath(destination)) throw new Error('InvalidObjectPath');
        const file = join(directory, destination);
        await mkdir(dirname(file), { recursive: true });
        await downloadObject(client, bucket, Key, file);
        objectKey = undefined;
        count++;
      }
    }
  } catch (error) {
    const target = objectKey ? `download ${JSON.stringify(objectKey)}` : `list or stage files under ${JSON.stringify(prefix)}`;
    const reason = error?.code ?? (error?.name === 'Error' ? undefined : error?.name);
    throw new Error(`Could not ${target} from R2${reason ? ` (${reason})` : ''}.`);
  }

  return count;
}

function runNext(mode, args, contentEnv) {
  const env = { ...process.env, ...contentEnv };
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [nextExecutable, mode, ...args], {
      env,
      stdio: 'inherit',
    });
    const stop = (signal) => child.kill(signal);
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    child.once('error', reject);
    child.once('close', () => {
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
    });
    child.once('exit', (code, signal) => {
      if (code === 0 || signal === 'SIGINT' || signal === 'SIGTERM') resolve();
      else reject(new Error(`Next.js ${mode} exited with ${signal ?? `status ${code}`}.`));
    });
  });
}

async function build() {
  const args = process.argv.slice(2);
  const mode = args[0] === '--dev' ? 'dev' : 'build';
  if (mode === 'dev') args.shift();
  nextEnv.loadEnvConfig(projectDirectory, mode === 'dev');
  const config = readR2Config();

  const snapshot = await mkdtemp(join(tmpdir(), 'dei-r2-build-'));
  const essaysDirectory = join(snapshot, 'essays');
  const meetingsDirectory = join(snapshot, 'meetings');
  const authorsFile = join(snapshot, 'authors.json');
  let imagesDirectory = join(snapshot, 'images');
  let devImagesDirectory;
  const client = new S3Client(config.clientOptions);

  try {
    try {
      await downloadObject(client, config.bucket, authorsKey, authorsFile);
    } catch (error) {
      const status = error?.$metadata?.httpStatusCode;
      throw new Error(`Could not download ${authorsKey} from R2${status ? ` (HTTP ${status})` : ''}.`);
    }
    await mkdir(essaysDirectory);
    const essays = await downloadPrefix(client, config.bucket, config.essaysPrefix, essaysDirectory,
      (_key, filename) => !filename.includes('/') && filename.endsWith('.md')
        ? filename.replace(/^essays_/, '')
        : undefined);
    await mkdir(meetingsDirectory);
    const meetings = await downloadPrefix(client, config.bucket, 'meetings/', meetingsDirectory,
      (_key, filename) => !filename.includes('/') && /\.(md|json)$/.test(filename) ? filename : undefined);
    if (mode === 'dev') {
      const devImagesRoot = join(projectDirectory, 'public', 'r2-dev-images');
      await mkdir(devImagesRoot, { recursive: true });
      devImagesDirectory = await mkdtemp(join(devImagesRoot, 'session-'));
      imagesDirectory = devImagesDirectory;
    } else {
      await mkdir(imagesDirectory);
    }

    let images = 0;
    for (const prefix of config.imagePrefixes) {
      images += await downloadPrefix(client, config.bucket, prefix, imagesDirectory,
        (key) => (prefix.endsWith('/') || key === prefix) && imageExtensions.has(extname(key).toLowerCase()) ? key : undefined);
    }
    console.log(`Staged author profiles, ${essays} essays, ${meetings} meetings, and ${images} images from R2.`);

    const contentEnv = {
      DEI_R2_AUTHORS_FILE: authorsFile,
      DEI_R2_ESSAYS_DIRECTORY: essaysDirectory,
      DEI_R2_MEETINGS_DIRECTORY: meetingsDirectory,
      DEI_R2_IMAGES_DIRECTORY: imagesDirectory,
    };
    if (devImagesDirectory) {
      await runNext(mode, args, {
        ...contentEnv,
        DEI_R2_DEV_IMAGE_DIRECTORY: basename(devImagesDirectory),
        DEI_R2_DEV_IMAGE_PREFIXES: JSON.stringify(config.imagePrefixes.map((prefix) => prefix.split('/').map((part) =>
          encodeURIComponent(part).replace(/[()*]/g, (character) =>
            `%${character.charCodeAt(0).toString(16)}`)).join('/'))),
      });
    } else {
      await runNext(mode, args, contentEnv);
      const outputDirectory = join(projectDirectory, 'out');
      await rm(join(outputDirectory, 'r2-dev-images'), { recursive: true, force: true });
      await cp(imagesDirectory, outputDirectory, { recursive: true });
    }
  } finally {
    client.destroy();
    if (devImagesDirectory) await rm(devImagesDirectory, { recursive: true, force: true });
    await rm(snapshot, { recursive: true, force: true });
  }
}

build().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
