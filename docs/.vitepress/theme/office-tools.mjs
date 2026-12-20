export const modes = ['document', 'slides', 'budget']
const draftVersion = 2
export const draftStorageKey = `hello-office:practice:v${draftVersion}`
export const meetingSections = [
  { key: 'context', label: '背景与范围' },
  { key: 'decisions', label: '已达成决定' },
  { key: 'questions', label: '待确认问题' },
]
export const actionStatuses = ['未开始', '进行中', '已完成', '已暂停']
export const actionLimit = 30
export const actionColumns = ['事项', '负责人', '截止日期', '状态']

export function createExample() {
  return {
    mode: 'document',
    document: {
      title: '客户培训筹备会议纪要',
      date: '2026-10-05',
      participants: '小林、小周',
      recorder: '',
      context: '准备下一月的客户培训，讨论场地、报名与演示内容。',
      decisions: '先准备两场培训。',
      questions: '是否增加第三场，根据报名人数另行决定。',
      actions: [
        { task: '确认报名表和场地', owner: '小林', due: '2026-10-09', status: '未开始' },
        { task: '准备演示初稿', owner: '小周', due: '2026-10-12', status: '未开始' },
      ],
      review: '',
    },
    presentation: {
      title: '月度工作汇报',
      audience: '团队负责人',
      conclusion: '本月完成 8/10 项，两项外部依赖影响后续计划。',
      evidence: '计划 10 项，实际完成 8 项。\n来源：虚构练习任务清单；实际使用时补充截止日期与口径。',
      risks: '两项任务等待外部确认，需要评估影响与替代方案。',
      actions: '确认外部依赖，并明确下月优先级、负责人和截止日期。',
    },
    budget: [
      { item: '客户拜访交通', category: '差旅', budget: '1200.00', actual: '1350.00' },
      { item: '异地住宿', category: '差旅', budget: '800.00', actual: '760.00' },
      { item: '团队工作餐', category: '餐饮', budget: '600.00', actual: '540.00' },
      { item: '资料印刷', category: '办公', budget: '400.00', actual: '450.00' },
    ],
  }
}

export function moneyToCents(value) {
  const text = String(value).trim()
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(text)) {
    throw new Error('金额请填写非负数字，最多两位小数。')
  }
  const [whole, fraction = ''] = text.split('.')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (cents > 100000000) throw new Error('每笔金额上限为 1000000 元。')
  return cents
}

export const formatMoney = cents => (cents / 100).toFixed(2)

function checkRowCount(rows) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 30) {
    throw new Error('预算表需要 1–30 条明细。')
  }
}

export function summarizeBudget(rows) {
  checkRowCount(rows)
  let budget = 0
  let actual = 0
  const groups = new Map()
  const details = rows.map((row, index) => {
    if (!row || typeof row.item !== 'string' || !row.item.trim() || row.item.length > 120 ||
        typeof row.category !== 'string' || !row.category.trim() || row.category.length > 120) {
      throw new Error(`第 ${index + 1} 行需要项目与分类，且各不超过 120 字。`)
    }
    let planned
    let spent
    try {
      planned = moneyToCents(row.budget)
      spent = moneyToCents(row.actual)
    } catch (error) {
      throw new Error(`第 ${index + 1} 行：${error.message}`)
    }
    budget += planned
    actual += spent
    const category = row.category.trim()
    const group = groups.get(category) || { category, budget: 0, actual: 0 }
    group.budget += planned
    group.actual += spent
    groups.set(category, group)
    return { item: row.item.trim(), category, budget: planned, actual: spent, difference: spent - planned }
  })
  return {
    budget, actual, difference: actual - budget,
    usage: budget === 0 ? null : actual / budget * 100,
    details,
    groups: [...groups.values()].map(group => ({ ...group, difference: group.actual - group.budget })),
  }
}

