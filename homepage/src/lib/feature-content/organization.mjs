// Copy and illustration plan for features/organization. See ./README.md for the shape.
export default {
  lead: [
    '维护一份标准的部门目录和汇报关系，业务表单、数据权限与审批找人自动同步。',
    'Maintain one company directory for departments and reporting lines, wired directly into forms, data permissions, and approval routing.',
  ],
  hero: ['orgchart'],
  specs: [
    ['network', ['部门目录', 'Department directory'], ['支持任意层级，每个部门可设置一位或多位负责人。', 'Unlimited nesting with one or more heads per department.']],
    ['users', ['主部门与兼任', 'Primary and concurrent roles'], ['成员可兼任多个部门，分别记录职位和负责人身份。', 'Assign members across departments with separate titles and lead roles.']],
    ['id-card', ['职位管理', 'Job titles'], ['统一维护职位名称，成员在不同部门可担任不同职位。', 'One list of titles, with a different title per department if needed.']],
    ['git-fork', ['直属上级', 'Direct managers'], ['在部门汇报线之外，补充指定跨部门直属上级。', 'Define dotted-line reporting on top of the department hierarchy.']],
    ['circle-slash', ['汇报闭环校验', 'Loop prevention'], ['自动校验汇报链路，防止形成循环汇报。', 'Automatically prevents circular reporting chains when picking managers.']],
    ['sheet', ['Excel 批量导入', 'Excel bulk import'], ['整表预校验通过后一次生效，不产生脏数据。', 'Validate the entire sheet up front and apply all changes atomically.']],
    ['workflow', ['架构图与汇报关系图', 'Org and reporting charts'], ['支持按分支聚焦查看，并导出图片。', 'Focus on any branch and export charts as images.']],
    ['scroll-text', ['变更日志与导出', 'Change log and export'], ['每次组织变动生成清晰记录，支持检索与导出。', 'Plain-language log of every change, searchable and exportable.']],
  ],
  sections: [
    {
      heading: ['一处维护，全局生效', 'Maintain once, use everywhere'],
      body: [
        '订单的所属部门、权限里的「本部门及下级」、审批里的「部门负责人」，全部读取同一份目录。人员调岗改一次，所有关联规则自动生效。',
        'Order departments, "my department and below" scopes, and "department head" approval routing all read from one directory. Move someone once and every rule stays in sync.',
      ],
      views: ['orgmembers', 'orgimport'],
    },
    {
      heading: ['实线与虚线汇报，一目了然', 'Department and matrix reporting'],
      body: [
        '实线代表部门归属，虚线代表直属上级，设置上级时自动拦截循环汇报。审批按汇报线逐级找人时，直接沿用这张关系图。',
        'Solid lines follow departments and dashed lines track direct managers, with loop checks built in. Approvals walk up this same reporting graph.',
      ],
      views: ['orgreport', 'orgloop'],
    },
    {
      heading: ['每次变动都有记录', 'A record of every change'],
      body: [
        '部门、成员、负责人和汇报关系的每次变动都自动记入日志，谁在什么时候改了什么写得清清楚楚，可检索，也可导出。',
        'Every change to departments, members, heads, and reporting lines is logged with who changed what and when. Search it or export it.',
      ],
      views: ['orglog'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取部门插件的 Skill，按标准方式关联部门字段、数据范围和审批找人。',
      'Your coding agent reads the department skill to wire department fields, data scopes, and manager routing the standard way.',
    ],
    prompt: [
      '给订单加上所属部门，默认取下单人的主部门。销售经理只看本部门订单；超过 50 万的订单先由部门负责人审批，再转直属上级。',
      'Add a department field to orders, defaulting to the creator’s primary department. Sales managers see only their department’s orders, and orders over $500k go to the department head, then their direct manager.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-department'],
      ['skill', 'nocobase-app-plugin-authorization'],
      ['edit', 'database/main/migrations/20261221_add_order_department.ts'],
      ['edit', 'server/permissions/orders.ts  recordAccess.myDepartment'],
      ['edit', 'approvals/order-review/flow.ts  department.subjectLeaders'],
      ['run', 'pnpm nocobase db apply && pnpm test orders'],
      ['ok', ['12 项测试通过：销售经理仅可见本部门订单', '12 tests passed: sales manager sees only their department’s orders']],
    ],
  },
  related: ['permissions', 'approvals', 'authentication'],
  manual: [
    ['foundation/departments/members', '部门与成员', 'Departments and members'],
    ['foundation/departments/org-chart-and-reporting', '组织架构与汇报关系', 'Org chart and reporting'],
  ],
};
