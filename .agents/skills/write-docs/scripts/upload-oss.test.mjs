import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildCdnUrl,
  buildObjectKey,
  buildUploadUrl,
  loadEnvFile,
  normalizeEndpoint,
  normalizeRegion,
  parseArgs,
  parseDotEnv,
  parseOssErrorXml,
  planUploads,
  resolveConfig,
  runUploads,
  signOssV1,
  uploadFileToOss,
} from './upload-oss.mjs';

const SCRIPT_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'upload-oss.mjs');

test('parseDotEnv uses util.parseEnv and handles quotes with trailing comments', () => {
  const parsed = parseDotEnv(`
# comment
OSS_ACCESS_KEY_ID=ak_123
export OSS_ACCESS_KEY_SECRET="secret-val" # trailing comment
OSS_BUCKET='my-bucket'
OSS_REGION=cn-beijing # inline comment
EMPTY=
`);
  assert.deepEqual(parsed, {
    OSS_ACCESS_KEY_ID: 'ak_123',
    OSS_ACCESS_KEY_SECRET: 'secret-val',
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

test('resolveConfig falls back to ALI_* variables and normalizes region and endpoint', () => {
  const cfg = resolveConfig({
    ALI_ACCESS_KEY_ID: 'id',
    ALI_ACCESS_KEY_SECRET: 'secret',
    ALI_OSS_BUCKET: 'static-docs',
    ALI_OSS_REGION: 'cn-beijing',
    OSS_ENDPOINT: 'oss-cn-beijing.aliyuncs.com',
  });
  assert.equal(cfg.accessKeyId, 'id');
  assert.equal(cfg.accessKeySecret, 'secret');
  assert.equal(cfg.bucket, 'static-docs');
  assert.equal(cfg.region, 'oss-cn-beijing');
  assert.equal(cfg.endpoint, 'https://oss-cn-beijing.aliyuncs.com');
  assert.equal(cfg.cdnBaseUrl, 'https://static-docs.nocobase.com');
  assert.equal(normalizeRegion('oss-cn-hangzhou'), 'oss-cn-hangzhou');
  assert.equal(normalizeEndpoint('http://127.0.0.1:8080'), 'http://127.0.0.1:8080');
});

test('buildObjectKey validates v3/<section> and rejects traversal or invalid sections', () => {
  assert.equal(
    buildObjectKey({ section: 'manual', fileName: 'settings-zh.webp' }),
    'v3/manual/settings-zh.webp',
  );
  assert.equal(
    buildObjectKey({ section: 'develop/app/server/', fileName: 'arch.webp' }),
    'v3/develop/app/server/arch.webp',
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
      { bucket: 'my-bucket', region: 'oss-cn-beijing', endpoint: 'oss-cn-beijing.aliyuncs.com' },
      'v3/manual/a b.webp',
    ),
    'https://my-bucket.oss-cn-beijing.aliyuncs.com/v3/manual/a%20b.webp',
  );

  assert.throws(() => buildObjectKey({ prefix: 'manual', fileName: 'a.webp' }), /v3\/<section>/);
  assert.throws(() => buildObjectKey({ section: 'mannual', fileName: 'a.webp' }), /manual, develop, core, studio, apps/);
  assert.throws(() => buildObjectKey({ section: 'manual/../core', fileName: 'a.webp' }), /path traversal/);
  assert.throws(() => buildObjectKey({ section: 'manual', fileName: '../a.webp' }), /Invalid target filename/);
});

test('planUploads rejects duplicate target object keys before uploading', () => {
  assert.throws(
    () => planUploads({ files: ['zh/a.webp', 'en/a.webp'], section: 'manual' }),
    /Duplicate target OSS object key "v3\/manual\/a\.webp"/,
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

test('parseArgs rejects missing option values and flag-like values', () => {
  const opts = parseArgs(['-s', 'manual', '--dry-run', '--json', 'a.webp', 'b.webp']);
  assert.equal(opts.section, 'manual');
  assert.equal(opts.dryRun, true);
  assert.equal(opts.json, true);
  assert.deepEqual(opts.files, ['a.webp', 'b.webp']);

  assert.throws(() => parseArgs(['--section', '--dry-run', 'b.webp']), /requires a value/);
  assert.throws(() => parseArgs(['--section']), /requires a value/);
  assert.throws(() => parseArgs(['--name', '-x', 'b.webp']), /requires a value/);
  assert.throws(() => parseArgs(['--section=--dry-run', 'b.webp']), /requires a valid value/);
});

test('parseOssErrorXml extracts only Code, Message, RequestId without leaking StringToSign', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Error>
  <Code>SignatureDoesNotMatch</Code>
  <Message>The request signature we calculated does not match.</Message>
  <RequestId>REQ-123456</RequestId>
  <StringToSign>PUT\n\nimage/webp\nDate\nx-oss-security-token:SECRET_STS_TOKEN\n/bucket/key</StringToSign>
</Error>`;
  assert.deepEqual(parseOssErrorXml(xml), {
    code: 'SignatureDoesNotMatch',
    message: 'The request signature we calculated does not match.',
    requestId: 'REQ-123456',
  });
});

test('uploadFileToOss redacts OSS XML errors and runUploads outputs partial successes on failure', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oss-upload-'));
  const img1 = path.join(tmpDir, 'first-zh.webp');
  const img2 = path.join(tmpDir, 'second-zh.webp');
  fs.writeFileSync(img1, Buffer.from('RIFF....WEBP1'));
  fs.writeFileSync(img2, Buffer.from('RIFF....WEBP2'));

  let requestCount = 0;
  const server = http.createServer((req, res) => {
    requestCount += 1;
    req.resume();
    req.on('end', () => {
      if (requestCount === 1) {
        res.writeHead(200, { ETag: '"etag-1"' });
        res.end();
        return;
      }
      if (requestCount === 2) {
        res.writeHead(403, { 'Content-Type': 'application/xml' });
        res.end(
          '<Error><Code>SignatureDoesNotMatch</Code><Message>Mismatch</Message><RequestId>REQ-9</RequestId><StringToSign>x-oss-security-token:TOP_SECRET_TOKEN</StringToSign></Error>',
        );
        return;
      }
      res.writeHead(409, { 'Content-Type': 'application/xml' });
      res.end('<Error><Code>FileAlreadyExists</Code><Message>Exists</Message></Error>');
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
    securityToken: 'TOP_SECRET_TOKEN',
  };

  try {
    const stdoutLines = [];
    const stderrLines = [];
    const plans = planUploads({ files: [img1, img2], section: 'manual' });

    const { failed, results } = await runUploads({
      plans,
      config,
      writeStdout: (line) => stdoutLines.push(line),
      writeStderr: (line) => stderrLines.push(line),
    });

    assert.equal(failed, true);
    assert.equal(results.length, 2);
    assert.deepEqual(stdoutLines, ['https://static-docs.nocobase.com/v3/manual/first-zh.webp']);
    assert.equal(stderrLines.length, 1);
    assert.match(stderrLines[0], /Code=SignatureDoesNotMatch/);
    assert.match(stderrLines[0], /RequestId=REQ-9/);
    assert.doesNotMatch(stderrLines[0], /TOP_SECRET_TOKEN/);

    await assert.rejects(
      () =>
        uploadFileToOss({
          filePath: img1,
          objectKey: 'v3/manual/first-zh.webp',
          config,
        }),
      /already exists/,
    );
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('script runs normally when invoked via a symlink', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oss-symlink-'));
  const linkPath = path.join(tmpDir, 'upload-oss-link.mjs');
  fs.symlinkSync(SCRIPT_PATH, linkPath);

  try {
    const out = execFileSync(process.execPath, [linkPath, '--help'], { encoding: 'utf8' });
    assert.match(out, /Upload documentation images to Alibaba Cloud OSS/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
