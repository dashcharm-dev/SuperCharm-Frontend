import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { harmonicValues, thicknessValues } from '../src/core/harmonicControls';
import { captureInput, makeBand } from '../src/core/timbreGrab';
import { createThicknessData, readControls, replaceControls, readThickness } from '../src/core/thickness';

const point = { m开始x: 0, m峰的x: 3, m结束x: 6, m峰值: .8, m左尖锐: 1, m右尖锐: 1, m增加: true };
const curve = { 控制点数组: [point] };

it('keeps uniform and per-band settings independent, including capture shaping', () => {
  const controls = { 全频段厚度: -.35, 不同频段厚度: curve };
  expect(thicknessValues(controls)).toEqual(Array(50).fill(-.35));
  const data = captureInput({ ...controls, 厚度方式:'不同频段厚度不同', 整形:curve,
    N倍频数组:[makeBand(5, 1950, 188)] });
  expect(data.shaping[2]).toBe(.8);
  expect(data.thickness[2]).toBe(.8);
  expect(data.thickness[5]).toBe(0);
  expect(harmonicValues({控制点数组:[point, point]})[2]).toBe(1);
  expect(harmonicValues({控制点数组:[{...point, m增加:false}]}, 0)[2]).toBe(0);
});

function integer(n:number) {
  const buf = Buffer.alloc(4);
  buf.writeUInt32BE(n);
  return buf;
}
function text(value:string) {
  return Buffer.concat([integer(value.length), ...value.split('').map(c=>integer(c.charCodeAt(0)))]);
}
function number(n:number) {
  const buf = Buffer.alloc(8);
  buf.writeDoubleLE(n);
  return buf;
}

it('round-trips a legacy thickness voice without replacing authored knots or opaque data', () => {
  const spectrum = Buffer.concat([text('没有滤波的声带音_贝塞尔'),text('example'),number(180),
    integer(16000), number(100), integer(160),Buffer.alloc(160*8),integer(1),number(0),number(.3),
    integer(4), ...[1,2,3,4].flatMap(i=>[number(i*100),number(.25),integer(3),
      ...[-20,0,20].flatMap(d=>[i*100+d,.25,0,0,0,0].map(number))])]);
  const fields: [string,Buffer][] = [
    ['厚度方式',text('全频段厚度同一')],['全频段厚度',number(0)],
    ['不同频段厚度',text('{"控制点数组":[]}')],['没有滤波的声带音',spectrum],
    ['other',Buffer.from([255,0,1,2,3])],
  ];
  const data = Buffer.concat(fields.flatMap(([k,v])=>[text(k),integer(v.length),v])).toString('base64');
  const settings = {厚度方式:'不同频段厚度不同',全频段厚度:.5,不同频段厚度:curve};
  const edited = replaceControls(data,settings);
  expect(readControls(edited)).toEqual(settings);
  expect(readThickness(edited)?.thickness[2]).toBe(.8);
  expect(readThickness(edited)?.spectrum.knots).toHaveLength(12);
  expect(replaceControls(edited,readControls(data)!)).toBe(data);
  expect(readThickness(data.slice(0,-12))).toBeUndefined();
});

it('creates an editable legacy Zhao Lei voice from the packaged source', () => {
  const source = readFileSync('public/data/unfiltered-vocal-source.bin');
  const data = createThicknessData(Uint8Array.from(source).buffer);
  const voice = readThickness(data)!;
  expect(voice.spectrum.bins.length).toBe(8182);
  expect(voice.spectrum.peaks.length).toBe(54);
  expect(voice.spectrum.knots?.length).toBe(350);
  expect(voice.thickness).toEqual(Array(50).fill(0));
  const edited = replaceControls(data, {...readControls(data), 全频段厚度:.75});
  expect(readThickness(edited)?.thickness).toEqual(Array(50).fill(.75));
  expect(readThickness(edited)?.spectrum).toEqual(voice.spectrum);
});
