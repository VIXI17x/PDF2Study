import {readFile} from 'node:fs/promises';
import {createDeck,toTsv} from 'pdf2study';
import {createPdfDeck} from 'pdf2study/pdf';

const args=process.argv.slice(2);
const json=args[0]==='--json';
const files=json ? args.slice(1) : args;
const file=files[0];
if (files.length!==1 || !file || file.startsWith('-') || !/\.(txt|pdf)$/i.test(file)) {
  console.error('Usage: node examples/flashcards.mjs [--json] handout.(txt|pdf)');
  process.exitCode=1;
} else {
  try {
    const bytes=await readFile(file);
    const deck=/\.pdf$/i.test(file) ? await createPdfDeck(bytes) : createDeck(bytes.toString('utf8'));
    process.stdout.write(json ? JSON.stringify(deck,null,2)+'\n' : toTsv(deck));
  } catch (error) {
    console.error(error.message);
    process.exitCode=1;
  }
}

