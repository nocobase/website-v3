// Copy and illustration plan for features/printing. See ./README.md for the shape.
export default {
  lead: [
    '用 Word、Excel、PPT 做模板，填入业务数据，直接生成合同、确认单和对账单。',
    'Design templates in Word, Excel, or PowerPoint, fill them with business data, and get finished contracts, confirmations, and statements.',
  ],
  hero: ['printmenu'],
  specs: [
    ['file-text', ['Office 模板', 'Office templates'], ['Word、Excel、PPT 都能当模板，业务人员自己就能改版式。', 'Use Word, Excel, or PowerPoint files that business users can edit themselves.']],
    ['rows-3', ['明细自动展开', 'Repeating rows'], ['订单有几行明细，表格就生成几行。', 'Line items expand into as many table rows as the record has.']],
    ['qr-code', ['图片与二维码', 'Images and QR codes'], ['公司印章、产品图和二维码按数据填入。', 'Place seals, product photos, and QR codes from data.']],
    ['file-output', ['原格式或 PDF', 'Native files or PDF'], ['继续编辑就导出 Office 原格式，发给客户就导出 PDF。', 'Export an editable Office file, or a PDF ready for the customer.']],
    ['files', ['单条与批量', 'Single or batch'], ['勾选多条记录，一次生成全部单据。', 'Select several records and generate every document at once.']],
    ['shield-check', ['权限跟随记录', 'Follows permissions'], ['只能打印自己有权查看的数据。', 'People can only print the data they’re allowed to see.']],
  ],
  sections: [
    {
      heading: ['直接用 Office 模板生成业务单据', 'Print documents from Office templates'],
      body: [
        '将合同、确认单和对账单直接做成 Word、Excel 或 PPT 模板，填入单条或多条业务记录即可输出原格式文档或 PDF。',
        'Design confirmations, contracts, and statements right in Word, Excel, or PowerPoint, then fill them from single or multiple records as native files or PDFs.',
      ],
      views: ['printtemplate', 'printresult'],
    },
    {
      heading: ['一次勾选，批量生成', 'Generate a whole batch at once'],
      body: [
        '月底对账时勾选整月订单，每家客户的对账单一次生成，不用逐张复制粘贴。',
        'At month-end, select the month’s orders and generate every customer’s statement in one go, with no copy and paste.',
      ],
      views: ['printlist'],
    },
    {
      heading: ['敏感数据不离开自己的服务器', 'Rendered on your own servers'],
      body: [
        '模板、业务数据和生成的文件都在企业自己的服务器上处理，不上传第三方转换服务。每次打印都先校验权限。',
        'Templates, data, and generated files are processed on your own infrastructure, never by a third-party converter. Permissions are checked on every print.',
      ],
      views: ['printflow'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取模板打印的 Skill，按标准方式取数、校验权限并生成文件。',
      'Your coding agent reads the template-printing skill to load data, check permissions, and render files the standard way.',
    ],
    prompt: [
      '在订单详情加一个「下载订单确认单」按钮，用我们的 Word 模板生成 PDF，明细有几行就打几行。',
      'Add a “Download order confirmation” button to the order page that fills our Word template into a PDF, with one row per line item.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-template-print'],
      ['edit', 'server/print/order-confirmation.ts  format: docx · output: pdf'],
      ['edit', 'templates/order-confirmation.docx  {d.orderNo} {d.lines[i].product}'],
      ['run', 'pnpm test orders/print'],
      ['ok', ['6 项测试通过：无权查看订单的用户打印返回 403', '6 tests passed: users without order access receive 403 on print']],
    ],
  },
  related: ['storage', 'approvals', 'mail'],
  manual: [
    ['foundation/template-print', '模板打印', 'Template printing'],
  ],
};
