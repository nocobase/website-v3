// Copy and illustration plan for features/storage. See ./README.md for the shape.
export default {
  lead: [
    '合同、发票和附件按需存入本地磁盘或 MinIO、Amazon S3 等对象存储；权限跟随业务记录校验，预览与文本提取全在自有服务器完成。',
    'Store contracts, invoices, and attachments on local disk or object storage such as MinIO and Amazon S3, with record-level access control, browser previews, and on-server text extraction.',
  ],
  hero: ['filedisks'],
  specs: [
    ['upload', ['上传与附件', 'Uploads and attachments'], ['任意业务表均可挂载附件，内置进度、重试与取消。', 'Attach files to any table with progress, retries, and cancellation.']],
    ['hard-drive', ['多磁盘存储', 'Multiple storage disks'], ['本地磁盘与 MinIO、Amazon S3、阿里云 OSS、腾讯云 COS 等可同时接入。', 'Use local disk, MinIO, Amazon S3, Cloudflare R2, and other S3-compatible storage side by side.']],
    ['shield-check', ['记录级文件权限', 'Record-level ACLs'], ['下载前校验所属业务记录权限，采用短时效签名链接。', 'Verify record permissions before download and issue short-lived signed URLs.']],
    ['list-checks', ['存储连通性测试', 'Live disk checks'], ['后台四步实测写入、读回、签名链接与删除。', 'Four-step live check: write, read back, signed URL, and delete.']],
    ['eye', ['在线预览', 'In-browser previews'], ['原生预览图片、PDF、音视频以及 Word、Excel、PPT。', 'Preview images, PDFs, media, Word, Excel, and PowerPoint in the browser.']],
    ['file-text', ['本地文本提取', 'Local text extraction'], ['在自有服务器的隔离进程中提取文档文本，不传外部服务。', 'Extract document text in isolated workers on your server, with no external APIs.']],
    ['undo-2', ['随业务事务清理', 'Transactional cleanup'], ['业务写入失败时自动清理已上传文件，不留孤儿附件。', 'Failed business writes automatically remove uploaded files.']],
    ['archive', ['统一纳入备份', 'Included in backups'], ['受管文件与数据库打包在同一份校验归档中。', 'Managed files and databases share one verified backup archive.']],
  ],
  sections: [
    {
      heading: ['文件权限跟随业务记录', 'Access tied to the business record'],
      body: [
        '合同等敏感附件只能经由所属业务接口下载。每次请求都会先校验当前用户能否查看该订单，链接被转发也无法越权打开。',
        'Sensitive attachments download only through their parent record’s route. Every request checks whether the caller can view that record, so forwarded links never bypass permissions.',
      ],
      views: ['filerecord'],
    },
    {
      heading: ['按业务灵活配置多个存储磁盘', 'Mix local disk and object storage freely'],
      body: [
        '日常附件存本地，合同存自建 MinIO，发票存阿里云 OSS，可以在同一应用里并存。切换默认磁盘后，新文件写入新盘，历史文件照常访问。',
        'Keep everyday files on local disk, contracts in your own MinIO, and invoices in Amazon S3 within one app. Switching the default disk routes new uploads there while older files stay readable.',
      ],
      views: ['filecheck'],
    },
    {
      heading: ['在浏览器里安全预览 Office 文档', 'Preview Office documents safely in the browser'],
      body: [
        'Word、Excel、PowerPoint 直接在浏览器本地渲染，无需上传第三方预览服务；HTML、SVG 等可执行脚本的文件默认禁止内联渲染。',
        'Word, Excel, and PowerPoint files render directly in the browser without third-party viewer services. Script-capable formats like HTML and SVG are never rendered inline.',
      ],
      views: ['filepreview'],
    },
    {
      heading: ['文档文本在本地隔离提取', 'Isolated, on-server text extraction'],
      body: [
        'PDF 与 Office 文档在独立的隔离进程中提取为 Markdown，供知识库检索和业务 Agent 引用，全程不离开企业服务器。',
        'PDF and Office documents are parsed into Markdown inside isolated local workers for knowledge search and agents, keeping every file on your own infrastructure.',
      ],
      views: ['fileextract'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取文件存储的 Skill，按标准方式注册文件仓库与受保护下载路由，不会写出绕过权限的公开接口。',
      'Your coding agent reads the file storage skill to wire standard file repositories and permission-checked download routes.',
    ],
    prompt: [
      '给订单详情加上合同附件，存到 contracts 磁盘，只有能看这张订单的人才能下载。',
      'Add contract attachments to the order page, stored on the contracts disk and downloadable only by users who can view the order.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-file'],
      ['edit', 'server/files/order-attachments.ts  defineFileRepositoryApiRoutes({ disk: \'contracts\' })'],
      ['edit', 'client/pages/orders/attachments.tsx  &lt;FileUpload disk="contracts" /&gt;'],
      ['run', 'pnpm test orders/files'],
      ['ok', ['8 项测试通过：无权查看订单的用户下载附件返回 403', '8 tests passed: users without order access receive 403 on attachments']],
    ],
  },
  related: ['printing', 'knowledge', 'permissions'],
  manual: [
    ['foundation/file-storage', '文件存储', 'File storage'],
  ],
};
