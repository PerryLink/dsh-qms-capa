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

test('8D open/update/advance D1→D2', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T(), eightd: new T() })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01', quantity: 1 }] }, { callId: '8d' })
  const d = await by['qms_8d'].execute({ action: 'open', ncr_id: ncr.ncrs[0] }, { callId: '8d' })
  assert.equal(d.state, 'd1')
  await by['qms_8d'].execute({ action: 'update', eightd_id: d.eightd_id, discipline: 'd1', content: 'team: quality, production, engineering' }, { callId: '8d' })
  const advanced = await by['qms_8d'].execute({ action: 'advance', eightd_id: d.eightd_id }, { callId: '8d' })
  assert.equal(advanced.state, 'd2')
})

test('a one-character 8D discipline cannot advance', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T(), eightd: new T() })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const call = { callId: '8d' }
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01', quantity: 1 }] }, call)
  const record = await by['qms_8d'].execute({ action: 'open', ncr_id: ncr.ncrs[0] }, call)
  await by['qms_8d'].execute({ action: 'update', eightd_id: record.eightd_id, discipline: 'd1', content: 'x' }, call)
  await assert.rejects(
    () => by['qms_8d'].execute({ action: 'advance', eightd_id: record.eightd_id }, call),
    (error) => error.code === 'E_QMS_EVIDENCE_MISSING' && /10/.test(error.message),
  )
})

test('an 8D closes only after every discipline has at least ten characters', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T(), eightd: new T() })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const call = { callId: '8d' }
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01', quantity: 1 }] }, call)
  const record = await by['qms_8d'].execute({ action: 'open', ncr_id: ncr.ncrs[0] }, call)
  const evidence = {
    d1: 'Team formed with quality and production',
    d2: 'Lot 12 rejected at incoming inspection',
    d3: 'Stock blocked and rework started',
    d4: 'Root cause is a worn die guide pin',
    d5: 'Replace guide pin and adjust maintenance interval',
    d6: 'Verified on 3 lots with zero defects',
    d7: 'Updated the preventive maintenance standard',
    d8: 'Closed with customer acknowledgement',
  }
  for (const [discipline, content] of Object.entries(evidence)) {
    await by['qms_8d'].execute({ action: 'update', eightd_id: record.eightd_id, discipline, content }, call)
  }
  let state = record.state
  for (let step = 0; step < 8; step += 1) {
    state = (await by['qms_8d'].execute({ action: 'advance', eightd_id: record.eightd_id }, call)).state
  }
  assert.equal(state, 'closed')
  const check = await by['qms_8d_check'].execute({ eightd_id: record.eightd_id }, call)
  assert.equal(check.ready_to_close, true)
  assert.deepEqual(check.thin, [])
})

test('a closed 8D cannot be edited', async () => {
  const table = new T()
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T(), eightd: table })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const call = { callId: '8d' }
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01', quantity: 1 }] }, call)
  const record = await by['qms_8d'].execute({ action: 'open', ncr_id: ncr.ncrs[0] }, call)
  await table.put(record.eightd_id, { ...table.get(record.eightd_id), state: 'closed' })
  await assert.rejects(() => by['qms_8d'].execute({ action: 'update', eightd_id: record.eightd_id, discipline: 'd8', content: 'trying to edit after close' }, call), /E_QMS_STEP_ILLEGAL/)
})

test('generated 8D IDs use crypto random suffixes', async () => {
  const tools = createTools({ ncrs: new T(), aliases: new T(), capas: new T(), eightd: new T() })
  const by = Object.fromEntries(tools.map((tool) => [tool.name, tool]))
  const call = { callId: '8d-id' }
  const ncr = await by['qms_ncr'].execute({ ncrs: [{ plant: 'P1', material: 'M1', lot: 'L1', defect_code: 'D1', found_date: '2026-01-01' }] }, call)
  const record = await by['qms_8d'].execute({ action: 'open', ncr_id: ncr.ncrs[0] }, call)
  assert.match(record.eightd_id, /^8d_[0-9a-z]+_[0-9a-f]{4}$/)
})
