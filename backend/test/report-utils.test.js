import test from 'node:test'
import assert from 'node:assert/strict'
import { csvCell, summarizeIssues, validateStatusUpdate } from '../src/report-utils.js'

test('summarizeIssues counts statuses, categories, votes, and resolution rate', () => {
  const result = summarizeIssues([
    { status: 'pending', category: 'electricity', upvote_count: 2 },
    { status: 'in_progress', category: 'water', upvote_count: 1 },
    { status: 'resolved', category: 'electricity', upvote_count: 3 }
  ])

  assert.deepEqual(result, {
    total: 3,
    byStatus: { pending: 1, in_progress: 1, resolved: 1, rejected: 0 },
    byCategory: { electricity: 2, water: 1 },
    totalUpvotes: 6,
    resolutionRate: 33
  })
})

test('summarizeIssues returns zero totals for an empty database result', () => {
  assert.deepEqual(summarizeIssues([]), {
    total: 0,
    byStatus: { pending: 0, in_progress: 0, resolved: 0, rejected: 0 },
    byCategory: {},
    totalUpvotes: 0,
    resolutionRate: 0
  })
})

test('csvCell quotes values, doubles quotes, and prevents spreadsheet formulas', () => {
  assert.equal(csvCell('broken "light"'), '"broken ""light"""')
  assert.equal(csvCell('=1+1'), '"\'=1+1"')
  assert.equal(csvCell(null), '""')
})

test('validateStatusUpdate accepts known statuses and trims optional responses', () => {
  assert.deepEqual(validateStatusUpdate({ status: 'in_progress', admin_response: '  Team assigned  ' }), {
    status: 'in_progress',
    admin_response: 'Team assigned'
  })
  assert.deepEqual(validateStatusUpdate({ status: 'resolved' }), {
    status: 'resolved',
    admin_response: null
  })
})

test('validateStatusUpdate rejects invalid statuses and oversized responses', () => {
  assert.match(validateStatusUpdate({ status: 'open' }).error, /status must be one of/)
  assert.match(validateStatusUpdate({ status: 'resolved', admin_response: 'x'.repeat(1001) }).error, /at most 1000 characters/)
  assert.match(validateStatusUpdate({ status: 'resolved', admin_response: 12 }).error, /must be text/)
})
