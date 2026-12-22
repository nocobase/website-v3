// Copy and illustration plan for features/knowledge. See ./README.md for the shape.
export default {
  lead: [
    '制度、产品资料和业务规则集中存放，人和 Agent 查的是同一份；Agent 只能提议修改，经人审阅后生效。',
    'Keep policies, product docs, and business rules in one place for people and agents. Agents propose edits; people approve them.',
  ],
  hero: ['knowledgehome'],
  specs: [
    ['folder-tree', ['空间与目录', 'Spaces and folders'], ['按部门或主题分空间，文档和文件放在同一棵目录里。', 'Separate spaces by team or topic, with articles and files in one tree.']],
    ['history', ['版本历史', 'Version history'], ['每次保存都是新版本，随时对比或回看。', 'Every save is a version you can compare or revisit.']],
    ['search', ['全文与语义检索', 'Full-text and semantic search'], ['关键词和语义一起查，定位到具体段落。', 'Combine keywords and meaning to land on the exact passage.']],
    ['git-pull-request-draft', ['提议与审阅', 'Proposals and review'], ['没有编辑权的人和 Agent 提交修改，由负责人决定。', 'Agents and readers suggest changes; owners decide.']],
    ['lock-keyhole', ['空间与文档权限', 'Space and document access'], ['查看、提议、编辑和管理分级授权。', 'Grant read, propose, edit, and manage separately.']],
    ['file-search', ['文件正文可检索', 'Searchable files'], ['上传的 PDF 和 Office 文档自动提取正文。', 'Text is extracted from uploaded PDFs and Office files automatically.']],
  ],
  sections: [
    {
      heading: ['带版本与审阅机制的知识库', 'Versioned knowledge base with review'],
      body: [
        '企业制度和业务资料分空间存放，每次保存自动生成新版本。业务 Agent 可以检索并引用文档，但改动只能提交修改提议，经人审阅后生效。',
        'Organize policies and docs into spaces where every save creates a version. Agents search and cite documents freely, while edits go through a review proposal before publishing.',
      ],
      views: ['knowledgeversions', 'knowledgereview'],
    },
    {
      heading: ['每个答案都能点回原文', 'Answers that link back to the source'],
      body: [
        '业务 Agent 回答问题时先查知识库，并附上引用的文档和段落。谁来问，就只能查到谁有权看的内容。',
        'Business agents search the knowledge base before answering and cite the document and passage. Results only include what the person asking may read.',
      ],
      views: ['knowledgesearch'],
    },
    {
      heading: ['谁能看、谁能改，按空间和文档设', 'Access by space and document'],
      body: [
        '财务制度只给财务看，产品手册全员可读。权限从空间继承到目录和文档，需要时可单独调整。',
        'Keep finance policies to finance and open product manuals to everyone. Access flows from spaces to folders and documents, with overrides where you need them.',
      ],
      views: ['knowledgespace'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取应用开发的 Skill，声明空间、授权规则和检索入口，不用自己搭索引和权限过滤。',
      'Your coding agent reads the app development skill to declare spaces, access rules, and search, with no index or permission filter to build.',
    ],
    prompt: [
      '建一个「产品资料」空间，全员可读，售后部可以编辑。售后工单页上根据设备型号自动列出相关手册。',
      'Create a Product Docs space that everyone can read and the service team can edit. On the service ticket page, list manuals for the machine model.',
    ],
    lines: [
      ['skill', 'nocobase-app-development'],
      ['edit', 'server/providers/knowledge.ts  knowledgeAccessToken'],
      ['edit', 'shared/access.ts  kb.knowledge: { read: \'all\', edit: \'related\' }'],
      ['edit', 'client/pages/tickets/manuals.tsx'],
      ['run', 'pnpm test knowledge tickets'],
      ['ok', ['8 项测试通过：检索结果只包含当前用户有权查看的文档', '8 tests passed: search returns only documents the user may read']],
    ],
  },
  related: ['agents', 'storage', 'permissions'],
  manual: [
    ['foundation/knowledge', '知识库', 'Knowledge base'],
  ],
};