function csvText(value) {
  // Protect editable text from spreadsheet formula interpretation, including whitespace prefixes.
  let text = String(value)
  if (/^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export function budgetCsv(rows) {
  const report = summarizeBudget(rows)
  const header = ['项目', '分类', '预算（元）', '实际（元）', '差额（实际减预算）'].map(csvText).join(',')
  const lines = report.details.map(row => [
    csvText(row.item), csvText(row.category),
    formatMoney(row.budget), formatMoney(row.actual), formatMoney(row.difference),
  ].join(','))
  // No total row: imported files remain a clean detail table for subsequent analysis.
  return '\uFEFF' + [header, ...lines].join('\r\n') + '\r\n'
}

export function meetingPreview(fields) {
  const text = value => value.trim() || '待填写'
  return {
    title: fields.title.trim() || '未命名文档',
    details: [
      ['会议日期', text(fields.date)],
      ['参与者', text(fields.participants)],
      ['记录人', text(fields.recorder)],
    ],
    sections: meetingSections.map(({ key, label }) => [label, text(fields[key])]),
    rows: fields.actions.map(row => [row.task, row.owner, row.due, row.status].map(text)),
    review: fields.review.trim() || '待填写关键事实确认人与处理结果。',
  }
}

export function documentOutline(fields) {
  const { title, details, sections, rows, review } = meetingPreview(fields)
  const cell = value => value.replaceAll('\\', '\\\\').replaceAll('|', '\\|').replace(/[\r\n]+/g, ' ')
  const line = values => '| ' + values.map(cell).join(' | ') + ' |'
  const table = rows.length
    ? [line(actionColumns), line(actionColumns.map(() => '---')), ...rows.map(line)].join('\n')
    : '暂无行动项。'
  return [
    '# ' + title,
    details.map(([key, value]) => `- ${key}：${value}`).join('\n'),
    ...sections.map(([label, content]) => `## ${label}\n\n${content}`),
    '## 行动项\n\n' + table,
    '## 审阅记录\n\n' + review,
  ].join('\n\n') + '\n'
}

export function presentationSlides(fields) {
  return [
    { title: '本次要点', content: `${fields.title || '未命名汇报'}\n汇报对象：${fields.audience || '待填写'}` },
    { title: '核心结论', content: fields.conclusion },
    { title: '支持证据', content: fields.evidence },
    { title: '风险与取舍', content: fields.risks },
    { title: '下一步', content: fields.actions },
  ]
}

export function presentationOutline(fields) {
  const body = presentationSlides(fields).map((slide, index) => `## ${index + 1}. ${slide.title}\n\n${slide.content}`).join('\n\n')
  return `# ${fields.title.trim() || '未命名汇报'}\n\n${body}\n`
}

function draftFields(record, limits, label) {
  const fields = {}
  for (const [field, limit] of Object.entries(limits)) {
    const text = record?.[field]
    if (typeof text !== 'string' || text.length > limit) {
      throw new Error(`${label}草稿字段缺失或过长。`)
    }
    fields[field] = text
  }
  return fields
}

function checkDate(value, label) {
  if (value === '') return
  const date = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(date.valueOf()) || value.startsWith('0000') || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${label}无效。`)
  }
}

export function readDraft(source) {
  if (typeof source !== 'string' || source.length > 100000) throw new Error('草稿大小无效。')
  let saved
  try { saved = JSON.parse(source) } catch { throw new Error('草稿内容损坏，无法恢复。') }
  if (!saved || saved.version !== draftVersion || !saved.state || !modes.includes(saved.state.mode)) {
    throw new Error('草稿版本或练习类型无效。')
  }
  const state = saved.state
  const document = draftFields(state.document, {
    title: 120, date: 10, participants: 500, recorder: 120,
    context: 2000, decisions: 2000, questions: 2000, review: 2000,
  }, '会议纪要')
  checkDate(document.date, '会议日期')
  const actions = state.document.actions
  if (!Array.isArray(actions) || actions.length > actionLimit) {
    throw new Error(`行动项需为列表，最多 ${actionLimit} 条。`)
  }
  document.actions = actions.map((row, index) => {
    const label = `第 ${index + 1} 条行动项`
    const action = draftFields(row, { task: 240, owner: 120, due: 10, status: 10 }, label)
    checkDate(action.due, label + '截止日期')
    if (!actionStatuses.includes(action.status)) {
      throw new Error(label + '状态无效。')
    }
    return action
  })
  const presentation = draftFields(state.presentation, {
    title: 120, audience: 120, conclusion: 2000, evidence: 2000, risks: 2000, actions: 2000,
  }, '汇报')
  // 草稿保留编辑中的原始文本。汇总和 CSV 导出另行校验金额与必填项。
  checkRowCount(state.budget)
  const budget = state.budget.map((row, index) => draftFields(row,
    { item: 120, category: 120, budget: 10, actual: 10 }, `第 ${index + 1} 行预算`))
  return { mode: state.mode, document, presentation, budget }
}

export function writeDraft(state) {
  const text = JSON.stringify({ version: draftVersion, state })
  readDraft(text)
  return text
}
