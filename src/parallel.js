// WorldLogicScript: run several programs at once on CPU threads (Node.js only) (MIT)
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const os = require('node:os');
if (!isMainThread && workerData?.swlSource !== undefined) {
  parentPort.postMessage(require('./interpreter.js').runSWL(workerData.swlSource).text);
}
function runOne(source, timeout) {
  return new Promise(resolve => {
    const worker = new Worker(__filename, { workerData: { swlSource: source } });
    const timer = setTimeout(() => { resolve('Logic Error: the program took too long'); worker.terminate(); }, timeout);
    const done = text => { clearTimeout(timer); resolve(text); };
    worker.once('message', done).once('error', e => done('Function Failure: ' + e.message)).once('exit', () => done('Function Failure: the program stopped'));
  });
}
async function runParallel(sources, { threads = os.availableParallelism(), timeout = 10000 } = {}) {
  const results = Array(sources.length);
  let next = 0;
  const lane = async () => { while (next < sources.length) { const i = next++; results[i] = await runOne(sources[i], timeout); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(threads, sources.length)) }, lane));
  return results;
}
module.exports = { runParallel };
