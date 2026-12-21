import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

function makePdf(text) {
  const stream=`BT /F1 12 Tf 25 720 Td (${text}) Tj ET`;
  const objects=['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [4 0 R] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  let body='%PDF-1.4\n', offsets='0000000000 65535 f \n';
  objects.forEach((value,i)=>{offsets+=String(body.length).padStart(10,'0')+' 00000 n \n';body+=`${i+1} 0 obj\n${value}\nendobj\n`;});
  const start=body.length;
  body+=`xref\n0 6\n${offsets}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return body;
}

test('CLI emits JSON and TSV for text and PDF input',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'pdf2study-'));
  try {
    const text='Le radici delle piante assorbono acqua dal terreno.';
    const txt=join(dir,'lesson.txt'), pdf=join(dir,'lesson.pdf');
    await writeFile(txt,text); await writeFile(pdf,makePdf(text));
    for (const [file,page] of [[txt,0],[pdf,1]]) {
      const json=spawnSync(process.execPath,['examples/flashcards.mjs','--json',file],{encoding:'utf8'});
      assert.equal(json.status,0,json.stderr);
      const deck=JSON.parse(json.stdout);
      assert.ok(deck.summary.some(item=>item.page===page));
      const tsv=spawnSync(process.execPath,['examples/flashcards.mjs',file],{encoding:'utf8'});
      assert.equal(tsv.status,0,tsv.stderr);
      assert.match(tsv.stdout,/\t/);
    }
    const bad=spawnSync(process.execPath,['examples/flashcards.mjs','--unknown',txt],{encoding:'utf8'});
    assert.notEqual(bad.status,0); assert.equal(bad.stdout,''); assert.match(bad.stderr,/Usage:/);
  } finally { await rm(dir,{recursive:true,force:true}); }
});
