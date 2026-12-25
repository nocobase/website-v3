import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  buildCdnUrl,
  buildObjectKey,
  buildUploadUrl,
  loadEnvFile,
  normalizeRegion,
  parseArgs,
  parseDotEnv,
  resolveConfig,
  signOssV1,
  uploadFileToOss,
} from './upload-oss.mjs';

test('parseDotEnv parses comments, quotes, export prefix and inline comments', () => {
  const parsed = parseDotEnv(`
# comment
OSS_ACCESS_KEY_ID=ak_123
export OSS_ACCESS_KEY_SECRET="sec\\"ret"
OSS_BUCKET='my-bucket'
OSS_REGION=cn-beijing # inline comment
EMPTY=
`);
  assert.deepEqual(parsed, {
    OSS_ACCESS_KEY_ID: 'ak_123',
    OSS_ACCESS_KEY_SECRET: 'sec"ret',
    OSS_BUCKET: 'my-bucket',
    OSS_REGION: 'cn-beijing',
    EMPTY: '',
  });
});

test('loadEnvFile does not overwrite already-defined environment variables', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oss-env-'));
  const envFile = path.join(tmpDir, '.env');
  fs.writeFileSync(envFile, 'OSS_BUCKET=from-file\nOSS_REGION=cn-shanghai\n');

  const env = { OSS_BUCKET: 'from-env' };
  const status = loadEnvFile(envFile, env);
  assert.equal(status.loaded, true);
  assert.equal(env.OSS_BUCKET, 'from-env');
  assert.equal(env.OSS_REGION, 'cn-shanghai');

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('resolveConfig falls back to ALI_* variables and normalizes region', () => {
  const cfg = resolveConfig({
    ALI_ACCESS_KEY_ID: 'id',
    ALI_ACCESS_KEY_SECRET: 'secret',
    ALI_OSS_BUCKET: 'static-docs',
    ALI_OSS_REGION: 'cn-beijing',
  });
  assert.equal(cfg.accessKeyId, 'id');
  assert.equal(cfg.accessKeySecret, 'secret');
  assert.equal(cfg.bucket, 'static-docs');
  assert.equal(cfg.region, 'oss-cn-beijing');
  assert.equal(cfg.cdnBaseUrl, 'https://static-docs.nocobase.com');
  assert.equal(normalizeRegion('oss-cn-hangzhou'), 'oss-cn-hangzhou');
});

test('buildObjectKey and buildCdnUrl handle section and custom prefix', () => {
  assert.equal(
    buildObjectKey({ section: 'manual', fileName: 'settings-zh.webp' }),
    'v3/manual/settings-zh.webp',
  );
  assert.equal(
    buildObjectKey({ section: 'core/multi-tenant/', fileName: 'list.webp' }),
    'v3/core/multi-tenant/list.webp',
  );
  assert.equal(
    buildObjectKey({ prefix: '/v3/studio/quality/', fileName: 'overview.webp' }),
    'v3/studio/quality/overview.webp',
  );
  assert.equal(
    buildCdnUrl('https://static-docs.nocobase.com/', 'v3/manual/settings-zh.webp'),
    'https://static-docs.nocobase.com/v3/manual/settings-zh.webp',
  );
  assert.equal(
    buildUploadUrl(
      { bucket: 'my-bucket', region: 'oss-cn-beijing', endpoint: '' },
      'v3/manual/a b.webp',
    ),
    'https://my-bucket.oss-cn-beijing.aliyuncs.com/v3/manual/a%20b.webp',
  );
});

test('signOssV1 produces deterministic HMAC-SHA1 signature with sorted x-oss headers', () => {
  const { authorization, stringToSign } = signOssV1({
    method: 'PUT',
    contentMd5: '1B2M2Y8AsgTpgAmY7PhCfg==',
    contentType: 'image/webp',
    date: 'Fri, 25 Dec 2026 12:00:00 GMT',
    ossHeaders: {
      'x-oss-security-token': 'tok',
      'x-oss-forbid-overwrite': 'true',
    },
    bucket: 'test-bucket',
    objectKey: 'v3/manual/demo.webp',
    accessKeyId: 'test-ak',
    accessKeySecret: 'test-sk',
  });

  assert.equal(
    stringToSign,
    [
      'PUT',
      '1B2M2Y8AsgTpgAmY7PhCfg==',
      'image/webp',
      'Fri, 25 Dec 2026 12:00:00 GMT',
      'x-oss-forbid-overwrite:true\nx-oss-security-token:tok\n/test-bucket/v3/manual/demo.webp',
    ].join('\n'),
  );
  assert.match(authorization, /^OSS test-ak:[A-Za-z0-9+/=]+$/);
});

test('parseArgs parses flags and positional files', () => {
  const opts = parseArgs(['-s', 'manual', '--dry-run', '--json', 'a.webp', 'b.webp']);
  assert.equal(opts.section, 'manual');
  assert.equal(opts.dryRun, true);
  assert.equal(opts.json, true);
  assert.deepEqual(opts.files, ['a.webp', 'b.webp']);
});

test('uploadFileToOss sends PUT with forbid-overwrite header and handles 409 conflict', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oss-upload-'));
  const imgPath = path.join(tmpDir, 'demo-zh.webp');
  fs.writeFileSync(imgPath, Buffer.from('RIFF....WEBP'));

  const received = [];
  let mode = 'ok';

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      received.push({
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: Buffer.concat(chunks),
      });
      if (mode === 'conflict') {
        res.writeHead(409, { 'Content-Type': 'application/xml' });
        res.end('<Error><Code>FileAlreadyExists</Code></Error>');
        return;
      }
      res.writeHead(200, { ETag: '"abc123"' });
      res.end();
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const config = {
    accessKeyId: 'ak',
    accessKeySecret: 'sk',
    bucket: 'test-bucket',
    region: 'oss-cn-beijing',
    endpoint: `http://127.0.0.1:${port}`,
    cdnBaseUrl: 'https://static-docs.nocobase.com',
    securityToken: '',
  };

  try {
    const res = await uploadFileToOss({
      filePath: imgPath,
      objectKey: 'v3/manual/demo-zh.webp',
      config,
    });
    assert.equal(res.url, 'https://static-docs.nocobase.com/v3/manual/demo-zh.webp');
    assert.equal(res.contentType, 'image/webp');
    assert.equal(received[0].method, 'PUT');
    assert.equal(received[0].url, '/v3/manual/demo-zh.webp');
    assert.equal(received[0].headers['x-oss-forbid-overwrite'], 'true');
    assert.match(received[0].headers.authorization, /^OSS ak:/);

    mode = 'conflict';
    await assert.rejects(
      () =>
        uploadFileToOss({
          filePath: imgPath,
          objectKey: 'v3/manual/demo-zh.webp',
          config,
        }),
      /already exists/,
    );
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
