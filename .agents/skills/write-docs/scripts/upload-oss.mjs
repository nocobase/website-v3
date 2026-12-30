#!/usr/bin/env node
/**
 * Upload documentation images (screenshots / diagrams) to Alibaba Cloud OSS
 * and print their CDN URLs.
 *
 * Loads credentials and config from the repository root `.env` (or `--env <path>`).
 * Uses only Node.js built-in modules — no extra dependencies required.
 *
 * Usage:
 *   node .agents/skills/write-docs/scripts/upload-oss.mjs --section manual ./shot-zh.webp
 *   node .agents/skills/write-docs/scripts/upload-oss.mjs --prefix v3/develop/app/server ./a.webp ./b.webp
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs as nodeParseArgs, parseEnv } from 'node:util';

const DEFAULT_CDN_BASE_URL = 'https://static-docs.nocobase.com';

export const ALLOWED_SECTIONS = Object.freeze(['manual', 'develop', 'core', 'studio', 'apps']);

const MIME_TYPES = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const VALUE_OPTIONS = new Set(['-s', '--section', '-p', '--prefix', '--name', '--env']);

export function findRepoRoot(startDir) {
  let current = path.resolve(startDir);
  while (true) {
    if (
      fs.existsSync(path.join(current, 'pnpm-workspace.yaml')) ||
      fs.existsSync(path.join(current, '.git'))
    ) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return path.resolve(startDir);
    }
    current = parent;
  }
}

export function parseDotEnv(content) {
  return parseEnv(content);
}

export function loadEnvFile(envPath, targetEnv = process.env) {
  if (!fs.existsSync(envPath)) {
    return { loaded: false, path: envPath };
  }
  const parsed = parseDotEnv(fs.readFileSync(envPath, 'utf8'));
  for (const [key, value] of Object.entries(parsed)) {
    if (targetEnv[key] === undefined || targetEnv[key] === '') {
      targetEnv[key] = value;
    }
  }
  return { loaded: true, path: envPath };
}

export function normalizeRegion(region) {
  const trimmed = String(region || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('oss-') ? trimmed : `oss-${trimmed}`;
}

export function normalizeEndpoint(endpoint) {
  const trimmed = String(endpoint || '').trim();
  if (!trimmed) return '';
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function resolveConfig(env = process.env) {
  const accessKeyId = (env.OSS_ACCESS_KEY_ID || env.ALI_ACCESS_KEY_ID || '').trim();
  const accessKeySecret = (env.OSS_ACCESS_KEY_SECRET || env.ALI_ACCESS_KEY_SECRET || '').trim();
  const bucket = (env.OSS_BUCKET || env.ALI_OSS_BUCKET || '').trim();
  const region = normalizeRegion(env.OSS_REGION || env.ALI_OSS_REGION || '');
  const endpoint = normalizeEndpoint(env.OSS_ENDPOINT || '');
  const cdnBaseUrl = (env.OSS_CDN_BASE_URL || DEFAULT_CDN_BASE_URL).trim().replace(/\/+$/, '');
  const securityToken = (env.OSS_SECURITY_TOKEN || env.ALI_SECURITY_TOKEN || '').trim();

  return {
    accessKeyId,
    accessKeySecret,
    bucket,
    region,
    endpoint,
    cdnBaseUrl,
    securityToken,
  };
}

export function validateConfig(config) {
  const missing = [];
  if (!config.accessKeyId) missing.push('OSS_ACCESS_KEY_ID (or ALI_ACCESS_KEY_ID)');
  if (!config.accessKeySecret) missing.push('OSS_ACCESS_KEY_SECRET (or ALI_ACCESS_KEY_SECRET)');
  if (!config.bucket) missing.push('OSS_BUCKET (or ALI_OSS_BUCKET)');
  if (!config.region && !config.endpoint) missing.push('OSS_REGION (or ALI_OSS_REGION / OSS_ENDPOINT)');
  if (missing.length > 0) {
    throw new Error(`Missing required OSS configuration in .env or environment: ${missing.join(', ')}`);
  }
}

export function detectContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function validatePathSegments(rawPath, label) {
  if (rawPath.includes('\\')) {
    throw new Error(`Invalid ${label}: backslashes are not allowed (${rawPath}).`);
  }
  const segments = rawPath.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') {
      throw new Error(`Invalid ${label}: path traversal or empty segment is not allowed (${rawPath}).`);
    }
  }
  return segments;
}

export function buildObjectKey({ section, prefix, fileName }) {
  const cleanName = String(fileName || '').trim();
  if (!cleanName || cleanName.includes('/') || cleanName.includes('\\') || cleanName === '.' || cleanName === '..') {
    throw new Error(`Invalid target filename: ${fileName}`);
  }

  let dir = '';
  if (prefix !== undefined && prefix !== null && String(prefix).trim() !== '') {
    dir = String(prefix).trim().replace(/^\/+|\/+$/g, '');
  } else if (section !== undefined && section !== null && String(section).trim() !== '') {
    const cleanSection = String(section).trim().replace(/^\/+|\/+$/g, '');
    dir = cleanSection.startsWith('v3/') || cleanSection === 'v3' ? cleanSection : `v3/${cleanSection}`;
  } else {
    throw new Error(
      `Please specify --section <section> (${ALLOWED_SECTIONS.join(', ')}) or --prefix v3/<section>[/...].`,
    );
  }

  const segments = validatePathSegments(dir, 'target directory');
  if (segments[0] !== 'v3' || segments.length < 2 || !ALLOWED_SECTIONS.includes(segments[1])) {
    throw new Error(
      `Target path must be under v3/<section>/ where <section> is one of: ${ALLOWED_SECTIONS.join(', ')} (got "${dir}").`,
    );
  }

  return `${segments.join('/')}/${cleanName}`;
}

export function planUploads({ files, section, prefix, name }) {
  if (files.length === 0) {
    throw new Error('No input files specified. Run with --help for usage.');
  }
  if (name && files.length > 1) {
    throw new Error('--name can only be used when uploading a single file.');
  }

  const plans = [];
  const seenKeys = new Map();

  for (const filePath of files) {
    const fileName = name || path.basename(filePath);
    const objectKey = buildObjectKey({ section, prefix, fileName });
    if (seenKeys.has(objectKey)) {
      throw new Error(
        `Duplicate target OSS object key "${objectKey}" for "${seenKeys.get(objectKey)}" and "${filePath}". Rename one of the files before uploading.`,
      );
    }
    seenKeys.set(objectKey, filePath);
    plans.push({ filePath, objectKey });
  }

  return plans;
}

export function encodeObjectKeyPath(objectKey) {
  return objectKey
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function buildUploadUrl(config, objectKey) {
  const encodedPath = encodeObjectKeyPath(objectKey);
  if (config.endpoint) {
    const url = new URL(normalizeEndpoint(config.endpoint));
    if (!url.hostname.startsWith(`${config.bucket}.`) && !/^(127\.0\.0\.1|localhost)$/.test(url.hostname)) {
      url.hostname = `${config.bucket}.${url.hostname}`;
    }
    url.pathname = `/${encodedPath}`;
    return url.toString();
  }
  return `https://${config.bucket}.${config.region}.aliyuncs.com/${encodedPath}`;
}

export function buildCdnUrl(cdnBaseUrl, objectKey) {
  const base = String(cdnBaseUrl || DEFAULT_CDN_BASE_URL).replace(/\/+$/, '');
  return `${base}/${encodeObjectKeyPath(objectKey)}`;
}

export function signOssV1({
  method,
  contentMd5 = '',
  contentType = '',
  date,
  ossHeaders = {},
  bucket,
  objectKey,
  accessKeyId,
  accessKeySecret,
}) {
  const canonicalizedHeaders = Object.entries(ossHeaders)
    .map(([k, v]) => [k.toLowerCase().trim(), String(v).trim()])
    .filter(([k]) => k.startsWith('x-oss-'))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}:${v}\n`)
    .join('');

  const canonicalizedResource = `/${bucket}/${objectKey}`;
  const stringToSign = [
    method.toUpperCase(),
    contentMd5,
    contentType,
    date,
    `${canonicalizedHeaders}${canonicalizedResource}`,
  ].join('\n');

  const signature = crypto
    .createHmac('sha1', accessKeySecret)
    .update(stringToSign, 'utf8')
    .digest('base64');

  return {
    authorization: `OSS ${accessKeyId}:${signature}`,
    stringToSign,
  };
}

export function parseOssErrorXml(xmlText) {
  const text = String(xmlText || '');
  const pick = (tag) => {
    const match = text.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'));
    return match ? match[1].trim() : '';
  };
  return {
    code: pick('Code'),
    message: pick('Message'),
    requestId: pick('RequestId'),
  };
}

export async function uploadFileToOss({
  filePath,
  objectKey,
  config,
  overwrite = false,
  dryRun = false,
  fetchImpl = fetch,
}) {
  const resolvedPath = path.resolve(filePath);
  if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
    throw new Error(`File not found: ${filePath}`);
  }

  const body = fs.readFileSync(resolvedPath);
  const contentType = detectContentType(resolvedPath);
  const cdnUrl = buildCdnUrl(config.cdnBaseUrl, objectKey);

  if (dryRun) {
    return {
      file: filePath,
      objectKey,
      url: cdnUrl,
      size: body.length,
      contentType,
      dryRun: true,
    };
  }

  const contentMd5 = crypto.createHash('md5').update(body).digest('base64');
  const date = new Date().toUTCString();
  const ossHeaders = {};
  if (!overwrite) {
    ossHeaders['x-oss-forbid-overwrite'] = 'true';
  }
  if (config.securityToken) {
    ossHeaders['x-oss-security-token'] = config.securityToken;
  }

  const { authorization } = signOssV1({
    method: 'PUT',
    contentMd5,
    contentType,
    date,
    ossHeaders,
    bucket: config.bucket,
    objectKey,
    accessKeyId: config.accessKeyId,
    accessKeySecret: config.accessKeySecret,
  });

  const uploadUrl = buildUploadUrl(config, objectKey);
  const response = await fetchImpl(uploadUrl, {
    method: 'PUT',
    headers: {
      Date: date,
      'Content-Type': contentType,
      'Content-MD5': contentMd5,
      Authorization: authorization,
      ...ossHeaders,
    },
    body,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const { code, message, requestId } = parseOssErrorXml(errText);
    if (response.status === 409 && code === 'FileAlreadyExists') {
      throw new Error(
        `OSS object already exists: ${objectKey}. Use a new filename to avoid overwriting CDN-cached assets, or pass --overwrite explicitly.`,
      );
    }
    const details = [
      code && `Code=${code}`,
      message && `Message=${message}`,
      requestId && `RequestId=${requestId}`,
    ]
      .filter(Boolean)
      .join(', ');
    throw new Error(
      `OSS upload failed (${response.status} ${response.statusText}) for ${objectKey}${details ? `: ${details}` : ''}`,
    );
  }

  return {
    file: filePath,
    objectKey,
    url: cdnUrl,
    size: body.length,
    contentType,
    etag: response.headers.get('etag') || undefined,
  };
}

export function parseArgs(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') break;
    if (VALUE_OPTIONS.has(arg)) {
      const next = argv[i + 1];
      if (next === undefined || next === '' || next.startsWith('-')) {
        throw new Error(`Option "${arg}" requires a value.`);
      }
      i += 1;
    }
  }

  const { values, positionals } = nodeParseArgs({
    args: argv,
    allowPositionals: true,
    strict: true,
    options: {
      section: { type: 'string', short: 's' },
      prefix: { type: 'string', short: 'p' },
      name: { type: 'string' },
      env: { type: 'string' },
      overwrite: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  for (const [optName, optValue] of [
    ['--section', values.section],
    ['--prefix', values.prefix],
    ['--name', values.name],
    ['--env', values.env],
  ]) {
    if (optValue !== undefined && (optValue.trim() === '' || optValue.startsWith('-'))) {
      throw new Error(`Option "${optName}" requires a valid value.`);
    }
  }

  return {
    section: values.section,
    prefix: values.prefix,
    name: values.name,
    envPath: values.env,
    overwrite: Boolean(values.overwrite),
    dryRun: Boolean(values['dry-run']),
    json: Boolean(values.json),
    help: Boolean(values.help),
    files: positionals,
  };
}

export async function runUploads({
  plans,
  config,
  overwrite = false,
  dryRun = false,
  json = false,
  fetchImpl = fetch,
  writeStdout = (line) => console.log(line),
  writeStderr = (line) => console.error(line),
}) {
  const results = [];
  let failed = false;

  for (const { filePath, objectKey } of plans) {
    try {
      const item = await uploadFileToOss({
        filePath,
        objectKey,
        config,
        overwrite,
        dryRun,
        fetchImpl,
      });
      results.push(item);
      if (!json) {
        writeStdout(item.url);
      }
    } catch (err) {
      failed = true;
      results.push({
        file: filePath,
        objectKey,
        error: err.message,
      });
      writeStderr(`Error: ${err.message}`);
      break;
    }
  }

  if (json) {
    writeStdout(JSON.stringify(results, null, 2));
  }

  return { results, failed };
}

function printHelp() {
  console.log(`Upload documentation images to Alibaba Cloud OSS and output CDN URLs.

Usage:
  node .agents/skills/write-docs/scripts/upload-oss.mjs --section <section> [options] <file...>

Options:
  -s, --section <name>   Docs section under v3/ (${ALLOWED_SECTIONS.join(', ')}, or subpath e.g. develop/app/server)
  -p, --prefix <dir>     Custom OSS directory prefix under v3/<section>/ (overrides --section)
  --name <filename>      Custom target filename (only valid when uploading a single file)
  --overwrite            Allow overwriting an existing OSS object (default: forbidden)
  --dry-run              Show target OSS keys and CDN URLs without uploading
  --json                 Output results as JSON
  --env <path>           Path to .env file (default: <repo-root>/.env)
  -h, --help             Show this help message

Environment variables (loaded from repo root .env):
  OSS_ACCESS_KEY_ID      (or ALI_ACCESS_KEY_ID)
  OSS_ACCESS_KEY_SECRET  (or ALI_ACCESS_KEY_SECRET)
  OSS_BUCKET             (or ALI_OSS_BUCKET)
  OSS_REGION             (or ALI_OSS_REGION, e.g. cn-beijing or oss-cn-beijing)
  OSS_CDN_BASE_URL       Optional, default: https://static-docs.nocobase.com
  OSS_ENDPOINT           Optional custom endpoint (e.g. https://oss-cn-beijing.aliyuncs.com)
  OSS_SECURITY_TOKEN     Optional STS security token
`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const plans = planUploads({
    files: options.files,
    section: options.section,
    prefix: options.prefix,
    name: options.name,
  });

  const scriptDir = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));
  const repoRoot = findRepoRoot(scriptDir);
  const envPath = options.envPath ? path.resolve(options.envPath) : path.join(repoRoot, '.env');
  loadEnvFile(envPath, process.env);

  const config = resolveConfig(process.env);
  if (!options.dryRun) {
    validateConfig(config);
  }

  const { failed } = await runUploads({
    plans,
    config,
    overwrite: options.overwrite,
    dryRun: options.dryRun,
    json: options.json,
  });

  if (failed) {
    process.exit(1);
  }
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
  }
}

if (isDirectExecution()) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
