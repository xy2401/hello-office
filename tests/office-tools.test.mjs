import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  createExample, modes, moneyToCents, summarizeBudget, budgetCsv, readDraft, writeDraft,
  documentOutline, meetingPreview, actionLimit, draftStorageKey, presentationOutline,
} from '../docs/.vitepress/theme/office-tools.mjs'

test('会议纪要与公开模板一致，已达成决定和待确认问题分开呈现', () => {
  const template = readFileSync(new URL('../docs/public/templates/meeting-notes.md', import.meta.url), 'utf8')
    .replaceAll('\r\n', '\n').replace('本模板使用虚构内容，替换后请核对事实与日期。\n\n', '')
  const { document } = createExample()
  assert.equal(documentOutline(document).trimEnd(), template.trimEnd())
  const preview = meetingPreview(document)
  assert.deepEqual(preview.details, [['会议日期', '2026-10-05'], ['参与者', '小林、小周'], ['记录人', '待填写']])
  assert.deepEqual(preview.sections[1], ['已达成决定', '先准备两场培训。'])
  assert.match(preview.sections[2][1], /第三场/)
  assert.deepEqual(preview.rows[0], ['确认报名表和场地', '小林', '2026-10-09', '未开始'])
})

test('会议纪要的编辑、增删、未完成行动项和审阅记录在各模式下均能恢复', () => {
  const state = createExample()
  const doc = state.document
  doc.date = '2028-02-29'
  doc.recorder = '小周'
  doc.participants = '小周、小林、小张'
  doc.review = '小林已确认场地。\n讲师名单待补。'
  doc.actions.splice(1, 1)
  doc.actions[0].status = '已完成'
  doc.actions.push({ task: '核对 A|B', owner: '', due: '', status: '进行中' })
  for (const mode of modes) {
    state.mode = mode
    const restored = readDraft(writeDraft(state))
    assert.deepEqual(restored, state)
    const preview = meetingPreview(restored.document)
    assert.deepEqual(preview.rows[1], ['核对 A|B', '待填写', '待填写', '进行中'])
    const markdown = documentOutline(restored.document)
    assert(markdown.includes('| 核对 A\\|B | 待填写 | 待填写 | 进行中 |'))
    assert(markdown.includes(doc.review))
    assert(!markdown.includes('准备演示初稿'))
  }
  doc.actions = []
  assert.match(documentOutline(readDraft(writeDraft(state)).document), /暂无行动项。/)
})

test('会议纪要草稿拒绝越界、错误日期和无效的行动项结构', () => {
  const state = createExample()
  const doc = state.document
  const action = doc.actions[0]
  const save = change => writeDraft({ ...state, document: { ...doc, ...change } })
  assert.throws(() => save({ date: '2025-02-29' }), /会议日期/)
  assert.throws(() => save({ participants: '字'.repeat(501) }), /字段/)
  assert.throws(() => save({ actions: '文字' }), /行动项/)
  assert.throws(() => save({ actions: Array(actionLimit + 1).fill(action) }), /行动项/)
  for (const row of [null, {}, { ...action, due: '2026-04-31' }, { ...action, status: '错误状态' },
    { ...action, owner: 3 }, { ...action, task: '字'.repeat(241) }]) {
    assert.throws(() => save({ actions: [row] }), /第 1 条行动项/)
  }
})

test('预算明细与分类汇总一致，编辑后正确更新', () => {
  const { budget: rows } = createExample()
  const report = summarizeBudget(rows)
  assert.deepEqual([report.budget, report.actual, report.difference], [300000, 310000, 10000])
  assert.deepEqual(report.groups.find(group => group.category === '差旅'), {
    category: '差旅', budget: 200000, actual: 211000, difference: 11000,
  })
  assert.equal(report.groups.reduce((sum, group) => sum + group.actual, 0), report.actual)
  rows[0].actual = '1250.00'
  assert.equal(summarizeBudget(rows).difference, 0)
  rows.push({ item: '补充费用', category: '办公', budget: '0.10', actual: '0.20' })
  assert.equal(summarizeBudget(rows).difference, 10)
})

