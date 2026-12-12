import test from 'node:test'
import assert from 'node:assert/strict'
import { createTools } from '../lib/plugin/tools.js'

class T {
  map = new Map()
  get(key) { return this.map.get(key) }
  entries() { return this.map.entries() }
  get size() { return this.map.size }
  async put(key, value) { this.map.set(key, value) }
}

test('CAPA open/classify/advance', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T() })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01', quantity: 1 }] }, { callId: 'c' })
  const capa = await by['qms_capa'].execute({ action: 'open', ncr_id: ncr.ncrs[0], grade: 'A' }, { callId: 'c' })
  assert.equal(capa.state, 'opened')
  const classified = await by['qms_capa'].execute({ action: 'classify', capa_id: capa.capa_id, grade: 'C' }, { callId: 'c' })
  assert.equal(classified.grade, 'C')
  const advanced = await by['qms_capa'].execute({ action: 'advance', capa_id: capa.capa_id }, { callId: 'c' })
  assert.equal(advanced.state, 'contained')
})

test('CAPA unknown NCR rejected', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T() })
  const capa = tools.find((tool) => tool.name === 'qms_capa')
  await assert.rejects(() => capa.execute({ action: 'open', ncr_id: 'missing' }, { callId: 'c' }))
})

test('a CAPA cannot reach closed without evidence at root_cause/corrective/verified', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T() })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const call = { callId: 'c' }
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01', quantity: 1 }] }, call)
  const capa = await by['qms_capa'].execute({ action: 'open', ncr_id: ncr.ncrs[0], grade: 'A' }, call)
  const step = (extra = {}) => by['qms_capa'].execute({ action: 'advance', capa_id: capa.capa_id, ...extra }, call)

  assert.equal((await step()).state, 'contained')
  assert.equal((await step()).state, 'root_cause')
  await assert.rejects(() => step(), (error) => error.code === 'E_QMS_EVIDENCE_MISSING' && /root_cause/.test(error.message) && /10/.test(error.message))
  assert.equal((await step({ content: 'root cause: incoming lots L1 and L2 mixed at line 3' })).state, 'corrective')
  await assert.rejects(() => step(), (error) => error.code === 'E_QMS_EVIDENCE_MISSING' && /corrective/.test(error.message))
  assert.equal((await step({ content: 'corrective: re-label and segregate the two incoming lots' })).state, 'verified')
  await assert.rejects(() => step(), (error) => error.code === 'E_QMS_EVIDENCE_MISSING' && /verified/.test(error.message))
  assert.equal((await step({ content: 'verification: three lots checked, zero defects in 30 days' })).state, 'closed')

  const effectiveness = await by['qms_capa_effectiveness'].execute({ capa_id: capa.capa_id }, call)
  assert.equal(effectiveness.ready_to_close, true)
  assert.deepEqual(effectiveness.blockers, [])
})
