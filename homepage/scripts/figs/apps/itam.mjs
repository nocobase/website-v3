// NocoITAM's screens. Labels and what each agent does follow the running app (its wording is in client/locales) and doc/content/apps/itam;
// the companies and people are made up. Strings are 'zh~en'.
import { ic, d, s, b, tag, bar, slip } from './ui.mjs';

// One person's things: who and when, each thing with its state, and how far along it is.
const person = (tr, { icon, title, initial, name, role, date, rows, done, note }) => d('person',
  d('line', s('disc ai', ic(icon)), b(tr(title)), s('grow'), s('time', tr(date))),
  d('who', s('portrait', tr(initial)), d('grow', b(tr(name)), d('dim', tr(role)))),
  rows.map(([kind, thing, state, tone]) => d('thing', ic(kind), s('grow', tr(thing)), tag(tr(state), tone))),
  d('sofar', d('track', '<i style="width:' + (done / rows.length) * 100 + '%"></i>'), s('', tr(note))));

export const views = {
  itambuy: {
    alt: '销售部申请采购 5 台显示器，审批助手查到库存有 3 台，建议只买 2 台~Sales asks for 5 monitors; the approval assistant finds 3 in stock and suggests buying only 2',
    draw: (tr) => slip(tr, {
      agent: '审批助手~Approval assistant', did: '审完了一张采购单~reviewed a purchase order', time: '2 分钟前~2m',
      icon: 'Monitor', name: '采购 5 台显示器~Buy 5 monitors', sub: '销售部 · 27 寸 · ¥ 16,495~Sales · 27-inch · $2,000', tone: ['待审批~Pending approval', 'info'],
      channel: 'MessageSquareText', said: '申请原因~Reason given', quote: '“新加了 5 个工位，每人配一台。”~“We added 5 desks and need a monitor for each.”',
      head: '审批助手查到~What the assistant found',
      done: ['库存里有 3 台同型号，可以先用~3 of the same model are in stock and free to use', '只买差的 2 台，少花 ¥ 9,897~Buy only the other 2 and spend $1,200 less', '审批意见已写好，可以直接改~The decision comment is drafted for you to edit'],
      ask: '修改~Revise', accept: '有条件同意~Approve on conditions',
    }),
  },

  itamdispose: {
    alt: '行政部申请报废一台打印机，审批助手查到它才用了 20 个月，建议先报修~Admin wants to dispose of a printer; the approval assistant finds it is only 20 months old and suggests a repair first',
    draw: (tr) => slip(tr, {
      agent: '审批助手~Approval assistant', did: '审完了一张报废单~reviewed a disposal', time: '8 分钟前~8m',
      icon: 'Printer', name: '报废 1 台打印机~Dispose of 1 printer', sub: '行政部 · 2 楼文印室~Admin · Floor 2 print room', tone: ['待审批~Pending approval', 'info'],
      channel: 'MessageSquareText', said: '申请原因~Reason given', quote: '“经常卡纸，想换台新的。”~“It keeps jamming. We’d like a new one.”',
      head: '审批助手查到~What the assistant found',
      done: ['才用了 20 个月，没有维修记录~It is only 20 months old, with no repairs on record', '建议先报修，修不好再报废~Repair it first; dispose of it only if that fails', '拒绝意见已写好，附上原因~The reply is drafted, with the reason'],
      ask: '修改~Revise', accept: '拒绝~Decline',
    }),
  },

  itampeople: {
    alt: '左边是新人的入职配备：设备已预留、席位有空闲、缺的一项要采购；右边是离职同事的回收清单~On the left a new hire’s kit: devices reserved, seats free, one item to buy; on the right what a leaver has to return',
    draw: (tr) => d('pair',
      person(tr, { icon: 'UserPlus', title: '入职配备~Onboarding kit', date: '周一入职~Joins Monday', initial: '孙~NH', name: '孙浩~Noah Harris', role: '前端工程师~Front-end engineer',
        rows: [['Laptop', '笔记本电脑~Laptop', '已预留~Reserved', 'ok'], ['Monitor', '27 寸显示器~27-inch monitor', '已预留~Reserved', 'ok'], ['Keyboard', '键盘和鼠标~Keyboard and mouse', '已预留~Reserved', 'ok'], ['KeyRound', '办公套件席位~Office suite seat', '有空闲~Seat free', 'ok'], ['KeyRound', '设计软件席位~Design tool seat', '缺 1 个~1 short', 'info']],
        done: 4, note: '库存和闲置解决 4 项，只买 1 项~4 from stock and idle seats, 1 to buy' }),
      person(tr, { icon: 'UserMinus', title: '离职回收~Offboarding', date: '周五离职~Left Friday', initial: '陈~MT', name: '陈杰~Mark Taylor', role: 'IT 支持工程师~IT support engineer',
        rows: [['Laptop', '笔记本电脑~Laptop', '已归还~Returned', 'ok'], ['Smartphone', '测试手机~Test phone', '已归还~Returned', 'ok'], ['Usb', '扩展坞~Docking station', '待归还~To return', 'info'], ['KeyRound', '办公套件席位~Office suite seat', '已回收~Reclaimed', 'ok'], ['ClipboardCheck', '负责的盘点~Stocktake in charge', '已移交~Handed over', 'ok']],
        done: 4, note: '已处理 4 项，还差 1 项~4 done, 1 to go' })),
  },

  // These four stand beside a title and a sentence, so they are pictures: bars for the text, and only a word or two.
  itamuser: {
    alt: '同一台设备，MDM 和台账上的使用人不同~One device with a different user in MDM and on the register',
    draw: (tr) => d('bit versus',
      d('side', b('MDM'), d('line', s('disc ai', ic('UserRound')), bar(56))),
      s('disc', ic('ArrowLeftRight')),
      d('side', b(tr('台账~Register')), d('line', s('disc', ic('UserRound')), bar(40)))),
  },

  itamnew: {
    alt: '台账上没有的一台新设备，等待登记~A new device missing from the register, waiting to be added',
    draw: () => d('bit shelf',
      [62, 48].map((w) => d('slot', s('disc', ic('Laptop')), bar(w), s('grow'), s('tick', ic('Check')))),
      d('slot new', s('disc ai', ic('Laptop')), bar(54), s('grow'), s('disc ai', ic('Plus')))),
  },

  itamunsure: {
    alt: '一台很久没有联网的设备，附上理由交给人判断~A device long offline, handed to a person with the reason',
    draw: () => d('bit linked',
      d('target quiet', s('disc', ic('WifiOff')), d('grow', bar(58), bar(82))),
      d('wire'),
      d('target', s('disc ai', ic('UserRound')), d('grow', bar(70)), s('btn pri', ic('Check')), s('btn out', ic('X')))),
  },

  itamask: {
    alt: '让资产管家改台账，它把改动列成几步，等你确认~Ask the Asset Steward for a change: it lists the steps for you to confirm',
    draw: () => d('bit ask',
      d('bubble me', bar(100)),
      d('bubble', bar(78),
        [58, 44].map((w) => d('step', ic('SquareCheckBig'), bar(w))),
        d('step', ic('SquareCheckBig'), bar(50), s('grow'), s('btn pri', ic('Check'))))),
  },
};
