import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { startE2EServer } from './lib/server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TIER_FILES = {
  1: path.join(__dirname, 'tier1-features.test.mjs'),
  2: path.join(__dirname, 'tier2-boundaries.test.mjs'),
  3: path.join(__dirname, 'tier3-combinations.test.mjs'),
  4: path.join(__dirname, 'tier4-journeys.test.mjs'),
};

function runNodeTest(files, extraArgs = [], envOverrides = {}) {
  return new Promise((resolve, reject) => {
    const args = ['--test', ...extraArgs, ...files];
    const child = spawn(process.execPath, args, {
      stdio: 'inherit',
      env: { ...process.env, ...envOverrides },
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      resolve(code ?? 1);
    });
  });
}

function parseCliArgs(argv) {
  const args = argv.slice(2);
  const selfTest = args.includes('--self-test');
  const smoke = args.includes('--smoke');
  const tierArg = args.find((a) => a.startsWith('--tier='));
  const tier = tierArg ? Number(tierArg.split('=')[1]) : null;
  return { selfTest, smoke, tier };
}

async function main() {
  const { selfTest, smoke, tier } = parseCliArgs(process.argv);

  if (selfTest) {
    console.log('[EquiFlow E2E] Running offline self-test suite...');
    const code = await runNodeTest([path.join(__dirname, 'self-test.mjs')]);
    process.exit(code);
  }

  if (tier !== null && !TIER_FILES[tier]) {
    console.error(`[EquiFlow E2E] Invalid --tier=${tier}. Expected 1, 2, 3, or 4.`);
    process.exit(2);
  }

  let serverCtx = null;
  try {
    serverCtx = await startE2EServer();
    console.log(
      `[EquiFlow E2E] Target: ${serverCtx.baseUrl} (mode=${serverCtx.mode})`
    );

    if (smoke) {
      console.log('[EquiFlow E2E] Running smoke subset (API + Flagship Two-Session Acceptance)...');
      const code = await runNodeTest(
        [TIER_FILES[1], TIER_FILES[3]],
        ['--test-name-pattern', '^(F1\\.1|F1\\.2|F3\\.1|C01 )'],
        { E2E_BASE_URL: serverCtx.baseUrl }
      );
      process.exitCode = code;
      return;
    }

    const targets = tier !== null ? [TIER_FILES[tier]] : [1, 2, 3, 4].map((k) => TIER_FILES[k]);
    for (const file of targets) {
      console.log(`[EquiFlow E2E] Running ${path.basename(file)}...`);
      const code = await runNodeTest([file], [], {
        E2E_BASE_URL: serverCtx.baseUrl,
      });
      if (code !== 0) {
        process.exitCode = code;
        return;
      }
    }
    process.exitCode = 0;
  } finally {
    if (serverCtx) {
      await serverCtx.close();
    }
  }
}

main().catch((err) => {
  console.error('[EquiFlow E2E] Fatal runner error:', err);
  process.exit(1);
});
