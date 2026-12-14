export function run(step, total, job) {
  const start = Date.now(),
    log = (level, msg) =>
      console.log(
        new Date().toISOString() +
          ' ' +
          (process.stdout.isTTY ? '\x1b[' + { INFO: 36, STEP: '1;34', OK: 32, ERROR: '1;31' }[level] + 'm' : '') +
          '[' +
          level +
          '] [T:1] [STEP:' +
          step +
          '] ' +
          msg +
          (process.stdout.isTTY ? '\x1b[0m' : ''),
      );
  log('INFO', 'Local H3 · 1 worker · ' + total + ' layouts');
  return job((i, name) => log('STEP', i + '/' + total + ' ' + name))
    .then(() =>
      log(
        'OK',
        'Total ' +
          total +
          ' · success ' +
          total +
          ' · failed 0 · skipped 0 · retries 0 · ' +
          (Date.now() - start) +
          ' ms',
      ),
    )
    .catch((e) => {
      log('ERROR', e.message + ' · check layout and H3 inputs · ' + (Date.now() - start) + ' ms');
      process.exitCode = 1;
    });
}
