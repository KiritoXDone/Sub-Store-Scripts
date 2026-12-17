import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../rename.js', import.meta.url), 'utf8');
const load = new Function('$arguments', source + '\nreturn operator;');

function names(input, args = {}) {
    return load(args)(input.map(name => ({ name }))).map(node => node.name);
}

test('同名分组按首次出现排序，组内从 01 编号', () => {
    assert.deepEqual(names(['香港专线', '日本节点', 'HK02', '未知线路']), ['香港 01', '香港 02', '日本 01']);
    assert.deepEqual(names(['香港专线', '日本节点', 'HK02', '未知线路'], { flag: true, out: 'en', one: true, nm: true }),
        ['🇭🇰 HK 01', '🇭🇰 HK 02', '🇯🇵 JP', '未知线路']);
});

test('自动识别优先中文、旗帜、英文地名、地区代码，也可以限定输入', () => {
    const mixed = ['HK London 🇯🇵 新加坡'];
    assert.deepEqual(names(mixed), ['新加坡 01']);
    assert.deepEqual(names(mixed, { in: 'gq', out: 'quan' }), ['Japan 01']);
    assert.deepEqual(names(mixed, { in: 'quan', out: 'us' }), ['GB 01']);
    assert.deepEqual(names(mixed, { in: 'en', out: 'flag', flag: true }), ['🇭🇰 01']);
    assert.deepEqual(names(['HK', '香港'], { in: 'cn', one: true }), ['香港']);
});

test('区分重叠地名、别名、协议和流量单位', () => {
    assert.deepEqual(names(['白俄罗斯', '印度尼西亚', '中国香港', 'los angeles', '臺北', 'UK03', 'CN2 sg01', 'NF-JP', 'RUSH', '100 GB', 'SS IPLC', 'CN2'],
        { out: 'en', one: true }), ['BY', 'ID', 'HK', 'US', 'TW', 'GB', 'SG', 'JP']);
});

test('前缀、空分隔符和自定义标签不重复', () => {
    assert.deepEqual(names(['东京 IPLC GPT', '日本 GPT IPLC'], {
        name: 'A', nf: true, fgf: '-', sn: '', flag: true, blkey: 'GPT>AI+IPLC', blgd: true,
    }), ['A-🇯🇵-日本-AI-IPLC01', 'A-🇯🇵-日本-AI-IPLC02']);
    assert.deepEqual(names(['香港'], { flag: true, name: 'A', fgf: true, sn: true }), ['🇭🇰A香港01']);
});

test('倍率与节点编号分开，倍率筛选和标签后置可独立使用', () => {
    const lines = ['HK 01 x2', 'SG x0.5', 'JP 1x', 'US 3倍', 'TW Netflix2', 'DE ˣ²'];
    assert.deepEqual(names(lines, { bl: true, blpx: true, one: true, out: 'en' }),
        ['JP', 'TW', 'HK 2×', 'SG 0.5×', 'US 3×', 'DE 2×']);
    assert.deepEqual(names(lines, { nx: true }), ['日本 01', '台湾 01']);
    assert.deepEqual(names(lines, { blnx: true }), ['香港 01', '美国 01', '德国 01']);
});

test('只在明确指定时覆盖 block-quic，其他字段原样保留', () => {
    const node = { name: 'SG01', server: 'example.org', port: 443, 'block-quic': 'on', extra: { enabled: true } };
    assert.deepEqual(load({})([{ ...node }]), [{ ...node, name: '新加坡 01' }]);
    assert.deepEqual(load({ blockquic: 'off' })([{ ...node }]), [{ ...node, name: '新加坡 01', 'block-quic': 'off' }]);
});

test('清理提示行后仍可保留未识别的名称', () => {
    assert.deepEqual(names(['剩余流量 100 GB', '到期时间', '未知线路', 'Hong Kong'], { clear: true, nm: true }),
        ['香港 01', '未知线路']);
});
