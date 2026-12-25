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
 *   node .agents/skills/write-docs/scripts/upload-oss.mjs --prefix v3/core/multi-tenant ./a.webp ./b.webp
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_CDN_BASE_URL = 'https://static-docs.nocobase.com';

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
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, rawVal] = match;
    let value = rawVal.trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      const quote = value[0];
      value = value.slice(1, -1);
      if (quote === '"') {
        value = value
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\r')
          .replace(/\\t/g, '\t')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
      }
    } else {
      const commentIdx = value.indexOf(' #');
      if (commentIdx !== -1) {
        value = value.slice(0, commentIdx).trim();
      }
    }
    result[key] = value;
  }
  return result;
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

export function resolveConfig(env = process.env) {
  const accessKeyId = (env.OSS_ACCESS_KEY_ID || env.ALI_ACCESS_KEY_ID || '').trim();
  const accessKeySecret = (env.OSS_ACCESS_KEY_SECRET || env.ALI_ACCESS_KEY_SECRET || '').trim();
  const bucket = (env.OSS_BUCKET || env.ALI_OSS_BUCKET || '').trim();
  const region = normalizeRegion(env.OSS_REGION || env.ALI_OSS_REGION || '');
  const endpoint = (env.OSS_ENDPOINT || '').trim();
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

export function buildObjectKey({ section, prefix, fileName }) {
  const cleanName = String(fileName || '').replace(/^\/+/, '');
  if (!cleanName) {
    throw new Error('Target file name cannot be empty.');
  }
  let dir = '';
  if (prefix !== undefined && prefix !== null && String(prefix).trim() !== '') {
    dir = String(prefix).trim().replace(/^\/+|\/+$/g, '');
  } else if (section !== undefined && section !== null && String(section).trim() !== '') {
    const cleanSection = String(section).trim().replace(/^\/+|\/+$/g, '');
    dir = cleanSection.startsWith('v3/') || cleanSection === 'v3' ? cleanSection : `v3/${cleanSection}`;
  } else {
    throw new Error('Please specify --section <section> (e.g. manual, core, studio, apps) or --prefix <dir>.');
  }
  return dir ? `${dir}/${cleanName}` : cleanName;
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
    const url = new URL(config.endpoint);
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
    if (response.status === 409 && errText.includes('FileAlreadyExists')) {
      throw new Error(
        `OSS object already exists: ${objectKey}. Use a new filename to avoid overwriting CDN-cached assets, or pass --overwrite explicitly.`,
      );
    }
    throw new Error(`OSS upload failed (${response.status} ${response.statusText}) for ${objectKey}: ${errText}`);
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
  const options = {
    section: undefined,
    prefix: undefined,
    name: undefined,
    envPath: undefined,
    overwrite: false,
    dryRun: false,
    json: false,
    help: false,
    files: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '-s' || arg === '--section') {
      options.section = argv[++i];
    } else if (arg === '-p' || arg === '--prefix') {
      options.prefix = argv[++i];
    } else if (arg === '--name') {
      options.name = argv[++i];
    } else if (arg === '--env') {
      options.envPath = argv[++i];
    } else if (arg === '--overwrite') {
      options.overwrite = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      options.files.push(arg);
    }
  }

  return options;
}

function printHelp() {
  console.log(`Upload documentation images to Alibaba Cloud OSS and output CDN URLs.

Usage:
  node .agents/skills/write-docs/scripts/upload-oss.mjs --section <section> [options] <file...>

Options:
  -s, --section <name>   Docs section under v3/ (e.g. manual, core, studio, apps, core/multi-tenant)
  -p, --prefix <dir>     Custom OSS directory prefix (overrides --section, e.g. v3/manual/settings)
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
  OSS_ENDPOINT           Optional custom endpoint
  OSS_SECURITY_TOKEN     Optional STS security token
`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  if (options.files.length === 0) {
    throw new Error('No input files specified. Run with --help for usage.');
  }
  if (options.name && options.files.length > 1) {
    throw new Error('--name can only be used when uploading a single file.');
  }

  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = findRepoRoot(scriptDir);
  const envPath = options.envPath ? path.resolve(options.envPath) : path.join(repoRoot, '.env');
  loadEnvFile(envPath, process.env);

  const config = resolveConfig(process.env);
  if (!options.dryRun) {
    validateConfig(config);
  }

  const results = [];
  for (const filePath of options.files) {
    const fileName = options.name || path.basename(filePath);
    const objectKey = buildObjectKey({
      section: options.section,
      prefix: options.prefix,
      fileName,
    });
    const result = await uploadFileToOss({
      filePath,
      objectKey,
      config,
      overwrite: options.overwrite,
      dryRun: options.dryRun,
    });
    results.push(result);
  }

  if (options.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    for (const item of results) {
      console.log(item.url);
    }
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
