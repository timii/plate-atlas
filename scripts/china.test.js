import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const layers = read('../src/data/subregions/cn.json')
const offices = read('./maps/china-places.json')
const { entries } = read('../src/data/countries/en/cn.json')
const { shapes } = read('../src/data/maps/cn.json')
const shared = ['琼C', '琼D', '新B', '新D', '新E', '新F', '新G', '新H', '新L', '新M', '新N', '新Q']

test('Chinese city markers match their parent, the atlas and the GeoNames extract', () => {
  const codes = new Set()
  const places = new Set()
  assert.equal(Object.keys(layers).length, 31)
  for (const [prefix, layer] of Object.entries(layers)) {
    assert.ok(shapes.some((s) => s.prefix === prefix))
    assert.match(layer.outline, /^M[\d MZ]+Z$/)
    assert.equal(layer.shapes.length, Object.keys(offices[prefix].places).length)
    for (const marker of layer.shapes) {
      assert.equal(marker.path, undefined)
      assert.ok(
        marker.x >= 0 && marker.x <= layer.width && marker.y >= 0 && marker.y <= layer.height,
      )
      const [id, , , assigned] = offices[prefix].places[marker.name]
      assert.equal(marker.id, String(id))
      assert.ok(!places.has(marker.id))
      places.add(marker.id)
      assert.deepEqual(marker.codes, assigned)
      for (const code of marker.codes) {
        if (!shared.includes(code)) assert.ok(!codes.has(code), code)
        assert.ok(code.startsWith(prefix), code)
        const entry = entries.find((e) => e.code === code)
        const locations = entry?.name.split(' (')[0].split(' / ')
        assert.ok(
          locations?.some((name) => name === marker.name || name.startsWith(marker.name + ' ')),
          code,
        )
        codes.add(code)
      }
    }
  }
  assert.equal(places.size, 369)
  assert.equal(codes.size, 402)
  assert.ok(codes.has('新S'))
  for (const code of ['黑R', '京A', '京G', '沪C', '沪R', '闽K', '新R']) assert.ok(!codes.has(code))
})

test('shared Hainan and Xinjiang series identify every town, municipal codes share the city marker', () => {
  for (const code of shared) {
    const towns = layers[code[0]].shapes.filter((s) => s.codes.includes(code)).map((s) => s.name)
    const names = entries
      .find((entry) => entry.code === code)
      .name.split(' (')[0]
      .split(' / ')
    assert.deepEqual(towns.sort(), names.sort())
  }
  for (const [prefix, city, count] of [
    ['京', 'Beijing', 12],
    ['沪', 'Shanghai', 12],
    ['渝', 'Chongqing', 7],
    ['津', 'Tianjin', 15],
  ]) {
    const { shapes } = layers[prefix]
    assert.equal(shapes.length, 1)
    assert.equal(shapes[0].name, city)
    assert.equal(shapes[0].codes.length, count)
  }
})

test('Chinese namesakes stay in separate provinces and extra local series share a marker', () => {
  const city = (prefix, name) => layers[prefix].shapes.find((m) => m.name === name)
  assert.equal(city('闽', 'Fuzhou').id, '1810821')
  assert.equal(city('赣', 'Fuzhou').id, '1810820')
  assert.deepEqual(city('粤', 'Shenzhen').codes, ['粤B'])
  assert.deepEqual(city('鲁', 'Qingdao').codes, ['鲁B', '鲁U'])
  assert.deepEqual(city('鄂', 'Wuhan').codes, ['鄂A', '鄂W'])
  assert.equal(city('云', "Pu'er").id, '1794209')
  assert.equal(city('苏', 'Taizhou').id, '1793505')
  assert.equal(city('青', 'Huangnan').id, '1797091')
  assert.equal(entries.find((e) => e.code === '青D').alias, 'Tongren')
})
