import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'test', version: '1' });
before(async () => {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ['--import', './fixtures/api.js', 'build/index.js'],
    }),
  );
  const { tools } = await client.listTools();
  assert.equal(tools.length, 12);
});
after(() => client.close());

async function call(method, args) {
  const result = await client.callTool({ name: method, arguments: args });
  const text = result.content[0].text;
  if (result.isError) throw new Error(text);
  return text;
}

test('rejects unknown arguments before contacting the service', async () => {
  await assert.rejects(
    call('search_hpo_terms', { query: 'test', unknown: true }),
    /additional|unexpected/i,
  );
});

test('handles non-aligned page offsets and slices full lists', async () => {
  const page = await call('search_hpo_terms', {
    query: 'example',
    max: 2,
    offset: 1,
  });
  assert.match(page, /Showing results 2-3 of 4/);
  assert.doesNotMatch(page, /Example [14]/);
  for (const [name, args] of [
    ['get_all_hpo_terms', {}],
    ['get_hpo_children', { id: '0000001' }],
  ]) {
    const text = await call(name, { ...args, max: 1, offset: 2 });
    assert.match(text, /Example 3/);
    assert.doesNotMatch(text, /Example [124]/);
  }
});
test('follows actual parent links', async () => {
  const path = await call('get_hpo_term_path', { id: '0000003' });
  assert.match(path, /Example 1.*Example 2.*Example 3.*Path depth: 2/s);
  assert.doesNotMatch(path, /Example 4/);
});
test('distinguishes missing terms from failed requests', async () => {
  assert.match(await call('validate_hpo_id', { id: '0000000' }), /not found/);
  await assert.rejects(call('validate_hpo_id', { id: '0000009' }), /503/);
  await assert.rejects(call('get_hpo_term_stats', { id: '0000003' }), /503/);
  await assert.rejects(call('get_hpo_term', { id: '0000008' }), /Invalid/);
  await assert.rejects(
    call('batch_get_hpo_terms', { ids: ['0000009'] }),
    /503/,
  );
});

test('shows page totals and distinguishes past-end offsets from empty lists', async () => {
  const page = await call('get_hpo_children', { id: '0000001', max: 2 });
  assert.match(page, /showing 1-2 of 4/);
  for (const [name, args] of [
    ['get_hpo_children', { id: '0000001' }],
    ['search_hpo_terms', { query: 'example' }],
    ['get_all_hpo_terms', {}],
  ]) {
    assert.match(
      await call(name, { ...args, offset: 10, max: 2 }),
      /offset 10 .*end of 4/i,
    );
  }
});

test('rejects an incomplete first page', async () => {
  await assert.rejects(call('search_hpo_terms', { query: 'incomplete', max: 2 }), /Incomplete HPO/i);
});
