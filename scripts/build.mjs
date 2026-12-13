import { build } from 'esbuild';
import { mkdir, copyFile, readFile, readdir, writeFile } from 'node:fs/promises';

const compareAscii = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const normalizeLineEndings = text => text.replace(/\r\n?/g, '\n');
const workingDirectory = process.cwd();

function formatBannerBlock(header, body) {
  const text = header ? `${header}\n\n${body.trim()}` : body.trim();
  return '/*!\n' + normalizeLineEndings(text).split('\n').map(line => ` * ${line.replaceAll('*/', '* /')}`).join('\n') + '\n */';
}

async function collectBundledNotices(metafiles) {
  const blocks = [];
  for (const path of ['LICENSE', 'THIRD_PARTY_NOTICES/AIHOT-MIT.txt']) {
    blocks.push(formatBannerBlock('', await readFile(path, 'utf8')));
  }
  const packages = new Map();
  for (const metafile of metafiles) {
    for (const file of Object.keys(metafile.inputs)) {
      const match = file.replaceAll('\\', '/').match(/^((?:.*\/)?node_modules\/(@[^/]+\/[^/]+|[^/]+))\//);
      if (match) packages.set(match[1], match[2]);
    }
  }
  const licenseCandidates = ['license', 'license.md', 'license.txt', 'licence', 'notice', 'notice.txt'];
  const orderedPackages = [...packages].sort(([dirA, pkgA], [dirB, pkgB]) => compareAscii(pkgA, pkgB) || compareAscii(dirA, dirB));
  for (const [pkgDir, pkg] of orderedPackages) {
    let pkgVersion = '';
    let pkgLicense = '';
    let pkgAuthor = '';
    try {
      const meta = JSON.parse(await readFile(`${pkgDir}/package.json`, 'utf8'));
      pkgVersion = typeof meta.version === 'string' ? `@${meta.version}` : '';
      pkgLicense = typeof meta.license === 'string' ? meta.license : '';
      pkgAuthor = typeof meta.author === 'string'
        ? meta.author
        : (meta.author && typeof meta.author.name === 'string' ? meta.author.name : '');
    } catch { /* ignore */ }

    // Resolve the shipped spelling consistently on case-sensitive and case-insensitive file systems.
    const names = (await readdir(pkgDir, { withFileTypes: true }))
      .filter(entry => entry.isFile())
      .map(entry => entry.name)
      .sort(compareAscii);
    const contents = [];
    for (const candidate of licenseCandidates) {
      const name = names.find(file => file.toLowerCase() === candidate);
      if (name) contents.push(await readFile(`${pkgDir}/${name}`, 'utf8'));
    }
    if (contents.length > 0) {
      blocks.push(formatBannerBlock(`Third-Party Notice: ${pkg}${pkgVersion}`, contents.join('\n\n')));
    } else {
      const fallback = `License: ${pkgLicense || 'See upstream package'}${pkgAuthor ? ` — Author: ${pkgAuthor}` : ''}`;
      blocks.push(formatBannerBlock(`Third-Party Notice: ${pkg}${pkgVersion}`, fallback));
    }
  }
  return blocks.join('\n');
}

// Build the isolated XML worker IIFE so large feeds (>1 MB UTF-8) parse off the UI thread.
const workerBuild = await build({
  absWorkingDir: workingDirectory,
  stdin: {
    contents: "import { installFeedXmlWorker } from './src/core/direct-xml'; installFeedXmlWorker(self);",
    resolveDir: workingDirectory,
    loader: 'ts',
  },
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  metafile: true,
  sourcemap: false,
  write: false,
});
const workerSource = normalizeLineEndings(workerBuild.outputFiles[0].text);

// First pass without banner to collect exact bundled inputs cleanly
const pluginBuildOptions = {
  absWorkingDir: workingDirectory,
  entryPoints: ['src/plugin/main.ts'],
  bundle: true,
  outfile: 'main.js',
  format: 'cjs',
  platform: 'node',
  target: 'es2022',
  external: ['obsidian'],
  alias: { turndown: 'turndown/lib/turndown.browser.es.js' },
  define: { __TIDEPOOL_FEED_XML_WORKER__: JSON.stringify(workerSource) },
  metafile: true,
  sourcemap: false,
  write: false,
};
const probe = await build(pluginBuildOptions);
const licenseBanner = await collectBundledNotices([probe.metafile, workerBuild.metafile]);
const { metafile, outputFiles } = await build({
  ...pluginBuildOptions,
  banner: { js: licenseBanner },
});

const bundle = metafile.outputs['main.js'];
const inputs = Object.entries(bundle.inputs);
const dependencyBytes = name => inputs
  .filter(([file]) => `/${file.replaceAll('\\', '/')}`.includes(`/node_modules/${name}/`))
  .reduce((total, [, info]) => total + info.bytesInOutput, 0);
const dominoBytes = dependencyBytes('@mixmark-io/domino');
const linkedomBytes = dependencyBytes('linkedom');
if (dominoBytes > 0) throw new Error(`Unexpected Domino code in the plugin bundle (${dominoBytes} B)`);
if (linkedomBytes > 0) throw new Error(`Unexpected LinkeDOM code in the plugin bundle (${linkedomBytes} B)`);
const output = normalizeLineEndings(outputFiles[0].text);
console.log(`main.js: ${Buffer.byteLength(output)} B (Domino: ${dominoBytes} B, LinkeDOM: ${linkedomBytes} B, XML Worker: ${Buffer.byteLength(workerSource)} B)`);
await writeFile(outputFiles[0].path, output, 'utf8');
await mkdir('dist/plugin', { recursive: true });
for (const name of ['main.js', 'manifest.json', 'styles.css']) await copyFile(name, `dist/plugin/${name}`);
await copyFile('THIRD_PARTY_NOTICES/AIHOT-MIT.txt', 'dist/plugin/AIHOT-MIT.txt');
console.log('Obsidian 插件产物已生成：dist/plugin');