test('金额使用整数分，零预算不计算占比，非法金额不会被当作零', () => {
  assert.equal(moneyToCents('0.29'), 29)
  for (const input of ['', '-1', '1.001', 'NaN', '1e3', '1000000.01']) {
    assert.throws(() => moneyToCents(input))
  }
  const rows = [{ item: '示例', category: '办公', budget: '0', actual: '0.30' }]
  assert.equal(summarizeBudget(rows).usage, null)
  rows[0].actual = ''
  assert.throws(() => summarizeBudget(rows), /第 1 行/)
})

test('CSV 转义用户文本、保护公式前缀，保留数值和纯明细', () => {
  const csv = budgetCsv([
    { item: ' =HYPERLINK("x")', category: '办公,资料', budget: '0.30', actual: '0.10' },
    { item: '\t+1', category: '@SUM(A1)', budget: '1', actual: '2' },
  ])
  assert(csv.startsWith('\uFEFF'))
  assert(csv.includes('"\'=HYPERLINK(""x"")"'))
  assert(csv.includes('"办公,资料",0.30,0.10,-0.20'))
  assert(csv.includes('"\'+1","\'@SUM(A1)"'))
  assert.equal(csv.trimEnd().split('\r\n').length, 3)
})

test('草稿恢复接受已知字段，拒绝损坏、未知版本与错误明细', () => {
  const state = createExample()
  state.document.title = '恢复测试'
  state.mode = 'budget'
  assert.deepEqual(readDraft(writeDraft(state)), state)
  assert.throws(() => readDraft('broken'), /损坏/)
  const { version } = JSON.parse(writeDraft(state))
  assert.equal(draftStorageKey, `hello-office:practice:v${version}`)
  assert.throws(() => readDraft(JSON.stringify({ version: 1, state })), /版本/)
  assert.throws(() => readDraft(JSON.stringify({ version, state: { ...state, document: {} } })), /字段/)
  assert.throws(() => readDraft(JSON.stringify({ version, state: { ...state, budget: [] } })), /明细/)
  const withUnknownFields = JSON.stringify({ version, state: { ...state, unexpected: 'ignored' } })
  assert.equal(Object.hasOwn(readDraft(withUnknownFields), 'unexpected'), false)
})

test('三种模式保留未完成的预算和其他编辑，预算汇总与导出仍要求数据有效', () => {
  const state = createExample()
  state.document.title = '会议纪要草稿'
  state.presentation.title = '月报草稿'
  for (const mode of modes) {
    state.mode = mode
    for (const edit of [{ actual: '' }, { item: '  ' }, { category: '' }, { budget: '12.' }, { actual: '-1' }]) {
      state.budget[0] = { ...createExample().budget[0], ...edit }
      const saved = writeDraft(state)
      const restored = readDraft(saved)
      assert.deepEqual(restored, state)
      assert.match(documentOutline(restored.document), /会议纪要草稿/)
      assert.match(presentationOutline(restored.presentation), /月报草稿/)
      assert.throws(() => summarizeBudget(restored.budget), /第 1 行/)
      assert.throws(() => budgetCsv(restored.budget), /第 1 行/)
      restored.budget[0] = createExample().budget[0]
      assert.equal(summarizeBudget(restored.budget).actual, 310000)
      assert.match(budgetCsv(restored.budget), /1350\.00/)
    }
  }
})

test('草稿拒绝结构异常、越界或缺少字段的预算行', () => {
  const state = createExample()
  const first = state.budget[0]
  for (const row of [null, {}, { ...first, actual: null }, { ...first, item: 'x'.repeat(121) },
    { ...first, budget: '0'.repeat(11) }, { ...first, category: ['分类'] }]) {
    assert.throws(() => writeDraft({ ...state, budget: [row] }), /预算草稿字段/)
  }
  assert.throws(() => writeDraft({ ...state, budget: Array(31).fill(first) }), /明细/)
})
