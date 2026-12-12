// Runs both test suites with coverage and writes docs/test-report.md.
// Usage (from the repository root): npm run test:report
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const strip = (text) => text.replace(/\x1b\[[0-9;]*m/g, '');

function run(dir) {
  let output;
  try {
    output = execSync('npx vitest run --coverage --reporter=verbose', { cwd: dir, encoding: 'utf8', stdio: 'pipe' });
  } catch (error) {
    output = `${error.stdout ?? ''}${error.stderr ?? ''}`; // keep failures in the report
  }
  const clean = strip(output)
    .split('\n')
    .filter((l) => !l.startsWith(' RUN') && !l.includes('Applied migration'))
    .join('\n')
    .trim();
  const summary = JSON.parse(readFileSync(`${dir}/coverage/coverage-summary.json`, 'utf8')).total;
  const files = clean.match(/Test Files\s+(.*)/)?.[1] ?? '?';
  const tests = clean.match(/Tests\s+(.*)/)?.[1] ?? '?';
  return { clean, summary, files, tests };
}

const pct = (n) => `${n.pct.toFixed(2)}%`;
const row = (name, r) =>
  `| ${name} | ${r.files} | ${r.tests} | ${pct(r.summary.statements)} | ${pct(r.summary.branches)} | ${pct(r.summary.functions)} | ${pct(r.summary.lines)} |`;

const backend = run('backend');
const frontend = run('frontend');

writeFileSync(
  'docs/test-report.md',
  `# Test report

Generated ${new Date().toISOString()} by \`npm run test:report\` (Vitest with V8 coverage).

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
${row('Backend (Supertest, real PostgreSQL)', backend)}
${row('Frontend (Testing Library, jsdom)', frontend)}

## Backend

\`\`\`text
${backend.clean}
\`\`\`

## Frontend

\`\`\`text
${frontend.clean}
\`\`\`
`,
);
console.log('Wrote docs/test-report.md');
